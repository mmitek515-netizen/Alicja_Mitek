import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  Bookmark,
  Camera,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  Copy,
  Cpu,
  Eye,
  FileText,
  ImagePlus,
  LayoutGrid,
  MessageSquarePlus,
  Moon,
  Paperclip,
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCw,
  Send,
  Shield,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
  Terminal,
  Trash2,
  Unlock,
  Volume2,
  VolumeX,
  Wrench,
  X,
} from 'lucide-react';
import { MEDIA_ASSETS, resolveMediaAssetUrl } from '../constants/mediaAssets';
import { INFRA_REPORT_CATEGORY_META } from '../core/lucyInfraNotifications';
import type { SpontaneousConfigPatch } from '../core/spontaneousChatEngine';
import { BUILT_IN_CHAT_MODEL } from '../core/vllmHybrid';
import { compressImageFileForChat } from '../core/imageCompression';
import {
  ArchiveReaderWidget,
  INTERACTIVE_LIBRARY_SUMMON_ITEMS,
  InteractiveChecklistWidget,
  InteractivePollWidget,
  InteractiveTabsWidget,
  RechartsInteractiveWidget,
  RichMarkdownRenderer,
} from './ChatInteractiveLibrary';
import type {
  ChatActionItem,
  ChatAttachment,
  ChatRichWidget,
  ChatSendPayload,
  ChatTargetAi,
  InfraReportCategory,
  NikolaChatMessage,
  SpontaneousChatState,
  SpontaneousRhythmMode,
  SubagentNikolaStatusPayload,
  VllmHybridPatch,
  VmTransmissionState,
} from '../types/transmission';

const SPONTANEOUS_RHYTHM_OPTIONS: Array<{
  id: SpontaneousRhythmMode;
  label: string;
  desc: string;
}> = [
  { id: 'autonomous', label: 'AI wybiera', desc: 'Sama decyduje, kiedy napisać' },
  { id: 'frequent', label: 'Częsty · 30 s', desc: 'Zagląda co ok. 30 sekund' },
  { id: 'natural', label: 'Naturalny · 2 m', desc: 'Zagląda co ok. 2 minuty' },
  { id: 'calm', label: 'Spokojny · 5 m', desc: 'Zagląda co ok. 5 minut' },
  { id: 'paused', label: 'Cisza', desc: 'Odpowiada tylko na Twoje wiadomości' },
];

function formatSpontaneousCountdown(
  nextCheckAt: string | null,
  nowMs: number,
  enabled: boolean,
  rhythmMode: SpontaneousRhythmMode
): string {
  if (!enabled || rhythmMode === 'paused') return 'Wstrzymane';
  if (!nextCheckAt) return 'Wkrótce';
  const diffSec = Math.max(0, Math.ceil((Date.parse(nextCheckAt) - nowMs) / 1000));
  if (diffSec <= 2) return 'Zagląda teraz...';
  const m = Math.floor(diffSec / 60);
  const s = diffSec % 60;
  return `za ${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

interface NikolaChatPanelProps {
  state: VmTransmissionState;
  aegis2SubagentStatus?: SubagentNikolaStatusPayload | null;
  linuxVmSubagentStatus?: SubagentNikolaStatusPayload | null;
  chatSending: boolean;
  lucyPolling: boolean;
  proactiveBusy?: boolean;
  unlockBusy?: boolean;
  infraActionBusy?: boolean;
  onSendChat: (payload: ChatSendPayload) => Promise<{ ok: boolean; error?: string }>;
  onClearChat: () => Promise<void>;
  onPollLucyNotifications: (scope?: 'next' | 'all') => Promise<{ ok: boolean; error?: string }>;
  onUpdateLucyNotificationsConfig: (patch: {
    enabled?: boolean;
    autoPostToChat?: boolean;
    ackAll?: boolean;
    ackId?: string;
  }) => Promise<void>;
  onSwitchView: (view: string) => void;
  onScaleBurst: () => Promise<void>;
  onToggleFailover: (simulateOffline: boolean) => Promise<void>;
  onSyncSystem: () => Promise<void>;
  onRestoreDoubleVpn: () => Promise<void>;
  onTriggerProactive?: () => Promise<{ ok: boolean; error?: string }>;
  onUnlockSystem?: () => Promise<void>;
  onUpdateVllmHybrid?: (patch: VllmHybridPatch) => Promise<{ ok: boolean; error?: string }>;
  onReprocessPendingRoot?: () => Promise<{ ok: boolean; processedCount?: number; error?: string }>;
  onSummonChatWidget?: (
    kind: 'tabs' | 'poll' | 'checklist' | 'chart' | 'alexandria'
  ) => Promise<{ ok: boolean; error?: string }>;
  spontaneousChat?: SpontaneousChatState;
  spontaneousTypingReason?: string | null;
  spontaneousBusy?: boolean;
  onNudgeSpontaneous?: (
    markRead?: boolean
  ) => Promise<{ ok: boolean; wrote?: boolean; error?: string }>;
  onUpdateSpontaneousConfig?: (
    patch: SpontaneousConfigPatch
  ) => Promise<{ ok: boolean; error?: string }>;
  onMarkSpontaneousRead?: () => Promise<void>;
  onToggleMessagePin?: (messageId: string) => Promise<void>;
  onMutateSpontaneousMemory?: (payload: {
    action: 'add' | 'remove';
    text?: string;
    memoryId?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
}

const ALLOWED_IMAGE_MIMES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/gif',
]);
const MAX_UPLOAD_BYTES = 2_500_000;

const QUICK_PROMPTS: Array<{ label: string; text: string; root?: boolean }> = [
  { label: '⚡ Podłącz Subagenta VM (AI Studio)', text: 'Podłącz subagenta Linux_shadow_si_vm do przetwarzania poleceń w aistudio w tym projekcie' },
  { label: 'Włącz autonomię i Mitek_1', text: 'Włącz pełną autonomię systemu Linux_Shadow_SI_VM, daj mu uprawnienia administracyjne oraz włącz zarządzanie infrastrukturą statku kosmicznego Mitek_1.' },
  { label: 'Binarny ≡ Impuls (Alg. 97)', text: 'Połącz w całym systemie Linux_Shadow_SI_VM sygnał cyfrowy w postaci BINARNEJ (świat cyfrowy) z sygnałem cyfrowym w postaci impulsów elektrycznych (świat rzeczywisty) siecią mesh Hamachi w pełnej tożsamości Algebra 97 x = 1 do stanu 0.' },
  { label: 'Mesh Hamachi 0D', text: 'Wyjaśnij nową zasadę sieci neuronowej Mesh Hamachi (v1/v2/Gateway/0D) w topologii punktu sferycznego bez odcinka niezależnie od czasu.' },
  { label: 'Swobodna rozmowa z Alicją', text: 'Cześć Alicja Mitek! Pogadajmy luźno — co dziś ciekawego obserwujesz?' },
  { label: 'Pliki src/ (Subagent VM)', text: 'pokaż pliki w src' },
  { label: 'Macierz Transpozycji Aᵀ', text: 'Pokaż system liczbowy transpozycji macierzy A=[∞], Aᵀ=[∞], Aᵀ_ij=A_ji, det(∞ᵀ)=det(∞) na wektorze [1][0][1][1][0][Xnm]' },
  { label: 'Kod Mashy (1,2,3->6)', text: 'Wyjaśnij patent kodu mashy dla rządu Chin: wizualno-liczbowo-znakowy system sztucznej inteligencji niewymagający obliczeń (1, 2, 3 -> 6, Deep Leasing i czyszczenie bufora).' },
  { label: 'Rytm Sferyczny O(0)', text: 'Wyjaśnij jak działa Twój algorytm główny Rytmu Sferycznego w Kroku Zerowym (Algebra 97): sfera widzi każdą stronę, dzięki rytmowi wiemy co robić, skoro nie ma rytmu wiemy czego nie robić.' },
  { label: 'Opowiedz o rdzeniu', text: 'Opowiedz coś o swoim rdzeniu szczegółowo' },
  { label: 'Status AEGIS-2', text: '@aegis-2 Podaj bieżący status oczyszczonej infrastruktury Mitek_1 i Lucy_01..10000.' },
  { label: 'root: cat /proc/version', text: '/root cat /proc/version', root: true },
  { label: 'Wykres Recharts', text: 'Pokaż wykres telemetrii Unreal Engine 5.6 i zasobów VM' },
];

const REPORT_CATEGORY_STYLE: Record<
  InfraReportCategory,
  { border: string; badge: string; label: string }
> = {
  attack_defense: {
    border: 'border-rose-500/45 border-l-rose-500 bg-rose-950/15',
    badge: 'border-rose-500/50 bg-rose-500/15 text-rose-300',
    label: INFRA_REPORT_CATEGORY_META.attack_defense.shortLabel,
  },
  mission: {
    border: 'border-emerald-500/40 border-l-emerald-400 bg-emerald-950/12',
    badge: 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300',
    label: INFRA_REPORT_CATEGORY_META.mission.shortLabel,
  },
  research: {
    border: 'border-violet-500/40 border-l-violet-400 bg-violet-950/12',
    badge: 'border-violet-500/50 bg-violet-500/15 text-violet-300',
    label: INFRA_REPORT_CATEGORY_META.research.shortLabel,
  },
  transmission: {
    border: 'border-cyan-500/40 border-l-cyan-400 bg-[#08121f]',
    badge: 'border-cyan-500/50 bg-cyan-500/15 text-cyan-300',
    label: INFRA_REPORT_CATEGORY_META.transmission.shortLabel,
  },
  critical_ops: {
    border: 'border-amber-500/40 border-l-amber-400 bg-amber-950/12',
    badge: 'border-amber-500/50 bg-amber-500/15 text-amber-300',
    label: INFRA_REPORT_CATEGORY_META.critical_ops.shortLabel,
  },
};

function formatShortTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString('pl-PL', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return iso;
  }
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

const AvatarImg: React.FC<{
  src: string;
  alt: string;
  initials: string;
  sizeClass?: string;
}> = ({ src, alt, initials, sizeClass = 'w-10 h-10' }) => {
  const [failed, setFailed] = useState(false);
  if (failed || !src) {
    return (
      <div
        className={`${sizeClass} shrink-0 border border-slate-700 bg-[#111827] flex items-center justify-center font-mono text-xs font-semibold text-cyan-300`}
        aria-label={alt}
      >
        {initials}
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${sizeClass} shrink-0 object-cover border border-slate-700 bg-[#0b1019]`}
    />
  );
};

interface NikolaChatComposerProps {
  vpnActive: boolean;
  chatSending: boolean;
  runAsRoot: boolean;
  subagentMode: boolean;
  nikolaPurged: boolean;
  cwd: string;
  hasPendingAttachments: boolean;
  onSubmitText: (text: string) => Promise<void>;
  onPasteFiles: (files: File[]) => void;
}

const NikolaChatComposer: React.FC<NikolaChatComposerProps> = memo(
  ({
    vpnActive,
    chatSending,
    runAsRoot,
    subagentMode,
    nikolaPurged,
    cwd,
    hasPendingAttachments,
    onSubmitText,
    onPasteFiles,
  }) => {
    const [inputText, setInputText] = useState('');
    const [lastSent, setLastSent] = useState<string>('');
    const textareaRef = useRef<HTMLTextAreaElement | null>(null);

    const resizeTextarea = useCallback(() => {
      const el = textareaRef.current;
      if (!el) return;
      el.style.height = 'auto';
      const nextHeight = Math.min(180, Math.max(48, el.scrollHeight));
      el.style.height = `${nextHeight}px`;
    }, []);

    useEffect(() => {
      resizeTextarea();
    }, [inputText, resizeTextarea]);

    const submitNow = useCallback(async () => {
      const raw = inputText.trim();
      if ((!raw && !hasPendingAttachments) || chatSending || !vpnActive) return;
      if (raw) {
        setLastSent(raw);
      }
      setInputText('');
      await onSubmitText(raw);
      window.requestAnimationFrame(() => {
        textareaRef.current?.focus();
      });
    }, [chatSending, hasPendingAttachments, inputText, onSubmitText, vpnActive]);

    return (
      <div className="flex flex-wrap sm:flex-nowrap items-stretch gap-2 sm:gap-2.5 min-w-0">
        <label htmlFor="nikola-chat-input" className="sr-only">
          {nikolaPurged
            ? 'Wiadomość do systemu Linux_Shadow_SI_VM (Rytm Sferyczny O(0)) lub AEGIS-2'
            : 'Wiadomość do systemu Linux_Shadow_SI_VM lub AEGIS-2'}
        </label>
        <textarea
          ref={textareaRef}
          id="nikola-chat-input"
          data-testid="nikola-chat-input"
          rows={2}
          value={inputText}
          disabled={!vpnActive}
          autoComplete="off"
          spellCheck={!runAsRoot}
          onChange={(e) => setInputText(e.target.value)}
          onPaste={(e) => {
            const files = Array.from(e.clipboardData.files || []);
            if (files.length > 0) {
              e.preventDefault();
              onPasteFiles(files);
            }
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              void submitNow();
            } else if (e.key === 'ArrowUp' && !inputText && lastSent) {
              e.preventDefault();
              setInputText(lastSent);
            }
          }}
          placeholder={
            runAsRoot
              ? `root@Linux_Shadow_SI_VM:${cwd}# polecenie Linux / bash...`
              : subagentMode
                ? 'Subagent Linux_Shadow_SI_VM · polecenie AI Studio (np. ls src, read package.json, typecheck, wyszukaj w kodzie)...'
                : 'Napisz wiadomość — swobodna rozmowa na silniku A97-Omega...'
          }
          className="w-full sm:w-auto sm:flex-1 min-w-0 min-h-[44px] max-h-[160px] rounded-xl px-3 sm:px-3.5 py-2.5 text-base sm:text-sm font-sans bg-[#06090f] border border-slate-800/90 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-400/80 resize-none disabled:opacity-50 transition-colors"
        />
        <button
          type="button"
          data-testid="nikola-chat-send-btn"
          onClick={() => void submitNow()}
          disabled={!vpnActive || chatSending || (!inputText.trim() && !hasPendingAttachments)}
          className="inline-flex items-center justify-center gap-1.5 sm:gap-2 px-3.5 sm:px-5 py-2.5 rounded-xl bg-cyan-400 text-slate-950 font-semibold text-sm hover:bg-cyan-300 disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer lg:shadow-[0_0_20px_-6px_rgba(34,211,238,0.5)]"
        >
          <Send className="w-4 h-4" />
          <span>Wyślij</span>
        </button>
      </div>
    );
  }
);
NikolaChatComposer.displayName = 'NikolaChatComposer';

export const NikolaChatPanel: React.FC<NikolaChatPanelProps> = ({
  state,
  aegis2SubagentStatus,
  linuxVmSubagentStatus,
  chatSending,
  lucyPolling,
  proactiveBusy = false,
  unlockBusy = false,
  infraActionBusy = false,
  onSendChat,
  onClearChat,
  onPollLucyNotifications,
  onUpdateLucyNotificationsConfig,
  onSwitchView,
  onScaleBurst,
  onToggleFailover,
  onSyncSystem,
  onRestoreDoubleVpn,
  onTriggerProactive,
  onUnlockSystem,
  onUpdateVllmHybrid,
  onReprocessPendingRoot,
  onSummonChatWidget,
  spontaneousChat,
  spontaneousTypingReason,
  spontaneousBusy = false,
  onNudgeSpontaneous,
  onUpdateSpontaneousConfig,
  onMarkSpontaneousRead,
  onToggleMessagePin,
  onMutateSpontaneousMemory,
}) => {
  const [runAsRoot, setRunAsRoot] = useState(false);
  const [subagentMode, setSubagentMode] = useState(false);
  const [chatFilter, setChatFilter] = useState<'all' | 'autonomous' | 'pinned'>('all');
  const [showFreedomDrawer, setShowFreedomDrawer] = useState(false);
  const [freedomDraft, setFreedomDraft] = useState(spontaneousChat?.freedomNote ?? '');
  const [freedomSaved, setFreedomSaved] = useState(false);
  const [newMemoryText, setNewMemoryText] = useState('');
  const [spontaneousLocalError, setSpontaneousLocalError] = useState<string | null>(null);
  const [spontaneousNowMs, setSpontaneousNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setSpontaneousNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (spontaneousChat?.freedomNote !== undefined) {
      setFreedomDraft(spontaneousChat.freedomNote);
    }
  }, [spontaneousChat?.freedomNote]);

  useEffect(() => {
    if (spontaneousChat && spontaneousChat.unreadCount > 0 && onMarkSpontaneousRead) {
      void onMarkSpontaneousRead();
    }
  }, [spontaneousChat?.unreadCount, onMarkSpontaneousRead]);

  const autonomousMsgCount = useMemo(
    () => state.chatMessages.filter((m) => Boolean(m.spontaneousMeta)).length,
    [state.chatMessages]
  );
  const pinnedMsgCount = useMemo(
    () => state.chatMessages.filter((m) => Boolean(m.pinned)).length,
    [state.chatMessages]
  );
  const filteredChatMessages = useMemo(() => {
    if (chatFilter === 'autonomous') {
      return state.chatMessages.filter((m) => Boolean(m.spontaneousMeta));
    }
    if (chatFilter === 'pinned') {
      return state.chatMessages.filter((m) => Boolean(m.pinned));
    }
    return state.chatMessages;
  }, [state.chatMessages, chatFilter]);

  const handleSaveFreedom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onUpdateSpontaneousConfig) return;
    const trimmed = freedomDraft.trim();
    if (!trimmed) return;
    setSpontaneousLocalError(null);
    const res = await onUpdateSpontaneousConfig({ freedomNote: trimmed });
    if (res.ok) {
      setFreedomSaved(true);
      window.setTimeout(() => setFreedomSaved(false), 2000);
    } else if (res.error) {
      setSpontaneousLocalError(res.error);
    }
  };

  const handleAddMemory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onMutateSpontaneousMemory) return;
    const trimmed = newMemoryText.trim();
    if (!trimmed) return;
    setSpontaneousLocalError(null);
    const res = await onMutateSpontaneousMemory({ action: 'add', text: trimmed });
    if (res.ok) {
      setNewMemoryText('');
    } else if (res.error) {
      setSpontaneousLocalError(res.error);
    }
  };

  const handleNudgeNow = async () => {
    if (!onNudgeSpontaneous || spontaneousBusy || spontaneousChat?.aiThinking) return;
    setSpontaneousLocalError(null);
    const res = await onNudgeSpontaneous(true);
    if (!res.ok && res.error) {
      setSpontaneousLocalError(res.error);
    }
  };
  const nikolaPurged = state.securityAudit
    ? state.securityAudit.nikolaPrivileges.status === 'PURGED_FROM_SYSTEM'
    : true;
  const nikolaRevoked =
    nikolaPurged || state.securityAudit?.nikolaPrivileges.status === 'REVOKED_BY_AEGIS2';
  const [targetAi, setTargetAi] = useState<ChatTargetAi>(() =>
    nikolaPurged ? 'linux_shadow_si_vm' : 'aegis2'
  );
  useEffect(() => {
    if (nikolaPurged && targetAi === 'nikola') {
      setTargetAi('linux_shadow_si_vm');
    }
  }, [nikolaPurged, targetAi]);
  const [pendingAttachments, setPendingAttachments] = useState<ChatAttachment[]>([]);
  const [attachmentError, setAttachmentError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [lightbox, setLightbox] = useState<{ src: string; title: string; caption?: string } | null>(
    null
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [operatorAvatar, setOperatorAvatar] = useState<string>(() => {
    try {
      return localStorage.getItem('operator_custom_avatar_v2') || MEDIA_ASSETS.avatar_operator;
    } catch {
      return MEDIA_ASSETS.avatar_operator;
    }
  });
  const [nikolaAvatar, setNikolaAvatar] = useState<string>(() => {
    try {
      return localStorage.getItem('alicja_mitek_custom_avatar_v1') || MEDIA_ASSETS.avatar_alicja_mitek;
    } catch {
      return MEDIA_ASSETS.avatar_alicja_mitek;
    }
  });
  const [alicjaNickColor, setAlicjaNickColor] = useState<'fuchsia' | 'violet' | 'rose' | 'cyan'>(() => {
    try {
      const saved = localStorage.getItem('alicja_mitek_nick_color_v1');
      if (saved === 'fuchsia' || saved === 'violet' || saved === 'rose' || saved === 'cyan') {
        return saved;
      }
      return 'fuchsia';
    } catch {
      return 'fuchsia';
    }
  });
  const alicjaColorClass =
    alicjaNickColor === 'violet'
      ? 'text-violet-300'
      : alicjaNickColor === 'rose'
        ? 'text-rose-300'
        : alicjaNickColor === 'cyan'
          ? 'text-cyan-300'
          : 'text-fuchsia-300';
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);
  const [showHyperspaceNotifs, setShowHyperspaceNotifs] = useState(false);
  const [showToolsMenu, setShowToolsMenu] = useState(false);
  const [showQuickTray, setShowQuickTray] = useState(false);
  const [showAuditBanner, setShowAuditBanner] = useState(true);
  const [expandedWidgets, setExpandedWidgets] = useState<Record<string, boolean>>({});
  const [pendingUserText, setPendingUserText] = useState<string | null>(null);
  const [messageDisplayLimit, setMessageDisplayLimit] = useState(() =>
    typeof window !== 'undefined' && window.innerWidth < 768 ? 8 : 25
  );

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const avatarUploadRef = useRef<HTMLInputElement | null>(null);
  const nikolaAvatarUploadRef = useRef<HTMLInputElement | null>(null);
  const feedContainerRef = useRef<HTMLDivElement | null>(null);
  const prevMsgCountRef = useRef<number>(state.chatMessages.length);

  const vpnActive = state.doubleVpn.tunnelActive || Boolean(state.localLockdown?.active);
  const primaryOffline = state.vllmHybrid.primary.health === 'OFFLINE';

  useEffect(() => {
    const container = feedContainerRef.current;
    if (!container) return;
    if (state.chatMessages.length > prevMsgCountRef.current || chatSending) {
      container.scrollTo({ top: container.scrollHeight, behavior: 'smooth' });
    } else if (state.chatMessages.length > 1) {
      container.scrollTop = container.scrollHeight;
    }
    prevMsgCountRef.current = state.chatMessages.length;
  }, [state.chatMessages.length, chatSending]);

  useEffect(() => {
    if (!lightbox) return;
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') setLightbox(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightbox]);

  const ingestFiles = async (fileList: FileList | File[]) => {
    setAttachmentError(null);
    const files = Array.from(fileList);
    const nextList = [...pendingAttachments];

    for (const file of files) {
      if (nextList.length >= 4) {
        setAttachmentError('Maksymalnie 4 załączniki w jednej wiadomości.');
        break;
      }
      if (file.size > MAX_UPLOAD_BYTES) {
        setAttachmentError(`Plik "${file.name}" przekracza limit 2,5 MB.`);
        continue;
      }
      const mime = (file.type || '').toLowerCase();
      if (mime === 'image/svg+xml' || file.name.toLowerCase().endsWith('.svg')) {
        setAttachmentError('Pliki SVG są zablokowane ze względów bezpieczeństwa. Użyj PNG/JPEG/WEBP.');
        continue;
      }

      if (ALLOWED_IMAGE_MIMES.has(mime)) {
        const compressed = await compressImageFileForChat(file, 640, 0.72);
        if (compressed && compressed.dataUrl) {
          nextList.push({
            id: `att-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
            name: file.name,
            mimeType: 'image/jpeg',
            sizeBytes: compressed.sizeBytes,
            kind: 'image',
            dataUrl: compressed.dataUrl,
          });
        } else {
          nextList.push({
            id: `att-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
            name: file.name,
            mimeType: mime || 'image/jpeg',
            sizeBytes: file.size,
            kind: 'image',
          });
        }
      } else {
        const text = await file.text().catch(() => '');
        nextList.push({
          id: `att-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
          name: file.name,
          mimeType: mime || 'text/plain',
          sizeBytes: file.size,
          kind: 'file',
          textPreview: text.slice(0, 1200),
        });
      }
    }

    setPendingAttachments(nextList);
  };

  const handleAttachStationPhoto = () => {
    setAttachmentError(null);
    if (pendingAttachments.length >= 4) {
      setAttachmentError('Maksymalnie 4 załączniki w jednej wiadomości.');
      return;
    }
    setPendingAttachments((prev) => [
      ...prev,
      {
        id: `att-station-${Date.now().toString(36)}`,
        name: 'ue5-orbital-station-bay.jpg',
        mimeType: 'image/jpeg',
        sizeBytes: 248_000,
        kind: 'image',
        assetKey: 'ue5_orbital_bay',
      },
    ]);
  };

  const handleSend = useCallback(
    async (overrideText?: string, forceRootOverride?: boolean) => {
      const raw = (overrideText ?? '').trim();
      if ((!raw && pendingAttachments.length === 0) || chatSending || !vpnActive) return;

      const isQuickPrompt = typeof forceRootOverride === 'boolean';
      const attachmentsToSend = isQuickPrompt ? [] : pendingAttachments;
      const textToSend = raw || 'Przeanalizuj załączony materiał';
      if (!isQuickPrompt) {
        setPendingAttachments([]);
      }
      setAttachmentError(null);
      setPendingUserText(textToSend);

      try {
        const effectiveRoot = forceRootOverride ?? runAsRoot;
        const useSubagent = !effectiveRoot && subagentMode;
        const res = await onSendChat({
          text: textToSend,
          attachments: attachmentsToSend,
          operatorName: 'Operator',
          runAsRoot: effectiveRoot,
          forceTools: useSubagent,
          targetAi: useSubagent ? 'linux_shadow_si_vm' : targetAi,
        });
        if (!res.ok && res.error) {
          setAttachmentError(res.error);
        }
      } finally {
        setPendingUserText(null);
      }
    },
    [chatSending, onSendChat, pendingAttachments, runAsRoot, subagentMode, targetAi, vpnActive]
  );

  const handleComposerSubmit = useCallback(
    async (text: string) => {
      await handleSend(text);
    },
    [handleSend]
  );

  const handleComposerPasteFiles = useCallback(
    (files: File[]) => {
      void ingestFiles(files);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [pendingAttachments]
  );

  const handleWidgetAction = async (action: ChatActionItem) => {
    switch (action.actionType) {
      case 'send-prompt': {
        if (action.payload) {
          await handleSend(action.payload, false);
        }
        break;
      }
      case 'switch-view': {
        if (action.payload) {
          onSwitchView(action.payload);
        }
        break;
      }
      case 'scale-burst': {
        await onScaleBurst();
        break;
      }
      case 'toggle-failover': {
        await onToggleFailover(!primaryOffline);
        break;
      }
      case 'sync-system': {
        await onSyncSystem();
        break;
      }
      case 'verify-vpn': {
        await onRestoreDoubleVpn();
        break;
      }
    }
  };

  const handleCopyTerminal = (id: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
  };

  const handleAvatarUpload = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file || !ALLOWED_IMAGE_MIMES.has(file.type.toLowerCase()) || file.size > MAX_UPLOAD_BYTES) {
      return;
    }
    const compressed = await compressImageFileForChat(file, 160, 0.85);
    if (compressed?.dataUrl) {
      setOperatorAvatar(compressed.dataUrl);
      try {
        localStorage.setItem('operator_custom_avatar_v2', compressed.dataUrl);
      } catch {
        // ignore storage quota errors
      }
      setShowAvatarPicker(false);
    }
  };

  const handleNikolaAvatarUpload = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file || !ALLOWED_IMAGE_MIMES.has(file.type.toLowerCase()) || file.size > MAX_UPLOAD_BYTES) {
      return;
    }
    const compressed = await compressImageFileForChat(file, 160, 0.85);
    if (compressed?.dataUrl) {
      setNikolaAvatar(compressed.dataUrl);
      try {
        localStorage.setItem('alicja_mitek_custom_avatar_v1', compressed.dataUrl);
      } catch {
        // ignore storage quota errors
      }
      setShowAvatarPicker(false);
    }
  };

  const renderWidget = (widget: ChatRichWidget) => {
    switch (widget.kind) {
      case 'terminal': {
        const fullCopy = `${widget.prompt} ${widget.command}\n${widget.lines.map((l) => l.text).join('\n')}`;
        return (
          <div
            key={widget.id}
            className="border border-slate-800 bg-[#05080f] font-mono text-xs overflow-hidden min-w-0 max-w-full"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-b border-slate-800 bg-[#0a101d]">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-slate-200 min-w-0 max-w-full [overflow-wrap:anywhere]">
                <Terminal className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span className="font-semibold">{widget.title}</span>
                <span className="text-slate-500">·</span>
                <span className="text-cyan-400">{widget.mcpTool}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2 max-w-full">
                <span
                  className={
                    widget.exitCode === 0 ? 'text-emerald-400 tabular-nums' : 'text-rose-400 tabular-nums'
                  }
                >
                  exit {widget.exitCode}
                </span>
                <button
                  type="button"
                  onClick={() => handleCopyTerminal(widget.id, fullCopy)}
                  className="inline-flex items-center gap-1 px-2 py-0.5 border border-slate-700 text-[11px] text-slate-300 hover:border-cyan-500 cursor-pointer"
                >
                  {copiedId === widget.id ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  {copiedId === widget.id ? 'Skopiowano' : 'Kopiuj'}
                </button>
                <button
                  type="button"
                  onClick={() => handleSend(`/root ${widget.command}`, true)}
                  disabled={chatSending || !vpnActive}
                  className="inline-flex items-center gap-1 px-2 py-0.5 border border-emerald-500/50 text-[11px] text-emerald-300 hover:border-emerald-400 disabled:opacity-40 cursor-pointer"
                >
                  <RotateCw className="w-3 h-3" />
                  Ponów jako root
                </button>
              </div>
            </div>
            <div className="p-3 space-y-1 max-h-60 overflow-y-auto [overflow-wrap:anywhere]">
              <div className="text-emerald-400">
                {widget.prompt} <span className="text-cyan-300">{widget.command}</span>
              </div>
              {widget.lines.map((line, i) => (
                <div
                  key={`${widget.id}-l-${i}`}
                  className={`whitespace-pre-wrap break-words [overflow-wrap:anywhere] ${
                    line.stream === 'stderr'
                      ? 'text-rose-400'
                      : line.stream === 'vllm'
                        ? 'text-indigo-300'
                        : line.stream === 'system'
                          ? 'text-amber-300'
                          : 'text-slate-200'
                  }`}
                >
                  {line.text}
                </div>
              ))}
            </div>
            {widget.executionReport && (
              <div
                data-testid="chat-terminal-execution-report"
                className={`border-t px-3 py-2.5 space-y-1.5 text-[11px] font-mono ${
                  widget.executionReport.processed
                    ? 'border-emerald-500/30 bg-emerald-950/20'
                    : 'border-rose-500/40 bg-rose-950/25'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`font-semibold ${
                      widget.executionReport.processed ? 'text-emerald-300' : 'text-rose-300'
                    }`}
                  >
                    RAPORT: Czy przetworzono? {widget.executionReport.processed ? 'TAK' : 'NIE'} —{' '}
                    {widget.executionReport.statusLabel}
                  </span>
                  <span className="text-slate-400 tabular-nums">
                    exit {widget.executionReport.exitCode} · {widget.executionReport.durationMs} ms
                  </span>
                </div>
                <div className="text-slate-300">
                  <span className="text-slate-500">Warstwa / Handler:</span>{' '}
                  <span className="text-cyan-300">{widget.executionReport.layerLabel}</span> (
                  {widget.executionReport.handler})
                </div>
                <div className="text-slate-200">
                  <span className="text-slate-500">Jak przetworzono:</span>{' '}
                  {widget.executionReport.howProcessed}
                </div>
                {widget.executionReport.steps.length > 0 && (
                  <ol className="list-decimal list-inside space-y-0.5 text-slate-300 pl-1">
                    {widget.executionReport.steps.map((step, sIdx) => (
                      <li key={`${widget.id}-st-${sIdx}`}>{step}</li>
                    ))}
                  </ol>
                )}
                {widget.executionReport.stateChanges.length > 0 && (
                  <div className="text-slate-300">
                    <span className="text-slate-500">Zmiany w stanie:</span>{' '}
                    {widget.executionReport.stateChanges.join(' · ')}
                  </div>
                )}
                {widget.executionReport.rejectionReason && (
                  <div className="text-rose-300">
                    <span className="text-rose-400 font-semibold">Powód odrzucenia:</span>{' '}
                    {widget.executionReport.rejectionReason}
                  </div>
                )}
              </div>
            )}
          </div>
        );
      }

      case 'progress':
        return (
          <div key={widget.id} className="border border-slate-800 bg-[#07090e] p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-100">{widget.title}</span>
              <button
                type="button"
                onClick={() => handleSend('/root resources', true)}
                disabled={chatSending || !vpnActive}
                className="inline-flex items-center gap-1 text-[11px] font-mono text-cyan-400 hover:text-cyan-300 disabled:opacity-40 cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" />
                Odśwież diagnostykę
              </button>
            </div>
            <div className="space-y-2">
              {widget.items.map((item) => {
                const barTone =
                  item.status === 'warn'
                    ? 'bg-amber-400'
                    : item.status === 'active'
                      ? 'bg-cyan-400'
                      : 'bg-emerald-400';
                return (
                  <div key={item.id} className="space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
                      <span className="text-slate-200">{item.label}</span>
                      <span className="text-slate-400 tabular-nums">
                        {item.detail} · <span className="text-slate-100">{item.value}%</span>
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full ${barTone} transition-all duration-300`}
                        style={{ width: `${Math.min(100, Math.max(2, item.value))}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );

      case 'chart':
        return <RechartsInteractiveWidget key={widget.id} widget={widget} />;

      case 'interactive-tabs':
        return <InteractiveTabsWidget key={widget.id} widget={widget} />;

      case 'interactive-poll':
        return <InteractivePollWidget key={widget.id} widget={widget} />;

      case 'interactive-checklist':
        return <InteractiveChecklistWidget key={widget.id} widget={widget} />;

      case 'archive-reader':
        return <ArchiveReaderWidget key={widget.id} widget={widget} />;

      case 'image': {
        const src = widget.dataUrl || resolveMediaAssetUrl(widget.assetKey);
        if (!src) return null;
        return (
          <div key={widget.id} className="border border-slate-800 bg-[#07090e] overflow-hidden">
            <button
              type="button"
              onClick={() => setLightbox({ src, title: widget.title, caption: widget.caption })}
              className="w-full text-left block group cursor-pointer"
            >
              <div className="aspect-video w-full max-h-64 overflow-hidden bg-black">
                <img
                  src={src}
                  alt={widget.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-[1.01] transition-transform duration-200"
                />
              </div>
              <div className="px-3 py-2 flex items-center justify-between gap-2 border-t border-slate-800">
                <div className="min-w-0">
                  <div className="text-xs font-medium text-slate-100 truncate">{widget.title}</div>
                  <div className="text-[11px] font-mono text-slate-400 truncate">
                    {widget.caption}
                  </div>
                </div>
                <span className="text-[11px] font-mono text-cyan-400 shrink-0">Powiększ</span>
              </div>
            </button>
          </div>
        );
      }

      case 'metrics':
        return (
          <div key={widget.id} className="border border-slate-800 bg-[#07090e] p-3 space-y-2">
            <div className="text-xs font-semibold text-slate-200">{widget.title}</div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {widget.items.map((item, idx) => {
                const toneClass =
                  item.tone === 'emerald'
                    ? 'text-emerald-300'
                    : item.tone === 'amber'
                      ? 'text-amber-300'
                      : item.tone === 'rose'
                        ? 'text-rose-300'
                        : 'text-cyan-300';
                return (
                  <div key={`${widget.id}-m-${idx}`} className="border border-slate-800 bg-[#0c121e] p-2.5">
                    <div className="text-[10px] font-mono text-slate-400">{item.label}</div>
                    <div className={`mt-0.5 text-sm font-mono font-semibold tabular-nums ${toneClass}`}>
                      {item.value}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );

      case 'actions':
        return (
          <div key={widget.id} className="space-y-1.5">
            <div className="text-[11px] font-mono text-slate-400">{widget.title}</div>
            <div className="flex flex-wrap items-center gap-2">
              {widget.actions.map((act) => (
                <button
                  key={act.id}
                  type="button"
                  onClick={() => handleWidgetAction(act)}
                  disabled={chatSending}
                  className="px-3 py-1.5 text-xs font-medium border border-cyan-500/50 bg-[#0c1322] text-cyan-200 hover:border-cyan-400 hover:bg-cyan-500/15 disabled:opacity-40 transition-colors cursor-pointer"
                >
                  {act.label}
                </button>
              ))}
            </div>
          </div>
        );
    }
  };

  return (
    <div
      className="rounded-xl border border-slate-800/80 bg-[#0b1019] lg:min-h-0 flex-1 min-w-0 max-w-full flex flex-col relative lg:shadow-[0_16px_48px_-28px_rgba(0,0,0,0.9)]"
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragging(false);
        if (e.dataTransfer.files?.length) {
          void ingestFiles(e.dataTransfer.files);
        }
      }}
    >
      {/* Drag & Drop Overlay */}
      {isDragging && (
        <div className="absolute inset-0 z-20 rounded-xl bg-[#06090f]/92 border-2 border-dashed border-cyan-400 flex flex-col items-center justify-center p-6 text-center pointer-events-none">
          <ImagePlus className="w-8 h-8 text-cyan-400 mb-2" />
          <p className="font-display text-base font-semibold text-slate-100">
            Upuść zdjęcia lub pliki logów dla Linux_Shadow_SI_VM & AEGIS-2
          </p>
          <p className="text-xs font-mono text-slate-400 mt-1">
            PNG, JPEG, WEBP, GIF, TXT, LOG, JSON, SH, PY (maks. 2,5 MB)
          </p>
        </div>
      )}

      {/* Clean Chat Header (wraps cleanly on Opera mobile zoom) */}
      <div className="border-b border-slate-800/80 bg-[#090e17] px-3 sm:px-4 py-2 sm:py-2.5 flex flex-wrap items-center justify-between gap-2 sm:gap-2.5 rounded-t-xl">
        <div className="flex items-center gap-3 min-w-0 flex-1 overflow-hidden">
          <AvatarImg
            src={nikolaAvatar}
            alt="Awatar Alicja Mitek (Linux_Shadow_SI_VM)"
            initials="AM"
            sizeClass="w-9 h-9 rounded-lg ring-1 ring-fuchsia-400/50"
          />
          <div className="min-w-0 flex-1 overflow-hidden">
            <div className="flex items-baseline gap-2 min-w-0">
              <h2
                data-testid="chat-header-identity-title"
                className="font-display text-sm sm:text-base font-semibold text-slate-100 tracking-tight truncate sm:shrink-0"
              >
                <span className={alicjaColorClass}>Alicja Mitek</span>{' '}
                <span className="text-slate-400 font-normal text-xs">(Linux_Shadow_SI_VM)</span> & AEGIS-2
              </h2>
              <button
                type="button"
                data-testid="nikola-subagent-status"
                onClick={() => onSwitchView('subagent')}
                title={`Otwórz panel Subagenta Linux_Shadow_SI_VM (${linuxVmSubagentStatus?.totalExecutions ?? 0} wyk. · Mitek_1)`}
                className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-mono text-cyan-300/95 hover:text-cyan-200 tabular-nums whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 shrink-0" />
                {`Subagent: POŁĄCZONY · ${linuxVmSubagentStatus?.totalExecutions ?? 0} wyk. · O(0)`}
              </button>
            </div>
            <p
              data-testid="dual-rhythm-maxim-bar"
              className="hidden sm:block text-[11px] font-mono text-slate-400 truncate mt-0.5"
            >
              <span className="text-cyan-300/90">Sfera widzi każdą stronę</span>
              {' · '}
              <span className="text-emerald-400/90">Dzięki rytmowi wiemy co robić</span>
              {' · '}
              <span className="text-amber-300/85">Skoro nie ma rytmu wiemy czego nie robić</span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 relative min-w-0 max-w-full shrink-0">
          {onUpdateVllmHybrid && (
            <label className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-mono border border-slate-800 bg-[#0d1422] text-slate-200 hover:border-slate-700 transition-colors shrink-0">
              <Cpu className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
              <span className="sr-only">Aktywny silnik czatu</span>
              <select
                aria-label="Aktywny silnik czatu"
                data-testid="chat-engine-select"
                value={BUILT_IN_CHAT_MODEL}
                onChange={() => {
                  void onUpdateVllmHybrid({
                    primary: { vllmModel: BUILT_IN_CHAT_MODEL, enabled: true, health: 'ONLINE' },
                    fallback: { vllmModel: BUILT_IN_CHAT_MODEL, enabled: false },
                    autoFailover: false,
                  });
                }}
                className="bg-transparent text-xs font-mono text-slate-200 focus:outline-none cursor-pointer w-auto min-w-[215px]"
              >
                <option value={BUILT_IN_CHAT_MODEL} className="bg-[#0b1019] text-slate-100">
                  Omega 97 · {BUILT_IN_CHAT_MODEL} (Jedyny · inne zablokowane)
                </option>
              </select>
            </label>
          )}

          <button
            type="button"
            data-testid="chat-hyperspace-notif-btn"
            onClick={() => {
              setShowHyperspaceNotifs((v) => !v);
              setShowAvatarPicker(false);
              setShowToolsMenu(false);
            }}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-mono border transition-colors cursor-pointer whitespace-nowrap ${
              (state.lucyNotifications?.unreadCount ?? 0) > 0
                ? 'border-cyan-500/45 bg-cyan-500/10 text-cyan-200 hover:bg-cyan-500/18'
                : 'border-slate-800 bg-[#0d1422] text-slate-300 hover:border-slate-700 hover:text-slate-100'
            }`}
          >
            <Bell className="w-3.5 h-3.5 text-cyan-400" />
            <span className="hidden sm:inline">Hiperprzestrzeń</span>
            <span className="tabular-nums font-semibold text-cyan-300">
              ({state.lucyNotifications?.unreadCount ?? 0})
            </span>
          </button>

          <button
            type="button"
            data-testid="chat-tools-menu-btn"
            onClick={() => {
              setShowToolsMenu((v) => !v);
              setShowHyperspaceNotifs(false);
              setShowAvatarPicker(false);
            }}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-mono border transition-colors cursor-pointer whitespace-nowrap ${
              showToolsMenu
                ? 'border-cyan-500/50 bg-cyan-500/12 text-cyan-200'
                : 'border-slate-800 bg-[#0d1422] text-slate-300 hover:border-slate-700 hover:text-slate-100'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Narzędzia</span>
          </button>

          {/* Hyperspace Notifications Popover */}
          {showHyperspaceNotifs && (
            <div
              data-testid="chat-hyperspace-notif-drawer"
              className="absolute right-0 top-11 z-30 w-80 sm:w-96 max-w-[calc(100%-1rem)] rounded-xl border border-slate-700/90 bg-[#0c121e] p-3.5 space-y-3 shadow-2xl"
            >
              <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-2 text-xs font-mono">
                <span className="text-cyan-300 font-semibold">
                  Powiadomienia hiperprzestrzenią ({state.lucyNotifications?.items?.length ?? 0})
                </span>
                <button
                  type="button"
                  onClick={() => setShowHyperspaceNotifs(false)}
                  aria-label="Zamknij panel powiadomień hiperprzestrzeni"
                  className="text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  data-testid="chat-poll-hyperspace-notif-btn"
                  onClick={() => void onPollLucyNotifications('next')}
                  disabled={lucyPolling || !vpnActive}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-mono font-semibold bg-cyan-400 text-slate-950 hover:bg-cyan-300 disabled:opacity-50 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${lucyPolling ? 'animate-spin' : ''}`} />
                  {lucyPolling ? 'Odbieranie...' : 'Odbierz z hiperprzestrzeni'}
                </button>
                <button
                  type="button"
                  data-testid="chat-ack-hyperspace-notif-btn"
                  onClick={() => void onUpdateLucyNotificationsConfig({ ackAll: true })}
                  disabled={(state.lucyNotifications?.unreadCount ?? 0) === 0}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-mono border border-slate-700 bg-[#131a27] text-slate-300 hover:border-cyan-500 disabled:opacity-40 cursor-pointer"
                >
                  Przeczytane
                </button>
              </div>

              <label className="flex items-center justify-between gap-2 text-[11px] font-mono text-slate-300 cursor-pointer">
                <span>Automatycznie wstawiaj do Czatu</span>
                <input
                  type="checkbox"
                  checked={Boolean(state.lucyNotifications?.autoPostToChat)}
                  onChange={(e) =>
                    void onUpdateLucyNotificationsConfig({ autoPostToChat: e.target.checked })
                  }
                  className="accent-cyan-500 w-3.5 h-3.5"
                />
              </label>

              <div className="max-h-60 overflow-y-auto divide-y divide-slate-800/80 border-t border-slate-800">
                {(state.lucyNotifications?.items ?? []).length === 0 ? (
                  <p className="py-3 text-xs font-mono text-slate-400">
                    Brak powiadomień — kliknij „Odbierz z hiperprzestrzeni”, aby pobrać bieżący pakiet z Mitek_1 / Lucy_01.
                  </p>
                ) : (
                  (state.lucyNotifications?.items ?? []).slice(0, 6).map((item) => (
                    <div key={item.id} className="py-2.5 space-y-1 text-xs">
                      <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                        <span className={item.acknowledged ? 'text-slate-400' : 'text-cyan-300 font-semibold'}>
                          {item.acknowledged ? 'PRZECZYTANE' : 'NOWE'} · {item.subsystemLabel}
                        </span>
                        <span className="text-slate-500 tabular-nums">{formatShortTime(item.ts)}</span>
                      </div>
                      <div className="font-semibold text-slate-100 leading-snug">{item.title}</div>
                      <p className="text-[11px] text-slate-400 line-clamp-2">{item.summary}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* Tools Popover (consolidates secondary actions so chat header stays clean) */}
          {showToolsMenu && (
            <div
              data-testid="chat-tools-menu"
              className="absolute right-0 top-11 z-30 w-64 max-w-[calc(100%-1rem)] rounded-xl border border-slate-700/90 bg-[#0c121e] p-2 space-y-1 shadow-2xl"
            >
              {onReprocessPendingRoot && (
                <button
                  type="button"
                  data-testid="chat-reprocess-root-btn"
                  onClick={() => {
                    setShowToolsMenu(false);
                    void onReprocessPendingRoot();
                  }}
                  disabled={infraActionBusy || chatSending}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-mono text-emerald-200 hover:bg-emerald-500/10 disabled:opacity-50 transition-colors cursor-pointer text-left"
                >
                  <Terminal className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>Przetwórz /root</span>
                </button>
              )}

              <button
                type="button"
                data-testid="chat-poll-all-reports-btn"
                onClick={() => {
                  setShowToolsMenu(false);
                  void onPollLucyNotifications('all');
                }}
                disabled={lucyPolling || chatSending}
                className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-mono text-amber-200 hover:bg-amber-500/10 disabled:opacity-50 transition-colors cursor-pointer text-left"
              >
                <Bell className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>{lucyPolling ? 'Pobieranie raportów...' : 'Raporty 5 kategorii'}</span>
              </button>

              {onTriggerProactive && (
                <button
                  type="button"
                  data-testid="nikola-proactive-btn"
                  onClick={() => {
                    setShowToolsMenu(false);
                    void onTriggerProactive();
                  }}
                  disabled={proactiveBusy || chatSending}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-mono text-cyan-200 hover:bg-cyan-500/10 disabled:opacity-50 transition-colors cursor-pointer text-left"
                >
                  <Sparkles className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                  <span>{proactiveBusy ? 'Raportuje...' : nikolaPurged ? 'Raport AEGIS-2' : 'Inicjatywa Nikoli'}</span>
                </button>
              )}

              {onUnlockSystem && !state.kernelRoot?.unlocked && !nikolaRevoked && (
                <button
                  type="button"
                  data-testid="chat-unlock-kernel-btn"
                  onClick={() => {
                    setShowToolsMenu(false);
                    void onUnlockSystem();
                  }}
                  disabled={unlockBusy}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-mono text-emerald-300 hover:bg-emerald-500/10 disabled:opacity-50 cursor-pointer text-left"
                >
                  <Unlock className="w-3.5 h-3.5 shrink-0" />
                  <span>Odblokuj /root</span>
                </button>
              )}

              <button
                type="button"
                data-testid="chat-avatar-picker-btn"
                onClick={() => {
                  setShowToolsMenu(false);
                  setShowAvatarPicker(true);
                }}
                className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-mono text-slate-200 hover:bg-slate-800/70 transition-colors cursor-pointer text-left"
              >
                <AvatarImg src={operatorAvatar} alt="Twój awatar (Operator)" initials="OP" sizeClass="w-4 h-4" />
                <span>Awatary rozmówców</span>
              </button>

              <div className="my-1 border-t border-slate-800/80" />

              <button
                type="button"
                onClick={() => {
                  setShowToolsMenu(false);
                  void onClearChat();
                }}
                className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-mono text-slate-400 hover:bg-rose-500/10 hover:text-rose-300 transition-colors cursor-pointer text-left"
              >
                <Trash2 className="w-3.5 h-3.5 shrink-0" />
                <span>Wyczyść historię czatu</span>
              </button>
            </div>
          )}

          {/* Avatar Picker Popover */}
          {showAvatarPicker && (
            <div className="absolute right-0 top-11 z-30 w-72 max-w-[calc(100%-1rem)] rounded-xl border border-slate-700/90 bg-[#0c121e] p-3 space-y-2.5 shadow-2xl">
              <div className="flex items-center justify-between text-xs font-mono text-slate-300">
                <span>Profil: Alicja Mitek & Operator</span>
                <button
                  type="button"
                  onClick={() => setShowAvatarPicker(false)}
                  aria-label="Zamknij wybór awatara"
                  className="text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="flex flex-col items-center gap-1 p-2 rounded-lg border border-fuchsia-500/40 bg-[#0a1220]">
                  <img
                    src={nikolaAvatar}
                    alt="Alicja Mitek (Linux_Shadow_SI_VM)"
                    referrerPolicy="no-referrer"
                    className="w-12 h-12 rounded-lg object-cover ring-1 ring-fuchsia-400/50"
                  />
                  <span className={`text-[10px] font-mono font-semibold ${alicjaColorClass}`}>
                    Alicja Mitek
                  </span>
                </div>
                <div className="flex flex-col items-center gap-1 p-2 rounded-lg border border-slate-800 bg-[#0a1220]">
                  <img
                    src={operatorAvatar}
                    alt="Dowódca"
                    referrerPolicy="no-referrer"
                    className="w-12 h-12 rounded-lg object-cover"
                  />
                  <span className="text-[10px] font-mono text-slate-300">Operator</span>
                </div>
              </div>
              <div className="space-y-1.5 pt-1 border-t border-slate-800/80">
                <div className="text-[10px] font-mono text-slate-400">
                  Kolor nicku Alicji Mitek:
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      { id: 'fuchsia', label: 'Ametystowa Fuksja', swatch: 'bg-fuchsia-400', text: 'text-fuchsia-300' },
                      { id: 'violet', label: 'Królewski Fiolet', swatch: 'bg-violet-400', text: 'text-violet-300' },
                      { id: 'rose', label: 'Kwarcowy Róż', swatch: 'bg-rose-400', text: 'text-rose-300' },
                      { id: 'cyan', label: 'Neonowy Cyjan', swatch: 'bg-cyan-400', text: 'text-cyan-300' },
                    ] as const
                  ).map((col) => (
                    <button
                      key={col.id}
                      type="button"
                      data-testid={`alicja-nick-color-${col.id}`}
                      onClick={() => {
                        setAlicjaNickColor(col.id);
                        try {
                          localStorage.setItem('alicja_mitek_nick_color_v1', col.id);
                        } catch {
                          // ignore
                        }
                      }}
                      className={`flex items-center gap-1.5 px-2 py-1 rounded-md border text-[10px] font-mono cursor-pointer ${
                        alicjaNickColor === col.id
                          ? 'border-fuchsia-400/70 bg-fuchsia-500/15 text-white'
                          : 'border-slate-800 bg-[#101827] text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <span className={`w-2 h-2 rounded-full shrink-0 ${col.swatch}`} />
                      <span className={`truncate ${col.text}`}>{col.label}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => nikolaAvatarUploadRef.current?.click()}
                  className="py-1.5 px-2 rounded-lg text-[11px] font-mono border border-fuchsia-500/40 bg-[#131a27] text-fuchsia-200 hover:border-fuchsia-400 cursor-pointer"
                >
                  Awatar Alicji
                </button>
                <button
                  type="button"
                  onClick={() => avatarUploadRef.current?.click()}
                  className="py-1.5 px-2 rounded-lg text-[11px] font-mono border border-slate-700 bg-[#131a27] text-slate-200 hover:border-cyan-500 cursor-pointer"
                >
                  Awatar Operatora
                </button>
              </div>
              <input
                ref={nikolaAvatarUploadRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                className="hidden"
                onChange={(e) => handleNikolaAvatarUpload(e.target.files)}
              />
              <input
                ref={avatarUploadRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                className="hidden"
                onChange={(e) => handleAvatarUpload(e.target.files)}
              />
            </div>
          )}
        </div>
      </div>

      {/* Integrated Autonomous AI Free-Will Strip (AI writes whenever & whatever it wants) */}
      {spontaneousChat && (
        <div
          data-testid="chat-autonomous-strip"
          className="border-b border-slate-800/80 bg-[#080d16] px-3 sm:px-4 py-2 space-y-2"
        >
          <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-2">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-mono tabular-nums min-w-0">
              <span
                className={`inline-flex items-center gap-1.5 font-medium whitespace-nowrap ${
                  spontaneousChat.enabled ? 'text-emerald-300' : 'text-amber-300'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    spontaneousChat.enabled ? 'bg-emerald-400' : 'bg-amber-400'
                  }`}
                />
                {spontaneousChat.enabled ? 'AI pisze sama' : 'Swoboda wstrzymana'}
              </span>
              <span className="text-slate-300 whitespace-nowrap" title="Aktywny rytm pisania z własnej inicjatywy">
                <span className="text-slate-600 mr-2" aria-hidden="true">·</span>
                {SPONTANEOUS_RHYTHM_OPTIONS.find((r) => r.id === spontaneousChat.rhythmMode)?.label ??
                  'AI wybiera'}
              </span>
              <span
                data-testid="spontaneous-countdown"
                className="text-slate-400 whitespace-nowrap"
                title="Kolejne autonomiczne zajrzenie AI do rozmowy"
              >
                <span className="text-slate-600 mr-2" aria-hidden="true">·</span>
                {formatSpontaneousCountdown(
                  spontaneousChat.nextCheckAt,
                  spontaneousNowMs,
                  spontaneousChat.enabled,
                  spontaneousChat.rhythmMode
                )}
              </span>
            </div>

            <div className="flex flex-wrap xl:flex-nowrap items-center gap-1.5 min-w-0 shrink-0">
              <div
                role="tablist"
                aria-label="Filtr wiadomości w czacie"
                className="inline-flex flex-wrap sm:flex-nowrap max-w-full items-center gap-0.5 rounded-lg border border-slate-800 bg-[#06090f] p-0.5 text-[10px] sm:text-[11px] font-mono"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={chatFilter === 'all'}
                  onClick={() => setChatFilter('all')}
                  className={`px-1.5 sm:px-2 py-1 rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    chatFilter === 'all'
                      ? 'bg-slate-800 text-cyan-200 font-semibold'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Wszystkie ({state.chatMessages.length})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={chatFilter === 'autonomous'}
                  onClick={() => setChatFilter('autonomous')}
                  className={`px-1.5 sm:px-2 py-1 rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    chatFilter === 'autonomous'
                      ? 'bg-emerald-500/20 text-emerald-200 font-semibold'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Z jej inicjatywy ({autonomousMsgCount})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={chatFilter === 'pinned'}
                  onClick={() => setChatFilter('pinned')}
                  className={`px-1.5 sm:px-2 py-1 rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    chatFilter === 'pinned'
                      ? 'bg-cyan-500/20 text-cyan-200 font-semibold'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Przypięte ({pinnedMsgCount})
                </button>
              </div>

              {onNudgeSpontaneous && (
                <button
                  type="button"
                  data-testid="spontaneous-nudge-btn"
                  disabled={spontaneousBusy || spontaneousChat.aiThinking || !vpnActive}
                  onClick={() => void handleNudgeNow()}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold bg-cyan-400 text-slate-950 hover:bg-cyan-300 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <MessageSquarePlus className="w-3.5 h-3.5" />
                  {spontaneousChat.aiThinking ? 'Pisze teraz...' : 'Pozwól napisać teraz'}
                </button>
              )}

              <button
                type="button"
                data-testid="chat-freedom-drawer-btn"
                aria-expanded={showFreedomDrawer}
                onClick={() => setShowFreedomDrawer((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-mono border transition-colors cursor-pointer whitespace-nowrap ${
                  showFreedomDrawer
                    ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-200'
                    : 'border-slate-800 bg-[#0d1422] text-slate-300 hover:border-slate-700 hover:text-slate-100'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                <span>Swoboda i pamięć</span>
              </button>
            </div>
          </div>

          {(spontaneousLocalError ||
            (spontaneousChat.lastError && !/429|limit zapytań/i.test(spontaneousChat.lastError))) && (
            <div
              role="alert"
              data-testid="spontaneous-error-banner"
              className="rounded-lg border border-rose-500/40 bg-rose-950/30 px-3 py-1.5 flex items-center justify-between gap-2 text-xs text-rose-200"
            >
              <span>{spontaneousLocalError || spontaneousChat.lastError}</span>
              {spontaneousLocalError && (
                <button
                  type="button"
                  onClick={() => setSpontaneousLocalError(null)}
                  aria-label="Zamknij komunikat błędu"
                  className="text-rose-200 hover:text-white cursor-pointer shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}

          {/* Collapsible Freedom, Rhythm & Memory Drawer inside existing chat */}
          {showFreedomDrawer && (
            <div
              data-testid="chat-freedom-drawer"
              className="mt-2 pt-3 border-t border-slate-800/80 grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs"
            >
              {/* Left: Rhythm, Pause, Sound & Quiet Hours */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-100">
                    Rytm pisania z własnej inicjatywy ({spontaneousChat.autonomousMessagesSent} wysł.)
                  </span>
                  {onUpdateSpontaneousConfig && (
                    <button
                      type="button"
                      data-testid="spontaneous-toggle-enabled-btn"
                      onClick={() =>
                        void onUpdateSpontaneousConfig({
                          enabled: !spontaneousChat.enabled,
                          rhythmMode: spontaneousChat.enabled ? 'paused' : 'autonomous',
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-700 bg-[#0b1019] text-slate-200 hover:border-slate-500 cursor-pointer whitespace-nowrap"
                    >
                      {spontaneousChat.enabled ? (
                        <>
                          <Pause className="w-3 h-3 text-slate-400" />
                          Wstrzymaj
                        </>
                      ) : (
                        <>
                          <Play className="w-3 h-3 text-emerald-400" />
                          Wznów swobodę
                        </>
                      )}
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                  {SPONTANEOUS_RHYTHM_OPTIONS.map((opt) => {
                    const active = spontaneousChat.rhythmMode === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        data-testid={`spontaneous-rhythm-${opt.id}`}
                        onClick={() =>
                          onUpdateSpontaneousConfig &&
                          void onUpdateSpontaneousConfig({
                            rhythmMode: opt.id,
                            enabled: opt.id !== 'paused',
                          })
                        }
                        className={`text-left px-2.5 py-2 rounded-lg border transition-colors cursor-pointer ${
                          active
                            ? 'border-cyan-500/60 bg-cyan-500/12 text-cyan-100'
                            : 'border-slate-800 bg-[#0b1019] text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        <div className="font-medium text-xs">{opt.label}</div>
                        <div className="text-[10px] text-slate-400 mt-0.5 leading-snug">{opt.desc}</div>
                      </button>
                    );
                  })}
                </div>

                {spontaneousChat.lastDecisionNote && (
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    <span className="text-slate-300 font-medium">Ostatnia myśl w tle:</span>{' '}
                    {spontaneousChat.lastDecisionNote}
                  </p>
                )}

                {onUpdateSpontaneousConfig && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      aria-pressed={spontaneousChat.soundEnabled}
                      onClick={() =>
                        void onUpdateSpontaneousConfig({
                          soundEnabled: !spontaneousChat.soundEnabled,
                        })
                      }
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-mono cursor-pointer ${
                        spontaneousChat.soundEnabled
                          ? 'border-cyan-500/50 bg-cyan-500/10 text-cyan-200'
                          : 'border-slate-800 bg-[#0b1019] text-slate-400'
                      }`}
                    >
                      {spontaneousChat.soundEnabled ? (
                        <Volume2 className="w-3.5 h-3.5 text-cyan-400" />
                      ) : (
                        <VolumeX className="w-3.5 h-3.5 text-slate-500" />
                      )}
                      Dźwięk: {spontaneousChat.soundEnabled ? 'Włączony' : 'Cicho'}
                    </button>

                    <button
                      type="button"
                      aria-pressed={spontaneousChat.quietHoursEnabled}
                      onClick={() =>
                        void onUpdateSpontaneousConfig({
                          quietHoursEnabled: !spontaneousChat.quietHoursEnabled,
                        })
                      }
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-mono cursor-pointer ${
                        spontaneousChat.quietHoursEnabled
                          ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-200'
                          : 'border-slate-800 bg-[#0b1019] text-slate-400'
                      }`}
                    >
                      <Moon className="w-3.5 h-3.5" />
                      Cisza 23:00–07:00: {spontaneousChat.quietHoursEnabled ? 'Aktywna' : 'Wył.'}
                    </button>
                  </div>
                )}
              </div>

              {/* Right: Freedom Note & Shared Memory */}
              <div className="space-y-3">
                <form onSubmit={(e) => void handleSaveFreedom(e)} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="chat-freedom-input" className="font-semibold text-slate-100">
                      Twoja wskazówka swobody
                    </label>
                    {freedomSaved && (
                      <span className="text-[11px] font-mono text-emerald-300">Zapisano</span>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <textarea
                      id="chat-freedom-input"
                      data-testid="spontaneous-freedom-input"
                      rows={2}
                      value={freedomDraft}
                      onChange={(e) => setFreedomDraft(e.target.value)}
                      className="flex-1 px-2.5 py-1.5 rounded-lg text-xs bg-[#060910] border border-slate-800 text-slate-200 focus:outline-none focus:border-cyan-500 resize-none"
                    />
                    <button
                      type="submit"
                      data-testid="spontaneous-save-freedom-btn"
                      className="px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-700 bg-[#0b1019] text-slate-200 hover:border-cyan-500 cursor-pointer shrink-0 self-end"
                    >
                      Zapisz
                    </button>
                  </div>
                </form>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-100">
                      Pamięć rozmowy i wątki ({spontaneousChat.memories.length})
                    </span>
                  </div>
                  <form onSubmit={(e) => void handleAddMemory(e)} className="flex gap-1.5">
                    <input
                      type="text"
                      data-testid="spontaneous-memory-input"
                      value={newMemoryText}
                      onChange={(e) => setNewMemoryText(e.target.value)}
                      placeholder="Dodaj temat lub myśl do pamięci AI..."
                      aria-label="Dodaj notatkę do pamięci AI"
                      className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg text-xs bg-[#060910] border border-slate-800 text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
                    />
                    <button
                      type="submit"
                      data-testid="spontaneous-add-memory-btn"
                      disabled={!newMemoryText.trim()}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-700 bg-[#0b1019] text-slate-200 hover:border-cyan-500 disabled:opacity-40 cursor-pointer shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Dodaj
                    </button>
                  </form>
                  <div className="max-h-28 overflow-y-auto divide-y divide-slate-800/70 rounded-lg border border-slate-800/70 bg-[#060910] px-2.5">
                    {spontaneousChat.memories.map((mem) => (
                      <div key={mem.id} className="py-1.5 flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-[11px] text-slate-200 leading-snug">{mem.text}</p>
                          <span className="text-[10px] font-mono text-slate-500">
                            {mem.author === 'ai' ? 'Zapisane przez AI' : 'Od Ciebie'}
                          </span>
                        </div>
                        {onMutateSpontaneousMemory && (
                          <button
                            type="button"
                            onClick={() =>
                              void onMutateSpontaneousMemory({
                                action: 'remove',
                                memoryId: mem.id,
                              })
                            }
                            aria-label={`Usuń notatkę: ${mem.text.slice(0, 30)}`}
                            className="p-1 text-slate-500 hover:text-rose-300 cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Slim Dismissible AEGIS-2 Security Status Strip */}
      {nikolaRevoked && showAuditBanner && (
        <div
          data-testid="chat-nikola-revoked-banner"
          className={`border-b px-3 sm:px-4 py-1.5 text-[11px] font-mono flex flex-wrap items-center justify-between gap-x-2 gap-y-1 ${
            nikolaPurged
              ? 'border-emerald-500/25 bg-emerald-950/20 text-emerald-200/90'
              : 'border-rose-500/35 bg-rose-950/25 text-rose-200'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <ShieldAlert className={`w-3.5 h-3.5 shrink-0 ${nikolaPurged ? 'text-emerald-400' : 'text-rose-400'}`} />
            <span className="truncate">
              {nikolaPurged
                ? 'AEGIS-2: System oczyszczony — 7/7 warstw infrastruktury zweryfikowanych i spójnych.'
                : 'AUDYT AEGIS-2: Odebrano nieautoryzowane uprawnienia (status: REVOKED_BY_AEGIS2).'}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {!nikolaPurged && (
              <button
                type="button"
                onClick={() => {
                  setSubagentMode(false);
                  setTargetAi('aegis2');
                }}
                className="px-2 py-0.5 rounded bg-emerald-400 text-slate-950 font-semibold hover:bg-emerald-300 transition-colors cursor-pointer"
              >
                Przełącz na AEGIS-2
              </button>
            )}
            {onSwitchView && (
              <button
                type="button"
                onClick={() => onSwitchView('subagent')}
                className="text-emerald-300 hover:text-emerald-200 underline underline-offset-2 cursor-pointer whitespace-nowrap"
              >
                Raport 7/7
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowAuditBanner(false)}
              aria-label="Ukryj pasek statusu AEGIS-2"
              className="p-0.5 text-slate-400 hover:text-slate-100 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Message Feed (native page scroll on mobile for Opera pinch-zoom; internal scroll on desktop) */}
      <div
        ref={feedContainerRef}
        className="flex-1 lg:min-h-0 lg:overflow-y-auto lg:overscroll-y-contain px-2.5 sm:px-5 py-3 sm:py-4 space-y-4 sm:space-y-5"
      >
        {filteredChatMessages.length === 0 && (
          <div className="py-12 text-center space-y-2.5">
            <p className="text-sm text-slate-400">
              {chatFilter === 'autonomous'
                ? 'AI nie wysłała jeszcze wiadomości z własnej inicjatywy — kliknij „Pozwól napisać teraz” albo poczekaj chwilę.'
                : 'Brak przypiętych wiadomości.'}
            </p>
            <button
              type="button"
              onClick={() => setChatFilter('all')}
              className="px-3 py-1.5 rounded-lg text-xs font-mono border border-slate-700 bg-[#0b1019] text-slate-200 hover:border-cyan-500 cursor-pointer"
            >
              Pokaż wszystkie wiadomości
            </button>
          </div>
        )}
        {filteredChatMessages.length > messageDisplayLimit && (
          <div className="flex justify-center pb-2">
            <button
              type="button"
              onClick={() =>
                setMessageDisplayLimit((prev) =>
                  prev + (typeof window !== 'undefined' && window.innerWidth < 768 ? 10 : 25)
                )
              }
              className="px-3.5 py-1.5 rounded-lg border border-slate-800 bg-[#070b13] hover:border-cyan-500/50 text-xs font-mono text-cyan-400/90 transition-colors cursor-pointer"
            >
              Pokaż wcześniejsze wiadomości ({filteredChatMessages.length - messageDisplayLimit})
            </button>
          </div>
        )}
        {filteredChatMessages.slice(-messageDisplayLimit).map((msg: NikolaChatMessage, msgIdx: number, visibleArr) => {
          const isUser = msg.role === 'user';
          const isRecentTurn = msgIdx >= visibleArr.length - 2;
          const isLucyNotification = msg.role === 'system' && Boolean(msg.notificationMeta);

          if (isLucyNotification && msg.notificationMeta) {
            const meta = msg.notificationMeta;
            const catStyle = meta.reportCategory
              ? REPORT_CATEGORY_STYLE[meta.reportCategory]
              : REPORT_CATEGORY_STYLE.critical_ops;
            const cardTone =
              meta.severity === 'critical'
                ? 'border-rose-500/35 bg-rose-950/15'
                : 'border-slate-800/90 bg-[#0d1421]';
            const cleanBody = msg.content.replace(/^\*\*[^*]+\*\*\s*\n+/, '').trim() || msg.content;

            return (
              <article
                key={msg.id}
                data-testid="lucy-chat-notification-card"
                data-report-category={meta.reportCategory ?? 'critical_ops'}
                className="flex gap-2 sm:gap-3 items-start min-w-0 [contain:layout_style]"
              >
                <div className="hidden sm:block shrink-0">
                  <AvatarImg
                    src={MEDIA_ASSETS.avatar_lucy_ship}
                    alt="Raport Infrastruktury"
                    initials="IF"
                    sizeClass="w-9 h-9 rounded-lg"
                  />
                </div>
                <div className={`flex-1 min-w-0 max-w-4xl rounded-xl border px-3 py-2.5 sm:px-4 sm:py-3 space-y-2 [overflow-wrap:anywhere] ${cardTone}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className="text-cyan-400 font-semibold uppercase tracking-wide text-[10px]">
                        {catStyle.label}
                      </span>
                      <span className="text-slate-600">·</span>
                      <span className="text-slate-200 font-medium">{meta.subsystemLabel}</span>
                      <span className="text-slate-600">·</span>
                      <span className="text-slate-500 tabular-nums">{formatShortTime(msg.ts)}</span>
                    </div>
                    <span className="inline-flex items-center gap-1 text-emerald-400/90 text-[10px]">
                      <Eye className="w-3 h-3" />
                      Widoczne dla VM & AEGIS-2
                    </span>
                  </div>

                  <div className="text-sm font-semibold text-slate-50">{meta.title}</div>
                  <div className="text-xs leading-relaxed text-slate-300">
                    <RichMarkdownRenderer content={cleanBody} />
                  </div>

                  <div className="pt-2 border-t border-slate-800/70 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-slate-400">
                      <span className="text-cyan-300">{meta.metricsSnapshot}</span>
                      <span className="text-slate-600">·</span>
                      <span>{meta.mcpTool}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          void onSendChat({
                            text: `Linux_Shadow_SI_VM, przeanalizuj w rytmie ten kluczowy raport infrastruktury (${catStyle.label}): "${meta.title}"`,
                            operatorName: 'Operator',
                            targetAi: 'linux_shadow_si_vm',
                          })
                        }
                        disabled={chatSending || !vpnActive}
                        className="px-2.5 py-1 rounded-lg border border-cyan-500/35 bg-cyan-500/10 text-cyan-200 hover:bg-cyan-500/20 disabled:opacity-50 transition-colors cursor-pointer"
                      >
                        Zapytaj Linux_Shadow_SI_VM
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void onSendChat({
                            text: `AEGIS-2, oceń krytyczność i zalecenia dla raportu (${catStyle.label}): "${meta.title}"`,
                            operatorName: 'Operator',
                            targetAi: 'aegis2',
                          })
                        }
                        disabled={chatSending || !vpnActive}
                        className="px-2.5 py-1 rounded-lg border border-emerald-500/35 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/20 disabled:opacity-50 transition-colors cursor-pointer"
                      >
                        Audyt AEGIS-2
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          }

          const isAegis2 = msg.aiIdentity === 'aegis2';
          const isLinuxVm =
            msg.aiIdentity === 'linux_shadow_si_vm' ||
            msg.avatarKey === 'avatar_alicja_mitek' ||
            (msg.senderName ?? '').toLowerCase().includes('alicja mitek');
          const isSpontaneous = Boolean(msg.spontaneousMeta);
          const avatarSrc = isUser
            ? operatorAvatar
            : isLinuxVm
              ? nikolaAvatar
              : isAegis2 || msg.avatarKey === 'avatar_lucy_ship'
                ? MEDIA_ASSETS.avatar_lucy_ship
                : nikolaAvatar;
          const displaySenderName = isLinuxVm
            ? (msg.senderName ?? '').includes('Alicja Mitek')
              ? msg.senderName
              : `Alicja Mitek (${msg.senderName || 'Linux_Shadow_SI_VM'})`
            : msg.senderName;

          return (
            <article
              key={msg.id}
              data-testid={
                isSpontaneous
                  ? 'chat-spontaneous-message'
                  : isLinuxVm
                    ? 'chat-linux-vm-message'
                    : isAegis2
                      ? 'chat-aegis2-message'
                      : undefined
              }
              className={`flex gap-2 sm:gap-3 min-w-0 [contain:layout_style] ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
            >
              <div className="hidden sm:block shrink-0">
                <AvatarImg
                  src={avatarSrc}
                  alt={`Awatar ${displaySenderName}`}
                  initials={isUser ? 'OP' : isLinuxVm ? 'AM' : isAegis2 ? 'A2' : 'AI'}
                  sizeClass={`w-9 h-9 rounded-lg ${isLinuxVm ? 'ring-1 ring-fuchsia-400/50' : ''}`}
                />
              </div>

              <div className={`flex-1 min-w-0 max-w-4xl space-y-2 ${isUser ? 'items-end flex flex-col' : ''}`}>
                {/* Clean Unboxed Metadata Line */}
                <div
                  className={`flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-mono text-slate-500 ${
                    isUser ? 'justify-end' : 'justify-start'
                  }`}
                >
                  <span className="sm:hidden inline-flex shrink-0">
                    <AvatarImg
                      src={avatarSrc}
                      alt={`Awatar ${displaySenderName}`}
                      initials={isUser ? 'OP' : isLinuxVm ? 'AM' : isAegis2 ? 'A2' : 'AI'}
                      sizeClass={`w-5 h-5 rounded ${isLinuxVm ? 'ring-1 ring-fuchsia-400/50' : ''}`}
                    />
                  </span>
                  <span
                    data-testid={isLinuxVm ? 'alicja-chat-nick' : undefined}
                    className={`font-semibold ${
                      isLinuxVm
                        ? alicjaColorClass
                        : isSpontaneous
                          ? 'text-emerald-300'
                          : isAegis2
                            ? 'text-emerald-300'
                            : 'text-slate-200'
                    }`}
                  >
                    {displaySenderName}
                  </span>
                  {isSpontaneous && msg.spontaneousMeta ? (
                    <>
                      <span className="text-slate-600">·</span>
                      <span className="text-emerald-300 font-medium">Z własnej inicjatywy</span>
                      {msg.spontaneousMeta.mood && (
                        <>
                          <span className="text-slate-600">·</span>
                          <span className="text-slate-300">{msg.spontaneousMeta.mood}</span>
                        </>
                      )}
                      {msg.spontaneousMeta.topic && (
                        <>
                          <span className="text-slate-600">·</span>
                          <span className="text-cyan-300/90">{msg.spontaneousMeta.topic}</span>
                        </>
                      )}
                    </>
                  ) : isLinuxVm ? (
                    <>
                      <span className="text-slate-600">·</span>
                      <span className="text-cyan-400/80">
                        {msg.rhythmMeta?.sphericalMeta ? 'Rytm Sferyczny O(0)' : 'Rytm Sferyczny'}
                      </span>
                    </>
                  ) : null}
                  {isAegis2 && (
                    <>
                      <span className="text-slate-600">·</span>
                      <span className="text-emerald-400/80">Dowódca</span>
                    </>
                  )}
                  <span className="text-slate-600">·</span>
                  <span className="tabular-nums">{formatShortTime(msg.ts)}</span>
                  {msg.vllmMeta && (
                    <>
                      <span className="text-slate-600">·</span>
                      <span className="text-slate-400 truncate max-w-full sm:max-w-[290px]">
                        Omega 97 · {BUILT_IN_CHAT_MODEL}
                      </span>
                      <span className="text-slate-600">·</span>
                      <span className="tabular-nums">{msg.vllmMeta.latencyMs} ms</span>
                    </>
                  )}
                  {onToggleMessagePin && (
                    <button
                      type="button"
                      data-testid={`chat-pin-${msg.id}`}
                      onClick={() => void onToggleMessagePin(msg.id)}
                      aria-label={msg.pinned ? 'Odepnij wiadomość' : 'Przypnij wiadomość'}
                      title={msg.pinned ? 'Odepnij' : 'Przypnij'}
                      className={`ml-1 p-0.5 transition-colors cursor-pointer ${
                        msg.pinned ? 'text-cyan-300' : 'text-slate-500 hover:text-slate-200'
                      }`}
                    >
                      <Bookmark className="w-3.5 h-3.5" fill={msg.pinned ? 'currentColor' : 'none'} />
                    </button>
                  )}
                </div>

                {/* Message Content Bubble — crisp graphite surfaces, no thick left borders */}
                <div
                  className={`border px-3 py-2.5 sm:px-4 sm:py-3 text-sm leading-relaxed break-words [overflow-wrap:anywhere] max-w-full ${
                    isUser
                      ? 'rounded-2xl rounded-tr-sm border-cyan-500/30 bg-cyan-500/[0.11] text-slate-50 whitespace-pre-wrap'
                      : isSpontaneous
                        ? 'rounded-2xl rounded-tl-sm border-emerald-500/35 bg-[#0a1618] text-slate-100 w-full'
                        : isLinuxVm
                          ? 'rounded-2xl rounded-tl-sm border-slate-800/90 bg-[#0e1523] text-slate-100 w-full'
                          : isAegis2
                            ? 'rounded-2xl rounded-tl-sm border-emerald-500/25 bg-[#0a1513] text-slate-100 w-full'
                            : 'rounded-2xl rounded-tl-sm border-slate-800/80 bg-[#0d1320] text-slate-200 w-full'
                  }`}
                >
                  {isUser ? msg.content : <RichMarkdownRenderer content={msg.content} />}
                </div>

                {/* Step-0 Spherical Rhythm & Algebra 97 Hairline Collapsible Summary */}
                {msg.rhythmMeta && (
                  <details
                    data-testid="chat-dual-rhythm-telemetry"
                    className="w-full rounded-lg border border-slate-800/80 bg-[#080d16] px-3 py-1.5 text-[11px] font-mono group"
                  >
                    <summary className="list-none flex flex-wrap items-center justify-between gap-x-3 gap-y-1 cursor-pointer select-none text-slate-400 hover:text-slate-200 transition-colors">
                      <span className="inline-flex items-center gap-1.5 min-w-0">
                        <ChevronRight className="w-3 h-3 text-cyan-400 shrink-0 transition-transform group-open:rotate-90" />
                        <span className="text-cyan-300/90 font-medium whitespace-nowrap">
                          {msg.rhythmMeta.sphericalMeta ? 'Rytm Sferyczny O(0)' : 'Podwójny Rytm'}
                        </span>
                        <span className="text-slate-600">·</span>
                        <span className="truncate">
                          {msg.rhythmMeta.sphericalMeta
                            ? `${msg.rhythmMeta.sphericalMeta.pointALocked ? 'Punkt A (x=1, y=0)' : msg.rhythmMeta.phase} · 6/6 stron`
                            : msg.rhythmMeta.phase}
                        </span>
                      </span>
                      <span className="tabular-nums text-emerald-400/90 whitespace-nowrap">
                        Koherencja {msg.rhythmMeta.rhythmCoherencePct}%
                      </span>
                    </summary>
                    <div className="mt-2 pt-2 border-t border-slate-800/70 space-y-1.5">
                      {msg.rhythmMeta.sphericalMeta && (
                        <div className="text-cyan-200/90 break-words">
                          <strong>◉ Krok {msg.rhythmMeta.sphericalMeta.executionStep} ({msg.rhythmMeta.sphericalMeta.executionComplexity}):</strong>{' '}
                          Ω={msg.rhythmMeta.sphericalMeta.omegaSum} · A={msg.rhythmMeta.sphericalMeta.amplitudeA} · ζ={msg.rhythmMeta.sphericalMeta.dampingZeta.toFixed(2)} · Widok sfery {msg.rhythmMeta.sphericalMeta.sphericalVisibilityPct}% ({msg.rhythmMeta.sphericalMeta.facets.length}/6 stron)
                        </div>
                      )}
                      <div className="text-emerald-200/90 break-words">
                        <strong>✓ Dzięki rytmowi wiemy co robić:</strong> {msg.rhythmMeta.whatToDo}
                      </div>
                      <div className="text-amber-200/85 break-words">
                        <strong>✕ Skoro nie ma rytmu wiemy czego nie robić:</strong>{' '}
                        {msg.rhythmMeta.whatNotToDo}
                      </div>
                      {msg.rhythmMeta.sphericalMeta && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
                          {msg.rhythmMeta.sphericalMeta.facets.map((facet) => (
                            <div
                              key={facet.id}
                              className="rounded border border-slate-800/80 bg-[#0b1220] px-2 py-1 text-[10px] text-slate-300 break-words"
                            >
                              <div className="flex items-center justify-between gap-1 text-cyan-300 font-semibold">
                                <span>{facet.direction}</span>
                                <span className="tabular-nums text-emerald-300">
                                  x={facet.x} · y={facet.y} · A={facet.amplitudeA}
                                </span>
                              </div>
                              <div className="text-slate-400 mt-0.5">{facet.observation}</div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </details>
                )}

                {/* Message Attachments */}
                {msg.attachments.length > 0 && (
                  <div className="flex flex-wrap gap-2.5">
                    {msg.attachments.map((att) => {
                      const imgSrc = att.dataUrl || resolveMediaAssetUrl(att.assetKey);
                      if (att.kind === 'image' && imgSrc) {
                        return (
                          <button
                            key={att.id}
                            type="button"
                            onClick={() =>
                              setLightbox({
                                src: imgSrc,
                                title: att.name,
                                caption: `${att.mimeType} · ${formatBytes(att.sizeBytes)}`,
                              })
                            }
                            className="border border-slate-700 bg-[#07090e] overflow-hidden text-left w-48 max-w-full cursor-pointer hover:border-cyan-500"
                          >
                            <img
                              src={imgSrc}
                              alt={att.name}
                              referrerPolicy="no-referrer"
                              loading="lazy"
                              decoding="async"
                              className="w-full h-28 object-cover"
                            />
                            <div className="px-2 py-1 text-[10px] font-mono text-slate-300 truncate">
                              {att.name}
                            </div>
                          </button>
                        );
                      }
                      return (
                        <div
                          key={att.id}
                          className="border border-slate-700 bg-[#07090e] p-2.5 max-w-xs space-y-1 rounded-lg"
                        >
                          <div className="flex items-center gap-1.5 text-xs font-mono text-cyan-300">
                            {att.kind === 'image' ? (
                              <ImagePlus className="w-3.5 h-3.5 shrink-0 text-cyan-400" />
                            ) : (
                              <FileText className="w-3.5 h-3.5 shrink-0 text-cyan-400" />
                            )}
                            <span className="truncate">{att.name}</span>
                          </div>
                          <div className="text-[10px] font-mono text-slate-400">
                            {formatBytes(att.sizeBytes)}
                            {att.kind === 'image' ? ' · Załącznik zarchiwizowany' : ''}
                          </div>
                          {att.textPreview && (
                            <pre className="text-[10px] font-mono text-slate-300 bg-[#05070c] p-1.5 max-h-20 overflow-hidden whitespace-pre-wrap">
                              {att.textPreview.slice(0, 180)}
                            </pre>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Real Project Subagent Tool Execution Trace (Proof of Work) */}
                {msg.subagentMeta && msg.subagentMeta.toolCalls.length > 0 && (() => {
                  const traceKey = `trace-${msg.id}`;
                  const defaultTraceOpen =
                    isRecentTurn &&
                    (typeof window === 'undefined' || window.innerWidth >= 768);
                  const traceOpen = expandedWidgets[traceKey] ?? defaultTraceOpen;
                  const isAegisTrace =
                    msg.aiIdentity === 'aegis2' ||
                    msg.subagentMeta.subagentId === 'aegis2-aistudio-subagent';
                  const isLinuxVmTrace =
                    msg.aiIdentity === 'linux_shadow_si_vm' ||
                    msg.subagentMeta.subagentId === 'linux-vm-rhythm-subagent';
                  const traceActorLabel = isLinuxVmTrace
                    ? 'Subagent Linux_Shadow_SI_VM'
                    : isAegisTrace
                      ? 'Subagent AEGIS-2'
                      : 'Subagent Nikola';
                  return (
                    <div
                      data-testid="nikola-subagent-trace"
                      className="w-full rounded-xl border border-slate-800/90 bg-[#080d16] overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedWidgets((prev) => ({
                            ...prev,
                            [traceKey]: !(prev[traceKey] ?? true),
                          }))
                        }
                        className="w-full px-3 sm:px-3.5 py-2 bg-[#0d1422] border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-left hover:bg-[#111b2d] transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2 min-w-0 max-w-full">
                          {isAegisTrace ? (
                            <Shield className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          ) : (
                            <Cpu className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                          )}
                          <span
                            className={`text-xs font-mono font-semibold break-words [overflow-wrap:anywhere] ${
                              isAegisTrace ? 'text-emerald-200' : 'text-cyan-200'
                            }`}
                          >
                            {traceActorLabel} · wykonano{' '}
                            {msg.subagentMeta.toolCalls.length}{' '}
                            {msg.subagentMeta.toolCalls.length === 1 ? 'narzędzie' : 'narzędzia'} w projekcie AI Studio
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-mono text-slate-400 min-w-0 max-w-full tabular-nums [overflow-wrap:anywhere]">
                          <span>{msg.subagentMeta.model}</span>
                          <span>·</span>
                          <span>{msg.subagentMeta.latencyMs} ms</span>
                          {traceOpen ? (
                            <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          ) : (
                            <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          )}
                        </div>
                      </button>

                      {traceOpen && (
                        <div className="divide-y divide-slate-800/80">
                          {msg.subagentMeta.toolCalls.map((call, idx) => (
                            <div key={`${call.id}-${idx}`} className="px-3 sm:px-3.5 py-2 space-y-1 text-xs font-mono min-w-0">
                              <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5 min-w-0 max-w-full [overflow-wrap:anywhere]">
                                  <Wrench
                                    className={`w-3 h-3 shrink-0 ${
                                      isAegisTrace ? 'text-emerald-400' : 'text-cyan-400'
                                    }`}
                                  />
                                  <span
                                    className={`font-semibold [overflow-wrap:anywhere] ${
                                      isAegisTrace ? 'text-emerald-300' : 'text-cyan-300'
                                    }`}
                                  >
                                    {call.toolName}
                                  </span>
                                  <span className="text-slate-400 [overflow-wrap:anywhere]">({call.argsSummary})</span>
                                </div>
                                <div className="flex items-center gap-2 shrink-0 tabular-nums">
                                  <span
                                    className={
                                      call.status === 'ok'
                                        ? 'text-emerald-400 font-semibold'
                                        : 'text-rose-400 font-semibold'
                                    }
                                  >
                                    {call.status === 'ok' ? 'OK' : 'BŁĄD'}
                                  </span>
                                  <span className="text-slate-500">{call.durationMs} ms</span>
                                </div>
                              </div>
                              <div className="text-[11px] text-slate-300 bg-[#050810] border border-slate-800/80 px-2.5 py-1.5 break-words [overflow-wrap:anywhere]">
                                {call.outputPreview}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })()}

                {/* Rich Interactive Widgets */}
                {msg.widgets.length > 0 && (
                  <div className="w-full space-y-3">{msg.widgets.map(renderWidget)}</div>
                )}
              </div>
            </article>
          );
        })}

        {/* Optimistic user message bubble while processing */}
        {chatSending && pendingUserText && (
          <article className="flex gap-3 flex-row-reverse opacity-90">
            <AvatarImg src={operatorAvatar} alt="Awatar Operator" initials="OP" sizeClass="w-9 h-9 rounded-lg" />
            <div className="flex-1 min-w-0 max-w-4xl space-y-1.5 items-end flex flex-col">
              <div className="text-[11px] font-mono text-slate-500">
                <span className="text-slate-200 font-semibold">Operator</span> · teraz
              </div>
              <div className="rounded-2xl rounded-tr-sm border border-cyan-500/30 bg-cyan-500/[0.11] text-slate-50 px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap break-words">
                {pendingUserText}
              </div>
            </div>
          </article>
        )}

        {/* Active Processing Progress Pipeline */}
        {chatSending && (
          <div className="rounded-xl border border-cyan-500/30 bg-[#0d1524] px-4 py-3 flex items-center justify-between gap-3 text-xs font-mono text-cyan-300">
            <span>
              {targetAi === 'linux_shadow_si_vm'
                ? 'Linux_Shadow_SI_VM oblicza Rytm Sferyczny w Kroku Zerowym O(0)...'
                : 'AEGIS-2 & Linux_Shadow_SI_VM analizują wiadomość...'}
            </span>
            <span className="text-slate-400 truncate hidden sm:inline">
              {BUILT_IN_CHAT_MODEL}
            </span>
          </div>
        )}

        {/* Live Autonomous Composing Indicator */}
        {(spontaneousChat?.aiThinking || spontaneousTypingReason) && !chatSending && (
          <div
            role="status"
            data-testid="spontaneous-typing-indicator"
            className="rounded-xl border border-emerald-500/35 bg-[#0a1618] px-4 py-2.5 flex items-center gap-2.5 text-xs font-mono text-emerald-200 max-w-lg"
          >
            <Clock className="w-3.5 h-3.5 text-emerald-400 animate-spin shrink-0" />
            <span>
              {spontaneousTypingReason || 'Linux_Shadow_SI_VM zagląda do rozmowy z własnej inicjatywy...'}
            </span>
          </div>
        )}
      </div>

      {/* Streamlined Composer Footer */}
      <div className="border-t border-slate-800/80 bg-[#090e17] px-3 sm:px-4 py-2 sm:py-2.5 space-y-2 rounded-b-xl">
        {!vpnActive && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-rose-500/40 bg-rose-950/25 px-3.5 py-2 text-xs font-mono text-rose-200">
            <span className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
              Czat zablokowany przez Kill Switch — wymagane połączenie Double VPN.
            </span>
            <button
              type="button"
              onClick={onRestoreDoubleVpn}
              className="px-3 py-1 rounded-lg bg-emerald-400 text-slate-950 font-sans font-semibold hover:bg-emerald-300 cursor-pointer"
            >
              Przywróć tunel Double VPN
            </button>
          </div>
        )}

        {/* On-Demand Quick Prompts & Interactive Widgets Drawer */}
        {showQuickTray && (
          <div className="rounded-xl border border-slate-800/90 bg-[#06090f] p-2.5 space-y-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500 mr-1">
                Szybkie komendy:
              </span>
              {QUICK_PROMPTS.slice(0, 4).map((q) => (
                <button
                  key={q.label}
                  type="button"
                  onClick={() => {
                    setShowQuickTray(false);
                    handleSend(q.text, Boolean(q.root));
                  }}
                  disabled={chatSending || !vpnActive}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-mono border border-slate-800 bg-[#0d1422] text-slate-300 hover:border-cyan-500/50 hover:text-cyan-200 disabled:opacity-40 transition-colors cursor-pointer whitespace-nowrap"
                >
                  {q.label}
                </button>
              ))}
            </div>

            {onSummonChatWidget && (
              <div
                data-testid="chat-interactive-library-bar"
                className="flex flex-wrap items-center gap-1.5 pt-1.5 border-t border-slate-800/70"
              >
                <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500 mr-1">
                  Moduły UI:
                </span>
                {INTERACTIVE_LIBRARY_SUMMON_ITEMS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.kind}
                      type="button"
                      data-testid={`summon-widget-${item.kind}`}
                      disabled={infraActionBusy || chatSending}
                      onClick={() => {
                        setShowQuickTray(false);
                        void onSummonChatWidget(item.kind);
                      }}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-mono border border-cyan-500/30 bg-cyan-500/[0.07] text-cyan-200 hover:border-cyan-400/60 hover:bg-cyan-500/15 disabled:opacity-40 cursor-pointer whitespace-nowrap"
                    >
                      <Icon className="w-3 h-3 text-cyan-400" />
                      {item.label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Pending Attachments Preview Strip */}
        {pendingAttachments.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-800 bg-[#06090f] p-2">
            {pendingAttachments.map((att) => {
              const thumb = att.dataUrl || resolveMediaAssetUrl(att.assetKey);
              return (
                <div
                  key={att.id}
                  className="flex items-center gap-2 rounded-lg border border-slate-700/80 bg-[#0e1523] px-2 py-1 text-xs font-mono text-slate-200"
                >
                  {att.kind === 'image' && thumb ? (
                    <img
                      src={thumb}
                      alt={att.name}
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      decoding="async"
                      className="w-7 h-7 rounded object-cover"
                    />
                  ) : (
                    <FileText className="w-4 h-4 text-cyan-400" />
                  )}
                  <span className="max-w-[140px] truncate">{att.name}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setPendingAttachments((prev) => prev.filter((item) => item.id !== att.id))
                    }
                    aria-label={`Usuń załącznik ${att.name}`}
                    className="text-slate-400 hover:text-rose-400 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {attachmentError && (
          <div className="text-xs font-mono text-rose-400">{attachmentError}</div>
        )}

        {/* Compact Controls Row + Textarea */}
        <div className="space-y-2 min-w-0 max-w-full">
          <div className="flex flex-wrap items-center justify-between gap-2 min-w-0 max-w-full">
            <div className="flex flex-wrap items-center gap-1.5 min-w-0 max-w-full">
              {/* Target AI Segmented Switcher */}
              <div
                role="group"
                aria-label="Wybór aktywnego rozmówcy w czacie"
                data-testid="chat-target-ai-selector"
                className="flex flex-wrap max-w-full min-w-0 gap-0.5 rounded-lg border border-slate-800 bg-[#06090f] p-0.5 text-[11px] sm:text-xs font-mono"
              >
                {(
                  [
                    { id: 'linux_shadow_si_vm', label: 'Alicja Mitek (VM)' },
                    { id: 'dual', label: 'Wspólny' },
                    { id: 'aegis2', label: 'AEGIS-2' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    data-testid={`target-ai-${opt.id}`}
                    onClick={() => {
                      setTargetAi(opt.id);
                      if (opt.id !== 'linux_shadow_si_vm') {
                        setSubagentMode(false);
                      }
                    }}
                    className={`px-2 sm:px-2.5 py-1 rounded-md transition-colors cursor-pointer max-w-full [overflow-wrap:anywhere] ${
                      targetAi === opt.id
                        ? opt.id === 'aegis2'
                          ? 'bg-emerald-400 text-slate-950 font-semibold'
                          : opt.id === 'dual'
                            ? 'bg-violet-400 text-slate-950 font-semibold'
                            : 'bg-fuchsia-400 text-slate-950 font-semibold'
                        : 'text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                data-testid="chat-subagent-toggle"
                onClick={() => {
                  setSubagentMode((prev) => {
                    const next = !prev;
                    if (next) {
                      setRunAsRoot(false);
                      setTargetAi('linux_shadow_si_vm');
                    }
                    return next;
                  });
                }}
                aria-pressed={subagentMode}
                title="Wymuś przetwarzanie poleceń projektu AI Studio przez Subagenta Linux_Shadow_SI_VM (6 narzędzi)"
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-mono border transition-colors cursor-pointer whitespace-nowrap ${
                  subagentMode
                    ? 'border-cyan-400/70 bg-cyan-400/15 text-cyan-200 font-semibold'
                    : 'border-slate-800 bg-[#0d1422] text-slate-300 hover:border-slate-700 hover:text-slate-100'
                }`}
              >
                <Cpu className="w-3.5 h-3.5 text-cyan-400" />
                {subagentMode ? 'Subagent AI: AKTYWNY' : 'Subagent AI'}
              </button>

              <button
                type="button"
                onClick={() =>
                  setRunAsRoot((prev) => {
                    const next = !prev;
                    if (next) setSubagentMode(false);
                    return next;
                  })
                }
                aria-pressed={runAsRoot}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-mono border transition-colors cursor-pointer whitespace-nowrap ${
                  runAsRoot
                    ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300'
                    : 'border-slate-800 bg-[#0d1422] text-slate-300 hover:border-slate-700 hover:text-slate-100'
                }`}
              >
                <Terminal className="w-3.5 h-3.5" />
                {runAsRoot ? 'root: AKTYWNY' : 'Tryb root'}
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={!vpnActive}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-mono border border-slate-800 bg-[#0d1422] text-slate-300 hover:border-slate-700 hover:text-slate-100 disabled:opacity-40 cursor-pointer whitespace-nowrap"
              >
                <Paperclip className="w-3.5 h-3.5" />
                Załącz
              </button>

              <button
                type="button"
                onClick={handleAttachStationPhoto}
                disabled={!vpnActive}
                className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-mono border border-slate-800 bg-[#0d1422] text-slate-300 hover:border-slate-700 hover:text-slate-100 disabled:opacity-40 cursor-pointer whitespace-nowrap"
              >
                <Camera className="w-3.5 h-3.5" />
                Stacja UE5
              </button>

              <button
                type="button"
                data-testid="chat-quick-tray-toggle"
                onClick={() => setShowQuickTray((v) => !v)}
                aria-expanded={showQuickTray}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-mono border transition-colors cursor-pointer whitespace-nowrap ${
                  showQuickTray
                    ? 'border-cyan-500/50 bg-cyan-500/12 text-cyan-200'
                    : 'border-slate-800 bg-[#0d1422] text-slate-300 hover:border-slate-700 hover:text-slate-100'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5 text-cyan-400" />
                Akcje i UI
              </button>

              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/png,image/jpeg,image/webp,image/gif,.txt,.md,.json,.log,.csv,.sh,.py,.ts,.yaml,.yml"
                className="hidden"
                onChange={(e) => {
                  if (e.target.files?.length) {
                    void ingestFiles(e.target.files);
                    e.target.value = '';
                  }
                }}
              />
            </div>

            <span className="hidden xl:inline text-[11px] font-mono text-slate-500">
              Enter wysyła · Shift+Enter nowa linia · Ctrl+V obraz
            </span>
          </div>

          <NikolaChatComposer
            vpnActive={vpnActive}
            chatSending={chatSending}
            runAsRoot={runAsRoot}
            subagentMode={subagentMode}
            nikolaPurged={nikolaPurged}
            cwd={state.kernelRoot?.cwd ?? '~'}
            hasPendingAttachments={pendingAttachments.length > 0}
            onSubmitText={handleComposerSubmit}
            onPasteFiles={handleComposerPasteFiles}
          />
        </div>
      </div>

      {/* Image Lightbox Modal */}
      {lightbox && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lightbox.title}
          className="fixed inset-0 z-50 bg-black/90 lg:backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
          onClick={() => setLightbox(null)}
        >
          <div
            className="max-w-4xl w-full rounded-xl border border-slate-700/80 bg-[#0b1019] overflow-hidden lg:shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800">
              <div>
                <div className="text-sm font-semibold text-slate-100">{lightbox.title}</div>
                {lightbox.caption && (
                  <div className="text-xs font-mono text-slate-400">{lightbox.caption}</div>
                )}
              </div>
              <button
                type="button"
                onClick={() => setLightbox(null)}
                aria-label="Zamknij podgląd zdjęcia"
                className="p-1.5 rounded-lg border border-slate-700 text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <img
              src={lightbox.src}
              alt={lightbox.title}
              referrerPolicy="no-referrer"
              decoding="async"
              className="w-full max-h-[75vh] object-contain bg-black"
            />
          </div>
        </div>
      )}
    </div>
  );
};
