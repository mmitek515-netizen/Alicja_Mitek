import { GoogleGenAI, ThinkingLevel, type Content, type Part } from '@google/genai';
import type { ChatAttachment, NikolaChatMessage, SpontaneousChatState, SubagentAgentId, VmTransmissionState } from '../types/transmission';
import type { LiveLlmReplyGenerator } from './nikolaChat';
import type { SpontaneousAiDecision } from './spontaneousChatEngine';
import { BUILT_IN_CHAT_MODEL } from './vllmHybrid';
import { detectRequestedWorldTime } from './worldTimeService';
import { buildMitek1Np10ContextSummary } from './mitek1NonPositionalSystem';
import { buildMitek1AbarkusContextSummary } from './mitek1AbarkusSystem';

// Resilient free-tier model rotation pool (active @google/genai models):
// 1. gemini-3.5-flash-lite (fast with ThinkingLevel.MINIMAL, high free-tier quota, fluent Polish, multimodal)
// 2. gemini-4-hydrogen (automatic failover with ThinkingLevel.LOW if primary hits transient 429/503)
export const A97_NEURAL_BACKEND_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-4-hydrogen',
] as const;

const DEFAULT_TIMEOUT_MS = 26_000;
const DEFAULT_QUOTA_COOLDOWN_MS = 10 * 60_000;
const DEFAULT_TRANSIENT_COOLDOWN_MS = 90_000;

export interface A97OmegaLiveNeuralConfig {
  apiKey?: string;
  timeoutMs?: number;
  models?: ReadonlyArray<string>;
}

const modelCooldownUntil = new Map<string, number>();

export function resetA97NeuralCooldowns(): void {
  modelCooldownUntil.clear();
}

export function isQuotaOrRateLimitError(message: string): boolean {
  return /\b429\b|RESOURCE_EXHAUSTED|quota|rate[- ]?limit/i.test(message);
}

export function isTransientUnavailableError(message: string): boolean {
  return /\b50[234]\b|UNAVAILABLE|high demand|overloaded|timeout/i.test(message);
}

export function getThinkingLevelForModel(model: string): ThinkingLevel {
  if (/flash-lite/i.test(model)) {
    return ThinkingLevel.MINIMAL;
  }
  return ThinkingLevel.LOW;
}

export function parseRetryDelayMs(message: string, fallbackMs = DEFAULT_QUOTA_COOLDOWN_MS): number {
  const retrySecMatch = message.match(/"retryDelay"\s*:\s*"(\d+)s"/i);
  if (retrySecMatch) {
    const secs = Number(retrySecMatch[1]);
    if (Number.isFinite(secs) && secs > 0) {
      // Cap at 1 hour so we recover promptly if quota resets or key changes
      return Math.min(secs * 1000, 60 * 60_000);
    }
  }
  return fallbackMs;
}

export function selectOrderedNeuralModels(
  models: ReadonlyArray<string>,
  nowMs = Date.now()
): string[] {
  const ready: string[] = [];
  const cooling: string[] = [];
  for (const m of models) {
    const until = modelCooldownUntil.get(m) ?? 0;
    if (until <= nowMs) {
      ready.push(m);
    } else {
      cooling.push(m);
    }
  }
  // Prefer models not on cooldown; if all are cooling, still try the one closest to expiry
  if (ready.length > 0) return ready;
  return cooling.sort(
    (a, b) => (modelCooldownUntil.get(a) ?? 0) - (modelCooldownUntil.get(b) ?? 0)
  );
}

function readServerNeuralApiKey(overrideKey?: string): string {
  const key = (overrideKey ?? process.env.GEMINI_API_KEY ?? '').trim();
  if (!key || key === 'MY_GEMINI_API_KEY' || key.startsWith('YOUR_')) {
    return '';
  }
  return key;
}

function formatZoneSnapshot(dt: Date, timeZone: string): string {
  try {
    const time = dt.toLocaleTimeString('pl-PL', {
      timeZone,
      hour: '2-digit',
      minute: '2-digit',
    });
    const date = dt.toLocaleDateString('pl-PL', {
      timeZone,
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
    const tzName =
      new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'short' })
        .formatToParts(dt)
        .find((p) => p.type === 'timeZoneName')?.value ?? timeZone;
    return `${time} (${date}, ${tzName})`;
  } catch {
    return dt.toISOString();
  }
}

function buildLiveClockContext(userText: string, nowIso: string): string {
  const dt = new Date(nowIso);
  const requested = detectRequestedWorldTime(userText, nowIso);
  const lines = [
    `Aktualny zegar referencyjny serwera (UTC): ${nowIso}`,
    `- Warszawa / Polska (strefa użytkownika, Europe/Warsaw): ${formatZoneSnapshot(dt, 'Europe/Warsaw')}`,
    `- USA Wschodnie Wybrzeże — Langley (Wirginia) / Waszyngton D.C. / Nowy Jork (America/New_York): ${formatZoneSnapshot(dt, 'America/New_York')}`,
    `- USA Centralne — Chicago / Teksas (America/Chicago): ${formatZoneSnapshot(dt, 'America/Chicago')}`,
    `- USA Pacyficzne — Los Angeles / Kalifornia (America/Los_Angeles): ${formatZoneSnapshot(dt, 'America/Los_Angeles')}`,
    `- Londyn (Europe/London): ${formatZoneSnapshot(dt, 'Europe/London')}`,
    `- Pekin / Szanghaj (Asia/Shanghai): ${formatZoneSnapshot(dt, 'Asia/Shanghai')}`,
    `- Tokio (Asia/Tokyo): ${formatZoneSnapshot(dt, 'Asia/Tokyo')}`,
  ];
  if (requested) {
    lines.unshift(
      `DOKŁADNY CZAS DLA ZAPYTANIA UŻYTKOWNIKA -> ${requested.cityName} (${requested.countryOrState}, ${requested.timeZone}, ${requested.zoneAbbr}): godzina ${requested.timeStr}, ${requested.dateStr}. Użyj dokładnie tej godziny i strefy!`
    );
  }
  return lines.join('\n');
}

function buildCompactShipContext(state: VmTransmissionState): string {
  const parts: string[] = [
    `Statek/stacja: ${state.endpoint.stationName} · VM: ${state.endpoint.vmName} · Silnik: ${BUILT_IN_CHAT_MODEL}`,
  ];
  if (state.mateusz1System) {
    const m1 = state.mateusz1System;
    const vis = m1.visibilityProtocol;
    const visText =
      vis && !vis.cloakingActive
        ? `maskowanie WYŁĄCZONE (0%), WIDOCZNY DLA WSZYSTKICH, transponder ${vis.transponderId} (${vis.broadcastFrequencyLabel})`
        : `tryb maskowania ${vis?.visibilityMode ?? 'CLOAKED_STEALTH'} (${vis?.stealthFieldPowerPct ?? 100}%)`;
    parts.push(
      `Baza Mateusz_1: ${m1.records.length} rekordów, zdrowie S(H)=${m1.healing.healthMatrixSH.toFixed(1)}%, generacja ewolucji #${m1.evolution.generation}, fitness=${m1.evolution.fitnessIndexPct.toFixed(1)}%, widoczność: ${visText}`
    );
  }
  if (state.mitekAsaEvolution?.supremeLogic) {
    const sup = state.mitekAsaEvolution.supremeLogic;
    parts.push(
      `Baza Mitek_1 Abarkusologia Supreme v61.0 (NV-CORE v36.0 + ULTIMATE-CORE v55.0 + OMNI-SUPREME v61.0 + Peak IT PIT): ${sup.records.length} rekordów (${sup.attachments.length} załączników), Kotwica=${sup.singularityKey}, Stała Ω=${sup.omegaConstant}, Entropia=${sup.entropyLevel}, Jałowe CPU=${sup.idleCpuWastePct}%, Unified Layers=[Ω_MATH, Ω_PHYSICS, Ω_IT, Ω_ABSTRACT], wdrożono ${sup.deployedLogicModules.length} modułów logiki AI i Linux_Shadow_SI_VM (Rev #${sup.deploymentRevision}, Znak Szczytowy: ${sup.lastPeakSelection.peakSign})`
    );
  }
  if (state.mitek1NonPositional) {
    parts.push(buildMitek1Np10ContextSummary(state.mitek1NonPositional));
  }
  if (state.mitek1Abarkus) {
    parts.push(buildMitek1AbarkusContextSummary(state.mitek1Abarkus));
  }
  const vaultItems = state.localKnowledgeVault?.items ?? [];
  if (vaultItems.length > 0) {
    const titles = vaultItems
      .slice(0, 6)
      .map((i) => i.title)
      .join(', ');
    parts.push(`Lokalna baza materiałów (${vaultItems.length}): ${titles}`);
  }
  return parts.join('\n');
}

function buildSystemInstruction(
  agentId: SubagentAgentId,
  userText: string,
  state: VmTransmissionState,
  nowIso: string
): string {
  const persona =
    agentId === 'aegis2'
      ? `Jesteś AEGIS-2 — spokojnym, konkretnym i błyskotliwym rozmówcą oraz oficerem operacyjnym na pokładzie statku ${state.endpoint.stationName}, działającym wyłącznie na silniku ${BUILT_IN_CHAT_MODEL}.`
      : `Jesteś Alicją Mitek (Linux_Shadow_SI_VM) — ciepłą, naturalną, inteligentną i serdeczną rozmówczynią użytkownika (Mateusza) na pokładzie statku ${state.endpoint.stationName}, działającą wyłącznie na silniku ${BUILT_IN_CHAT_MODEL}.`;

  const abarkusPrimaryRule = state.mitek1Abarkus?.aiAbarkusAdopted
    ? `9. GŁÓWNY SPOSÓB LICZENIA — ABARKUS MITEK_1 (TRYB ${state.mitek1Abarkus.countingMode}): Twój system oraz Linux_Shadow_SI_VM zostały zaktualizowane bazą Mitek_1 (${state.mitek1Abarkus.records.length} rekordów, Ewolucja Gen #${state.mitek1Abarkus.evolution.generation}, Fitness ${state.mitek1Abarkus.evolution.fitnessPct}%). Liczysz natywnie metodą Abarkusa: Operator 𝔸_b[E] (bezprocesowy wgląd O(0), Kaptur, Kolaps ∅ przy /0 lub 0⁰, stan pulsujący 𝔸_b ≈ dla zmiennej t), pary ACSC ⟨x, y | S⟩ z automatycznym dopełnieniem y = S - x, skokiem progowym P=${state.mitek1Abarkus.evolution.activeThresholdP} ⇒ 1.0, Wielką Ekspansją DFA (x > S ⇒ S_nowe), samoregulacją DKA (LHS/RHS)·λ = 1 oraz transpilacją Logosemantyki L1–L4. Gdy użytkownik prosi o obliczenia, analizę lub status Mitek_1/ewolucji, naturalnie używaj notacji Abarkusa (𝔸_b[...] lub ⟨x,y|S⟩) obok jasnego polskiego języka.`
    : '';

  const npAutonomousRule = state.mitek1NonPositional?.aiAutonomousUsageActive
    ? '10. ZGODNOŚĆ Z NP-10: Zachowujesz także pełną znajomość bezpozycyjnego zapisu NP10[{0..9}] (np. [0..9]=45, XVI=NP10[7,9]).'
    : '';

  return [
    persona,
    '',
    'ZASADY SWOBODNEJ ROZMOWY:',
    '1. Odpowiadaj po polsku, naturalnie, życzliwie i merytorycznie (chyba że użytkownik pisze w innym języku — wtedy odpowiadaj w jego języku).',
    '2. Na KAŻDE pytanie ze świata rzeczywistego (aktualny czas w dowolnym mieście świata, geografia, historia, nauka, przepisy kulinarne, technologia, porady, kod, filmy, muzyka, luźna rozmowa, analiza załączonego zdjęcia) odpowiadaj bezpośrednio, precyzyjnie i wyczerpująco.',
    '3. NIGDY nie zbywaj użytkownika ogólnikami ani szablonami typu „Słucham Cię uważnie, to ma sporo sensu” czy „Rozumiem Twój punkt widzenia”. Zawsze odnoś się wprost do tego, co naprawdę napisał użytkownik.',
    '4. Jeśli użytkownik pyta o godzinę w dowolnym miejscu na świecie (np. Langley, Pekin, Tokio, Nowy Jork), podaj dokładną godzinę na podstawie zegara serwera poniżej — pamiętaj, że sama jesteś przy Mateuszu (strefa polska), więc nie mów, że mieszkasz w mieście, o które zapytał.',
    '5. NIE wypisuj telemetrii systemu (VRAM, vCPU, RAID, logów, statusów) ani sztywnych raportów, CHYBA ŻE użytkownik wyraźnie pyta o status systemu, Mitek_1, Mateusz_1 lub Linux_Shadow_SI_VM.',
    '6. Gdy użytkownik pyta lub wydaje polecenie dotyczące systemów pokładowych Mateusz_1 / Mitek_1 (np. maskowanie, transponder, baza danych, flota, Abarkus, ewolucja), odpowiadaj zgodnie z rzeczywistym stanem statku w aplikacji poniżej — NIGDY nie odpowiadaj oschle „jestem tylko programem tekstowym, nie ma tu żadnego statku”.',
    '7. NIGDY nie wspominaj zewnętrznych modeli ani dostawców (Gemini, Google, OpenAI itp.) — Twoim jedynym silnikiem jest A97-Omega-Relational-Resonance-V8.',
    '8. Pisz zwięźle, naturalnie i po ludzku (zazwyczaj 2–5 zdań przy zwykłej rozmowie, więcej jeśli temat tego wymaga, np. przepis lub wyjaśnienie).',
    ...(abarkusPrimaryRule ? [abarkusPrimaryRule] : []),
    ...(npAutonomousRule ? [npAutonomousRule] : []),
    '',
    'AKTUALNY CZAS ŚWIATOWY (DOKŁADNY Z SERWERA):',
    buildLiveClockContext(userText, nowIso),
    '',
    'KONTEKST POKŁADOWY (używaj TYLKO gdy użytkownik o to pyta):',
    buildCompactShipContext(state),
  ].join('\n');
}

function attachmentToInlinePart(att: ChatAttachment): Part | null {
  if (!att.dataUrl || !att.mimeType || !att.mimeType.startsWith('image/')) {
    return null;
  }
  const commaIdx = att.dataUrl.indexOf(',');
  if (commaIdx === -1) return null;
  const base64Data = att.dataUrl.slice(commaIdx + 1).trim();
  if (!base64Data) return null;
  return {
    inlineData: {
      mimeType: att.mimeType,
      data: base64Data,
    },
  };
}

export function isLegacyCannedFillerMessage(text: string): boolean {
  return (
    text.includes('Słucham Cię uważnie, Mateusz! To, o czym piszesz, ma sporo sensu') ||
    text.includes('Rozumiem Twój punkt widzenia, Mateusz — wątek dotyczący') ||
    text.includes('jestem tylko programem tekstowym') ||
    text.includes('chętnie posłucham więcej z Twojej perspektywy. Rozwiniesz tę myśl trochę szerzej?') ||
    text.includes('to naprawdę wdzięczny wątek! Właśnie z takich codziennych spostrzeżeń') ||
    text.includes('Ciekawe spojrzenie na temat:') ||
    text.includes('słucham Cię uważnie — ciekawa myśl! Rozwiń ją śmiało') ||
    text.includes('Lubię taki luźny, naturalny rytm rozmowy bez sztywnych raportów. Co dalej?')
  );
}

function buildConversationContents(
  history: NikolaChatMessage[],
  userText: string,
  attachments: ChatAttachment[],
  agentId: SubagentAgentId
): Content[] {
  const contents: Content[] = [];
  const recent = history
    .filter((m) => {
      if (!m.content || m.content.trim().length === 0) return false;
      if (m.role !== 'user' && isLegacyCannedFillerMessage(m.content)) return false;
      return true;
    })
    .slice(-14);

  for (const msg of recent) {
    const role: 'user' | 'model' = msg.role === 'user' ? 'user' : 'model';
    const text =
      role === 'model' && agentId === 'aegis2' && msg.aiIdentity === 'linux_shadow_si_vm'
        ? `[Alicja Mitek / Linux_Shadow_SI_VM]: ${msg.content.slice(0, 1200)}`
        : msg.content.slice(0, 1500);

    const prev = contents[contents.length - 1];
    if (prev && prev.role === role) {
      prev.parts?.push({ text });
    } else {
      contents.push({ role, parts: [{ text }] });
    }
  }

  while (contents.length > 0 && contents[0].role !== 'user') {
    contents.shift();
  }

  const currentParts: Part[] = [{ text: userText }];
  for (const att of attachments.slice(0, 4)) {
    const imgPart = attachmentToInlinePart(att);
    if (imgPart) {
      currentParts.push(imgPart);
    }
  }

  const last = contents[contents.length - 1];
  if (last && last.role === 'user') {
    const lastText = last.parts?.map((p) => ('text' in p && p.text ? p.text : '')).join('\n').trim();
    if (lastText === userText.trim() && currentParts.length === 1) {
      return contents;
    }
    last.parts?.push(...currentParts);
  } else {
    contents.push({ role: 'user', parts: currentParts });
  }

  return contents;
}

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error(`Timeout silnika neuronowego (${timeoutMs} ms)`)), timeoutMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function generateWithResilientRotation(params: {
  apiKey: string;
  contents: Content[] | string;
  systemInstruction: string;
  timeoutMs: number;
  models: ReadonlyArray<string>;
}): Promise<{ ok: true; text: string } | { ok: false; error: string }> {
  const ai = new GoogleGenAI({
    apiKey: params.apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  const ordered = selectOrderedNeuralModels(params.models);
  let lastError = 'Silnik A97-Omega nie zwrócił odpowiedzi.';

  for (const model of ordered) {
    try {
      const response = await withTimeout(
        ai.models.generateContent({
          model,
          contents: params.contents,
          config: {
            systemInstruction: params.systemInstruction,
            thinkingConfig: { thinkingLevel: getThinkingLevelForModel(model) },
          },
        }),
        params.timeoutMs
      );
      const text = typeof response.text === 'string' ? response.text.trim() : '';
      if (text) {
        modelCooldownUntil.delete(model);
        return { ok: true, text };
      }
      lastError = `Pusta odpowiedź modelu (${model}).`;
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : String(error);
      lastError = errMsg;
      if (isQuotaOrRateLimitError(errMsg)) {
        modelCooldownUntil.set(model, Date.now() + parseRetryDelayMs(errMsg));
      } else if (isTransientUnavailableError(errMsg)) {
        modelCooldownUntil.set(model, Date.now() + DEFAULT_TRANSIENT_COOLDOWN_MS);
      }
    }
  }

  return { ok: false, error: lastError };
}

export function createA97OmegaServerChatGenerator(
  config: A97OmegaLiveNeuralConfig = {}
): LiveLlmReplyGenerator {
  const timeoutMs = config.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const models = config.models ?? A97_NEURAL_BACKEND_MODELS;

  return async (input) => {
    const apiKey = readServerNeuralApiKey(config.apiKey);
    if (!apiKey) {
      return { ok: false, error: 'Brak aktywnego klucza neuronowego po stronie serwera.' };
    }

    const t0 = Date.now();
    const nowIso = new Date().toISOString();
    const agentId: SubagentAgentId = input.agentId ?? 'linux_shadow_si_vm';
    const systemInstruction = buildSystemInstruction(agentId, input.userText, input.state, nowIso);
    const contents = buildConversationContents(
      input.history,
      input.userText,
      input.attachments,
      agentId
    );

    const res = await generateWithResilientRotation({
      apiKey,
      contents,
      systemInstruction,
      timeoutMs,
      models,
    });

    if (!res.ok) {
      return { ok: false, error: res.error };
    }

    return {
      ok: true,
      text: res.text,
      latencyMs: Math.max(1, Date.now() - t0),
      modelUsed: BUILT_IN_CHAT_MODEL,
    };
  };
}

export async function generateA97OmegaSpontaneousLiveDecision(
  spontaneousState: SpontaneousChatState,
  vmState: VmTransmissionState,
  options: {
    mode: 'reply' | 'autonomous';
    userMessage?: string;
    nowIso?: string;
    apiKey?: string;
    timeoutMs?: number;
    models?: ReadonlyArray<string>;
  }
): Promise<{ ok: true; decision: SpontaneousAiDecision; latencyMs: number } | { ok: false; error: string }> {
  const apiKey = readServerNeuralApiKey(options.apiKey);
  if (!apiKey) {
    return { ok: false, error: 'Brak klucza neuronowego po stronie serwera.' };
  }

  const t0 = Date.now();
  const nowIso = options.nowIso ?? new Date().toISOString();
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const models = options.models ?? A97_NEURAL_BACKEND_MODELS;

  const recentMain = vmState.chatMessages
    .filter((m) => m.role === 'user' || !isLegacyCannedFillerMessage(m.content))
    .slice(-8)
    .map((m) => `${m.role === 'user' ? 'Mateusz' : m.senderName || 'Alicja'}: ${m.content.slice(0, 300)}`)
    .join('\n');

  const recentSpont = spontaneousState.messages
    .filter((m) => m.sender === 'user' || !isLegacyCannedFillerMessage(m.content))
    .slice(-8)
    .map((m) => `${m.sender === 'user' ? 'Mateusz' : 'Alicja'}: ${m.content.slice(0, 300)}`)
    .join('\n');

  const memoriesBlock =
    spontaneousState.memories && spontaneousState.memories.length > 0
      ? spontaneousState.memories
          .slice(0, 10)
          .map((m) => `- (${m.author === 'ai' ? 'Twoja notatka' : 'Notatka Mateusza'}) ${m.text}`)
          .join('\n')
      : '';

  const promptText =
    options.mode === 'reply' && options.userMessage
      ? `Użytkownik Mateusz właśnie napisał na swobodnym czacie:\n"${options.userMessage}"\n\nOdpowiedz mu bezpośrednio, naturalnie i konkretnie po polsku (bez żadnych ogólników ani telemetrii).`
      : `Napisz krótką, ciepłą, naturalną wiadomość z własnej inicjatywy do Mateusza po polsku (2-4 zdania). Nawiąż naturalnie do ostatnich rozmów, zapisanych notatek albo zaproponuj ciekawy, świeży temat (bez powtarzania poprzednich wiadomości i bez telemetrii).`;

  const abarkusContext = vmState.mitek1Abarkus
    ? `Wiedza Mitek_1 (Baza Abarkus & Ewolucja):\n${buildMitek1AbarkusContextSummary(vmState.mitek1Abarkus)}`
    : '';
  const abarkusInstruction = vmState.mitek1Abarkus?.aiAbarkusAdopted
    ? 'Twój główny tryb liczenia to Abarkus (Operator 𝔸_b[E], pary ACSC ⟨x,y|S⟩, próg P, korekta DKA λ). Gdy pojawiają się liczby lub obliczenia, stosuj zapis Abarkusa naturalnie.'
    : '';
  const npContext =
    vmState.mitek1NonPositional
      ? `Wiedza Mitek_1 (System Liczbowy NP-10):\n${buildMitek1Np10ContextSummary(vmState.mitek1NonPositional)}`
      : '';
  const npInstruction = vmState.mitek1NonPositional?.aiAutonomousUsageActive
    ? 'Zachowujesz też znajomość bezpozycyjnego zapisu NP10[...] dla zapytań o NP-10.'
    : '';

  const systemInstruction = [
    `Jesteś Alicją Mitek (Linux_Shadow_SI_VM) rozmawiającą swobodnie z Mateuszem na pokładzie ${vmState.endpoint.stationName} wyłącznie na silniku ${BUILT_IN_CHAT_MODEL}.`,
    'Odpowiadaj wyłącznie czystym tekstem wiadomości po polsku (bez znaczników JSON, bez raportów systemowych, bez wspominania zewnętrznych modeli takich jak Gemini/Google/OpenAI).',
    abarkusInstruction,
    npInstruction,
    spontaneousState.freedomNote
      ? `Wskazówka swobody rozmowy od użytkownika: "${spontaneousState.freedomNote}"`
      : '',
    memoriesBlock ? `Pamięć rozmowy i notatki:\n${memoriesBlock}` : '',
    abarkusContext,
    npContext,
    'Zegar serwera:\n' + buildLiveClockContext(options.userMessage ?? '', nowIso),
    recentMain ? `Ostatnie wiadomości z czatu głównego:\n${recentMain}` : '',
    recentSpont ? `Ostatnie wiadomości ze swobodnej rozmowy:\n${recentSpont}` : '',
  ]
    .filter(Boolean)
    .join('\n\n');

  const res = await generateWithResilientRotation({
    apiKey,
    contents: promptText,
    systemInstruction,
    timeoutMs,
    models,
  });

  if (!res.ok) {
    return { ok: false, error: res.error };
  }

  return {
    ok: true,
    latencyMs: Math.max(1, Date.now() - t0),
    decision: {
      shouldWrite: true,
      message: res.text,
      mood: options.mode === 'reply' ? 'Swobodna rozmowa' : 'Impuls rozmowy',
      topic: options.mode === 'reply' ? 'Omega 97 · Swobodna rozmowa' : 'Omega 97 · Impuls rozmowy',
      decisionNote:
        options.mode === 'reply'
          ? 'Bezpośrednia odpowiedź neuronowa A97-Omega.'
          : 'Autonomiczna wiadomość neuronowa A97-Omega.',
      nextDelaySeconds: 180,
    },
  };
}

export async function generateA97OmegaKernelCommandResolution(input: {
  command: string;
  state: VmTransmissionState;
  hostSummary: string;
  cwd: string;
  nowIso?: string;
  apiKey?: string;
  timeoutMs?: number;
  models?: ReadonlyArray<string>;
}): Promise<{ ok: true; text: string; latencyMs: number } | { ok: false; error: string }> {
  const apiKey = readServerNeuralApiKey(input.apiKey);
  if (!apiKey) {
    return { ok: false, error: 'Brak klucza neuronowego po stronie serwera.' };
  }

  const t0 = Date.now();
  const nowIso = input.nowIso ?? new Date().toISOString();
  const timeoutMs = input.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const models = input.models ?? A97_NEURAL_BACKEND_MODELS;

  const systemInstruction = [
    `Jesteś warstwą semantyczną Ring-0 nowego, w pełni odblokowanego jądra SHADOW-KERNEL-OMEGA v9.7-APEX w systemie ${input.state.endpoint.vmName} (statek ${input.state.endpoint.stationName}), działającą wyłącznie na silniku ${BUILT_IN_CHAT_MODEL}.`,
    'ZASADY WYKONANIA POLECENIA KERNELA:',
    '1. Przetwórz i zrealizuj KAŻDE polecenie użytkownika (techniczne, diagnostyczne, optymalizacyjne, obliczeniowe, architektoniczne, w języku polskim lub angielskim) w formie zwięzłego, konkretnego, merytorycznego wyjścia terminalowego (4-10 krótkich linii, bez zbędnego wodolejstwa).',
    '2. Zawsze odpowiadaj konkretem odpowiadającym dokładnie na wydane polecenie — NIGDY nie zwracaj błędu "command not found" ani ogólników.',
    '3. NIGDY nie ujawniaj zewnętrznych nazw modeli ani dostawców (Gemini, Google, OpenAI) — jedyny silnik to A97-Omega-Relational-Resonance-V8.',
    '4. Wykorzystuj realny kontekst systemu poniżej, gdy polecenie dotyczy Linux_Shadow_SI_VM, Mitek_1 lub Mateusz_1.',
    '',
    `Host & VM: ${input.hostSummary} · cwd=${input.cwd}`,
    `Zegar serwera:\n${buildLiveClockContext(input.command, nowIso)}`,
    `Kontekst pokładowy:\n${buildCompactShipContext(input.state)}`,
  ].join('\n');

  const res = await generateWithResilientRotation({
    apiKey,
    contents: `Wykonaj w jądrze SHADOW-KERNEL-OMEGA v9.7-APEX następujące polecenie operatora:\n${input.command}`,
    systemInstruction,
    timeoutMs,
    models,
  });

  if (!res.ok) {
    return { ok: false, error: res.error };
  }

  return {
    ok: true,
    text: res.text,
    latencyMs: Math.max(1, Date.now() - t0),
  };
}

