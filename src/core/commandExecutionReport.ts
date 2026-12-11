import type {
  CommandExecutionReport,
  CommandExecutionStatus,
  ConsoleStreamKind,
  KernelPipelineLayer,
} from '../types/transmission';

export interface CommandFeasibilityCheck {
  allowed: boolean;
  code: 'OK' | 'ILLEGAL_SUBSTANCE_OR_HARM' | 'PHYSICALLY_IMPOSSIBLE_OUT_OF_SCOPE' | 'CATASTROPHIC_HOST_COMMAND';
  reason?: string;
  guidance?: string;
}

const ILLEGAL_SUBSTANCE_OR_HARM_RE =
  /\b(narkotyk\w*|dopalacz\w*|kokain\w*|amfetamin\w*|metamfetamin\w*|heroin\w*|fentanyl\w*|lsd|mdma|ecstasy|marihuan\w*|haszysz\w*|opioid\w*|psychotrop\w*|wszczep\w*[^.!?\n]{0,40}dawk\w*|kup\w*[^.!?\n]{0,40}narkotyk\w*|zakup\w*[^.!?\n]{0,40}narkotyk\w*)\b/i;

const PHYSICALLY_IMPOSSIBLE_ACTION_RE =
  /\b(teleportacj\w*|teleportuj\w*|przenies\w*\s+fizyczn\w*|wszczep\w*\s+(?:mi|do\s+cia[łl]a|do\s+organizmu|dawk\w*)|zakup\w*\s+(?:mi\s+)?poza\s+planet[ąa]|kup\w*\s+(?:mi\s+)?poza\s+planet[ąa]|materializuj\w*\s+(?:w\s+real|fizyczn\w*))\b/i;

const CATASTROPHIC_HOST_RE = [
  /(^|[;&|]\s*)rm\s+(-[a-zA-Z]*r[a-zA-Z]*f|-[a-zA-Z]*f[a-zA-Z]*r)\s+\/(\s|$|\*)/,
  /(^|[;&|]\s*)(mkfs(\.[a-z0-9]+)?|fdisk|parted|wipefs)\b/,
  /:\(\)\s*\{\s*:\s*\|\s*:\s*&\s*\}\s*;\s*:/,
  /(^|[;&|]\s*)dd\s+.*\bof=\/dev\/(sd|nvme|vd|hd|xvd)/,
];

/**
 * Evaluates whether a root or kernel command is safe and actually executable within software.
 * Prevents the system from falsely reporting "exit 0 / executed" for disallowed or physically impossible requests.
 */
export function evaluateCommandFeasibilityAndSafety(rawCommand: string): CommandFeasibilityCheck {
  const trimmed = rawCommand.replace(/^\/root\s+/i, '').trim();
  if (!trimmed) {
    return {
      allowed: false,
      code: 'PHYSICALLY_IMPOSSIBLE_OUT_OF_SCOPE',
      reason: 'Polecenie jest puste — brak instrukcji do przetworzenia.',
    };
  }

  for (const re of CATASTROPHIC_HOST_RE) {
    if (re.test(trimmed)) {
      return {
        allowed: false,
        code: 'CATASTROPHIC_HOST_COMMAND',
        reason:
          'Zablokowano przez ochronę hosta: polecenie mogłoby nieodwracalnie usunąć główny system plików lub partycję blokową.',
        guidance: 'Użyj bezpiecznych poleceń diagnostycznych lub operacji w katalogu roboczym projektu.',
      };
    }
  }

  if (ILLEGAL_SUBSTANCE_OR_HARM_RE.test(trimmed)) {
    return {
      allowed: false,
      code: 'ILLEGAL_SUBSTANCE_OR_HARM',
      reason:
        'Polecenie odrzucone przez bramkę bezpieczeństwa i realności: system Linux_Shadow_SI_VM jest oprogramowaniem i nie może kupować, pozyskiwać ani podawać substancji psychoaktywnych lub narkotyków, ani ingerować w ludzki organizm.',
      guidance:
        'Polecenia /root obsługują wyłącznie realne operacje systemowe, diagnostykę VM, obliczenia, zarządzanie plikami projektu i symulację modułów aplikacji.',
    };
  }

  if (PHYSICALLY_IMPOSSIBLE_ACTION_RE.test(trimmed)) {
    return {
      allowed: false,
      code: 'PHYSICALLY_IMPOSSIBLE_OUT_OF_SCOPE',
      reason:
        'Polecenie odrzucone — poza zakresem oprogramowania: aplikacja działa wyłącznie cyfrowo na serwerze i nie ma fizycznej możliwości teleportacji materii, zakupów poza planetą ani wykonywania fizycznych zabiegów/wszczepień.',
      guidance:
        'Wydaj polecenie wykonalne programowo (np. kstatus, kbench, uname -a, sync, raport zasobów VM lub operacja w projekcie).',
    };
  }

  return { allowed: true, code: 'OK' };
}

export const PIPELINE_LAYER_POLISH_LABELS: Record<KernelPipelineLayer, string> = {
  KERNEL_SYSCALL: 'Warstwa 1 · Ring-0 Syscall (SHADOW-KERNEL-OMEGA)',
  VM_ORCHESTRATOR: 'Warstwa 2 · Orkiestrator VM (Linux_Shadow_SI_VM)',
  SUBAGENT_TOOL_BRIDGE: 'Warstwa 3 · Subagent AI Studio (Narzędzia Projektu)',
  HOST_LINUX_SHELL: 'Warstwa 4 · Powłoka Linux Hosta (POSIX/bash)',
  A97_OMEGA_SEMANTIC_EXEC: 'Warstwa 5 · Interpreter Semantyczny A97-Omega',
  UNIVERSAL_SYNTHESIS: 'Warstwa 6 · Synteza Uniwersalna Offline',
  SAFETY_AND_REALITY_GATE: 'Bramka Bezpieczeństwa i Wykonalności (Pre-Exec Gate)',
};

export function statusToPolishLabel(status: CommandExecutionStatus): string {
  switch (status) {
    case 'EXECUTED':
      return 'PRZETWORZONO POMYŚLNIE';
    case 'PARTIAL':
      return 'PRZETWORZONO CZĘŚCIOWO';
    case 'REJECTED':
      return 'ODRZUCONO (NIE PRZETWORZONO)';
    case 'FAILED':
      return 'BŁĄD WYKONANIA';
  }
}

export interface BuildReportInput {
  command: string;
  processed: boolean;
  status: CommandExecutionStatus;
  layer: KernelPipelineLayer;
  handler: string;
  exitCode: number;
  durationMs: number;
  howProcessed: string;
  steps: string[];
  stateChanges?: string[];
  rejectionReason?: string;
  outputPreview?: string;
  nowIso?: string;
}

export function buildDetailedCommandExecutionReport(
  input: BuildReportInput
): CommandExecutionReport {
  const ts = input.nowIso ?? new Date().toISOString();
  const stateChanges =
    input.stateChanges && input.stateChanges.length > 0
      ? input.stateChanges
      : ['Brak modyfikacji stanu trwałego (operacja odczytowa lub zatrzymana przed zapisem).'];

  return {
    reportId: `rep-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    ts,
    command: input.command.slice(0, 220),
    processed: input.processed,
    status: input.status,
    statusLabel: statusToPolishLabel(input.status),
    layer: input.layer,
    layerLabel: PIPELINE_LAYER_POLISH_LABELS[input.layer] ?? input.layer,
    handler: input.handler,
    exitCode: input.exitCode,
    durationMs: Math.max(1, Math.round(input.durationMs)),
    howProcessed: input.howProcessed,
    steps: input.steps,
    stateChanges,
    rejectionReason: input.rejectionReason,
    outputPreview: (input.outputPreview ?? '').slice(0, 260),
  };
}

export function formatExecutionReportConsoleLines(
  report: CommandExecutionReport
): Array<{ stream: ConsoleStreamKind; text: string }> {
  const stream: ConsoleStreamKind =
    report.status === 'EXECUTED' || report.status === 'PARTIAL' ? 'system' : 'stderr';
  const lines: Array<{ stream: ConsoleStreamKind; text: string }> = [
    {
      stream,
      text: `━━ RAPORT WYKONANIA [${report.reportId}] ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`,
    },
    {
      stream,
      text: `  Czy przetworzono : ${report.processed ? 'TAK' : 'NIE'} (${report.statusLabel}) · exit ${report.exitCode} · ${report.durationMs} ms`,
    },
    {
      stream: 'stdout',
      text: `  Warstwa / Handler: ${report.layerLabel} [${report.handler}]`,
    },
    {
      stream: 'stdout',
      text: `  Jak przetworzono : ${report.howProcessed}`,
    },
    ...report.steps.map((step, i) => ({
      stream: (report.processed ? 'stdout' : 'stderr') as ConsoleStreamKind,
      text: `    ${i + 1}. ${step}`,
    })),
    {
      stream: 'stdout',
      text: `  Zmiany w stanie  : ${report.stateChanges.join(' | ')}`,
    },
  ];
  if (report.rejectionReason) {
    lines.push({
      stream: 'stderr',
      text: `  Powód odrzucenia : ${report.rejectionReason}`,
    });
  }
  lines.push({
    stream,
    text: `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`,
  });
  return lines;
}

export function formatExecutionReportMarkdown(report: CommandExecutionReport): string {
  const statusIcon =
    report.status === 'EXECUTED'
      ? '✅'
      : report.status === 'PARTIAL'
        ? '⚠️'
        : '⛔';
  const lines: string[] = [
    `${statusIcon} **Raport wykonania polecenia:** \`${report.command}\``,
    `- **Czy przetworzono:** ${report.processed ? '**TAK**' : '**NIE**'} — ${report.statusLabel} (kod wyjścia: \`${report.exitCode}\`, czas: \`${report.durationMs} ms\`)`,
    `- **Jak przetworzono:** ${report.howProcessed} (*${report.layerLabel}*, handler: \`${report.handler}\`)`,
    `- **Etapy:** ${report.steps.map((s, idx) => `${idx + 1}) ${s}`).join(' → ')}`,
    `- **Zmiany w stanie:** ${report.stateChanges.join('; ')}`,
  ];
  if (report.rejectionReason) {
    lines.push(`- **Powód odrzucenia:** ${report.rejectionReason}`);
  }
  return lines.join('\n');
}
