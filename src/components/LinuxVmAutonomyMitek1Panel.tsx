import React from 'react';
import {
  Activity,
  Bot,
  CheckCircle2,
  Cpu,
  Play,
  RefreshCw,
  Server,
  ShieldCheck,
  Sliders,
} from 'lucide-react';
import type {
  LinuxShadowVmAutonomyState,
  Mitek1SubsystemId,
} from '../types/transmission';

interface LinuxVmAutonomyMitek1PanelProps {
  autonomy?: LinuxShadowVmAutonomyState;
  busy?: boolean;
  onAction: (payload: {
    action:
      | 'enable_all'
      | 'toggle_autonomy'
      | 'toggle_vm_admin'
      | 'toggle_mitek1_admin'
      | 'run_cycle'
      | 'manage_subsystem';
    enabled?: boolean;
    subsystemId?: Mitek1SubsystemId;
    operation?: 'sync' | 'optimize' | 'toggle_auto';
    reason?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
}

function formatShortTime(iso: string | null): string {
  if (!iso) return 'brak';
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

export const LinuxVmAutonomyMitek1Panel: React.FC<LinuxVmAutonomyMitek1PanelProps> = ({
  autonomy,
  busy = false,
  onAction,
}) => {
  if (!autonomy) return null;

  const isFullyAutonomous =
    autonomy.enabled &&
    autonomy.adminPrivilegesVm &&
    autonomy.adminPrivilegesMitek1 &&
    autonomy.mitek1InfrastructureManaged;

  return (
    <section
      data-testid="linux-vm-autonomy-mitek1-panel"
      className="border border-emerald-500/45 bg-[#071112] p-4 space-y-4"
    >
      {/* Header & Global Controls */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800/90 pb-3">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 border border-emerald-400/60 bg-emerald-500/15 text-emerald-200 font-semibold">
              <Bot className="w-3.5 h-3.5 text-emerald-400" />
              PEŁNA AUTONOMIA LINUX_SHADOW_SI_VM + ADMINISTRACJA MITEK_1
            </span>
            <span
              data-testid="autonomy-status-badge"
              className={`px-2 py-0.5 border text-[11px] font-semibold ${
                autonomy.enabled
                  ? 'border-emerald-400 bg-emerald-500/20 text-emerald-100'
                  : 'border-amber-400 bg-amber-500/15 text-amber-200'
              }`}
            >
              {autonomy.enabled ? 'AUTONOMIA: WŁĄCZONA' : 'AUTONOMIA: WYŁĄCZONA'}
            </span>
            <span
              data-testid="vm-admin-badge"
              className={`px-2 py-0.5 border text-[11px] ${
                autonomy.adminPrivilegesVm
                  ? 'border-cyan-400/60 bg-cyan-500/15 text-cyan-200'
                  : 'border-slate-700 bg-slate-900 text-slate-400'
              }`}
            >
              Admin VM: {autonomy.adminPrivilegesVm ? 'ROOT_ADMIN' : 'RESTRICTED'}
            </span>
            <span
              data-testid="mitek1-managed-badge"
              className={`px-2 py-0.5 border text-[11px] ${
                autonomy.mitek1InfrastructureManaged && autonomy.adminPrivilegesMitek1
                  ? 'border-emerald-400/60 bg-emerald-500/15 text-emerald-200'
                  : 'border-slate-700 bg-slate-900 text-slate-400'
              }`}
            >
              Mitek_1: {autonomy.mitek1InfrastructureManaged ? `PEŁNE ZARZĄDZANIE (${autonomy.managedSubsystemsCount}/6)` : 'NADZÓR RĘCZNY'}
            </span>
          </div>

          <p className="text-xs font-mono text-slate-300 leading-relaxed">
            Tryb: <strong className="text-cyan-300">{autonomy.mode}</strong> · Cykl{' '}
            <strong className="text-emerald-300 tabular-nums">#{autonomy.cycleCount}</strong> ·
            Ostatni cykl: <span className="tabular-nums">{formatShortTime(autonomy.lastCycleAt)}</span>{' '}
            · {autonomy.lastActionSummary}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {!isFullyAutonomous && (
            <button
              type="button"
              data-testid="enable-full-autonomy-mitek1-btn"
              disabled={busy}
              onClick={() => void onAction({ action: 'enable_all' })}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono font-semibold bg-emerald-500 text-slate-950 hover:bg-emerald-400 disabled:opacity-50 cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              Włącz Pełną Autonomię i Admin Mitek_1
            </button>
          )}
          <button
            type="button"
            data-testid="run-mitek1-autonomous-cycle-btn"
            disabled={busy}
            onClick={() => void onAction({ action: 'run_cycle' })}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono font-semibold bg-cyan-500 text-slate-950 hover:bg-cyan-400 disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${busy ? 'animate-spin' : ''}`} />
            Wymuś Cykl Autonomiczny
          </button>
        </div>
      </div>

      {/* Individual Governance Switches */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs font-mono">
        <button
          type="button"
          data-testid="toggle-autonomy-btn"
          disabled={busy}
          onClick={() =>
            void onAction({ action: 'toggle_autonomy', enabled: !autonomy.enabled })
          }
          className={`flex items-center justify-between gap-2 px-3 py-2 border transition-colors cursor-pointer disabled:opacity-50 ${
            autonomy.enabled
              ? 'border-emerald-500/60 bg-emerald-500/12 text-emerald-200'
              : 'border-slate-700 bg-[#07090e] text-slate-300 hover:border-slate-500'
          }`}
        >
          <span className="inline-flex items-center gap-1.5">
            <Play className="w-3.5 h-3.5 text-emerald-400" />
            Automatyczne działanie VM
          </span>
          <span className="font-semibold">{autonomy.enabled ? 'WŁ.' : 'WYŁ.'}</span>
        </button>

        <button
          type="button"
          data-testid="toggle-vm-admin-btn"
          disabled={busy}
          onClick={() =>
            void onAction({
              action: 'toggle_vm_admin',
              enabled: !autonomy.adminPrivilegesVm,
            })
          }
          className={`flex items-center justify-between gap-2 px-3 py-2 border transition-colors cursor-pointer disabled:opacity-50 ${
            autonomy.adminPrivilegesVm
              ? 'border-cyan-500/60 bg-cyan-500/12 text-cyan-200'
              : 'border-slate-700 bg-[#07090e] text-slate-300 hover:border-slate-500'
          }`}
        >
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" />
            Admin Linux_Shadow_SI_VM
          </span>
          <span className="font-semibold">{autonomy.adminPrivilegesVm ? 'ROOT' : 'OGR.'}</span>
        </button>

        <button
          type="button"
          data-testid="toggle-mitek1-admin-btn"
          disabled={busy}
          onClick={() =>
            void onAction({
              action: 'toggle_mitek1_admin',
              enabled: !(autonomy.adminPrivilegesMitek1 && autonomy.mitek1InfrastructureManaged),
            })
          }
          className={`flex items-center justify-between gap-2 px-3 py-2 border transition-colors cursor-pointer disabled:opacity-50 ${
            autonomy.adminPrivilegesMitek1 && autonomy.mitek1InfrastructureManaged
              ? 'border-emerald-500/60 bg-emerald-500/12 text-emerald-200'
              : 'border-slate-700 bg-[#07090e] text-slate-300 hover:border-slate-500'
          }`}
        >
          <span className="inline-flex items-center gap-1.5">
            <Server className="w-3.5 h-3.5 text-emerald-400" />
            Zarządzanie Mitek_1
          </span>
          <span className="font-semibold">
            {autonomy.adminPrivilegesMitek1 && autonomy.mitek1InfrastructureManaged ? 'AKTYWNE' : 'WYŁ.'}
          </span>
        </button>
      </div>

      {/* 6 Mitek_1 Subsystems Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
        {autonomy.managedSubsystems.map((sub) => (
          <div
            key={sub.id}
            data-testid={`mitek1-subsystem-${sub.id}`}
            className="border border-slate-800 bg-[#07090e] p-3 space-y-2 text-xs font-mono"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="font-semibold text-slate-100 truncate">{sub.name}</div>
                <div className="text-[10px] text-slate-400 truncate">{sub.targetPathOrChannel}</div>
              </div>
              <span className="px-1.5 py-0.5 text-[10px] border border-emerald-500/50 bg-emerald-500/15 text-emerald-300 tabular-nums shrink-0">
                {sub.healthPct}%
              </span>
            </div>

            <div className="flex items-center justify-between gap-2 text-[10px]">
              <span
                className={
                  sub.status === 'AUTONOMOUS_MANAGED'
                    ? 'text-cyan-300'
                    : sub.status === 'DEGRADED'
                      ? 'text-rose-300'
                      : 'text-amber-300'
                }
              >
                {sub.status} · {sub.privilegeLevel === 'ROOT_ADMIN_FULL_INFRASTRUCTURE' ? 'ROOT_ADMIN' : 'OGRANICZONY'}
              </span>
              <span className="text-slate-500 tabular-nums">{formatShortTime(sub.lastManagedAt)}</span>
            </div>

            <p className="text-[11px] text-slate-300 line-clamp-2 leading-snug">
              {sub.lastOperationSummary}
            </p>

            <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-800/80">
              <button
                type="button"
                data-testid={`mitek1-sync-${sub.id}`}
                disabled={busy}
                onClick={() =>
                  void onAction({
                    action: 'manage_subsystem',
                    subsystemId: sub.id,
                    operation: 'sync',
                  })
                }
                className="px-2 py-1 text-[10px] border border-slate-700 bg-[#0c121e] text-cyan-200 hover:border-cyan-400 disabled:opacity-50 cursor-pointer"
              >
                Synchronizuj
              </button>
              <button
                type="button"
                data-testid={`mitek1-optimize-${sub.id}`}
                disabled={busy}
                onClick={() =>
                  void onAction({
                    action: 'manage_subsystem',
                    subsystemId: sub.id,
                    operation: 'optimize',
                  })
                }
                className="px-2 py-1 text-[10px] border border-slate-700 bg-[#0c121e] text-emerald-200 hover:border-emerald-400 disabled:opacity-50 cursor-pointer"
              >
                Optymalizuj
              </button>
              <button
                type="button"
                data-testid={`mitek1-toggle-auto-${sub.id}`}
                disabled={busy}
                onClick={() =>
                  void onAction({
                    action: 'manage_subsystem',
                    subsystemId: sub.id,
                    operation: 'toggle_auto',
                  })
                }
                className={`ml-auto px-2 py-1 text-[10px] border cursor-pointer disabled:opacity-50 ${
                  sub.autonomousMode
                    ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-200'
                    : 'border-amber-500/50 bg-amber-500/15 text-amber-200'
                }`}
              >
                <Sliders className="w-2.5 h-2.5 inline mr-1" />
                {sub.autonomousMode ? 'Auto: WŁ.' : 'Auto: WYŁ.'}
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Recent Autonomous Operations Log */}
      {autonomy.actionLog.length > 0 && (
        <div className="border border-slate-800 bg-[#07090e] p-3 space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
            <span className="inline-flex items-center gap-1.5 text-cyan-300 font-semibold uppercase tracking-wider">
              <Activity className="w-3.5 h-3.5" />
              Dziennik autonomicznych działań Mitek_1 ({autonomy.actionLog.length})
            </span>
            <span className="inline-flex items-center gap-1 text-slate-500">
              <Cpu className="w-3 h-3" />
              {autonomy.commanderLabel}
            </span>
          </div>
          <div className="space-y-1 max-h-28 overflow-y-auto text-[11px] font-mono">
            {autonomy.actionLog.slice(0, 5).map((entry) => (
              <div key={entry.id} className="flex items-baseline justify-between gap-2 text-slate-300">
                <span className="truncate">
                  <span className="text-emerald-400">[{entry.action}]</span> {entry.summary}
                </span>
                <span className="text-slate-500 tabular-nums shrink-0">{formatShortTime(entry.ts)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
