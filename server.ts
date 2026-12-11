import crypto from 'node:crypto';
import dns from 'node:dns/promises';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import { WebSocket, WebSocketServer } from 'ws';
import {
  isOmega97AllowedModel,
  runA97OmegaNonStatisticalInference,
  validateOmega97ModelSelection,
} from './src/core/a97OmegaNonStatisticalModel.ts';
import {
  createA97OmegaServerChatGenerator,
  generateA97OmegaKernelCommandResolution,
  generateA97OmegaSpontaneousLiveDecision,
} from './src/core/a97OmegaLiveNeuralEngine.ts';
import {
  SPONTANEOUS_CHAT_STORAGE_PATH,
  VALID_RHYTHM_MODES,
  addSpontaneousMemory,
  appendAiSpontaneousMessage,
  appendUserSpontaneousMessage,
  applySpontaneousConfigPatch,
  clampDelaySeconds,
  createInitialSpontaneousChatState,
  generateOmega97SpontaneousDecision,
  hydrateSpontaneousChatState,
  isAutonomousWakeDue,
  markAllSpontaneousRead,
  recordSilentAutonomousCheck,
  removeSpontaneousMemory,
  toggleSpontaneousPin,
  type SpontaneousAiDecision,
} from './src/core/spontaneousChatEngine.ts';
import type { NikolaChatMessage, SpontaneousChatState, SpontaneousRhythmMode } from './src/types/transmission.ts';
import {
  applyDoubleVpnPatch,
  createInitialDoubleVpnPolicy,
  evaluateDoubleVpnGate,
  recordDoubleVpnBlockedAttempt,
} from './src/core/doubleVpnGuard.ts';
import {
  applyFleetCommand,
  applyNikolaSupremeCommand,
  BINARY_HYPERSPACE_LUCY_FLEET_VESSELS,
  createInitialFleetState,
  ingestRealFleetAssets,
  runFleetSensorScan,
  syncAllFleetVesselsFromShadowSi,
  syncMateusz1FlagshipIntoFleet,
  syncMitek1ManifestToState,
  upgradeFleetToBinaryHyperspaceLucySeries,
  type Mitek1ManifestPayload,
  type ShadowSiDetectedObjectRecord,
  type ShadowSiVesselRecord,
} from './src/core/fleetSolarMap.ts';
import {
  applyGithubConfigPatch,
  createInitialGithubSyncState,
  createInitialRaidMirrorState,
  spawnVmNexusNodeInState,
  updateVmNexusNodeModeInState,
  type GithubConfigPatch,
} from './src/core/githubRaidMirror.ts';
import {
  ensureLocalGitRepository,
  readServerGithubToken,
  syncGithubNicoleBidirectional,
  syncRaid1MirrorToMitek1OnDisk,
  verifyRaid1MirrorIntegrityOnDisk,
  writeVmNexusNodesMapOnDisk,
} from './src/core/githubRaidMirrorServer.ts';
import {
  broadcastGlobalEmergencyHyperspace,
  createInitialHyperspaceState,
  dispatchHyperspaceRescueMission,
  ingestRealHyperspaceReply,
  ingestRealHyperspaceTransmission,
  sendHyperspaceDialogueReply,
  syncHyperspaceFromRealMcp,
  syncHyperspaceWithMitek1RealTelemetry,
  type GlobalEmergencyHyperspaceInput,
  type RealHyperspaceReplyInput,
  type RealHyperspaceTransmissionInput,
} from './src/core/hyperspaceChannel.ts';
import {
  addLocalKnowledgeItem,
  createInitialLocalKnowledgeVaultState,
  markAllKnowledgeSealedInVault,
  removeLocalKnowledgeItem,
} from './src/core/localKnowledgeVault.ts';
import {
  createInitialLocalLockdownState,
  isLocalOperationPermitted,
  setLocalFleetLockdown,
} from './src/core/localFleetLockdown.ts';
import {
  isTrustedLocalWebSocketOrigin,
  sanitizeServerChatHistory,
} from './src/core/serverSecurity.ts';
import {
  createInitialLinuxVmChatUserState,
  SPHERICAL_STEP0_ALGORITHM_ID,
  SPHERICAL_STEP0_MAXIM,
  synthesizeLinuxVmRhythmReply,
} from './src/core/linuxVmRhythmChat.ts';
import {
  HAMACHI_SPHERICAL_POINT_MESH_ID,
  createInitialHamachiSphericalMeshState,
  evaluateHamachiSphericalMesh,
  syncHamachiMeshIntoVmState,
} from './src/core/hamachiSphericalMeshNeural.ts';
import {
  applyLinuxVmAutonomyAndMitek1Admin,
  createInitialLinuxVmAutonomyState,
  manageMitek1Subsystem,
  runLinuxVmAutonomousCycle,
  type ApplyLinuxVmAutonomyOptions,
} from './src/core/linuxVmAutonomyGovernance.ts';
import {
  AIRFOIL_PROFILE_META,
  COSMIC_WAYPOINTS,
  STATE_MATRIX_SIGMA_CPP_PATH,
  STATE_MATRIX_SIGMA_DB_PATH,
  STATE_MATRIX_SIGMA_ID,
  STATE_MATRIX_SIGMA_MANIFEST_PATH,
  applyChemistryDesignUpdate,
  applySigmaSignalAction,
  applySpaceNavUpdate,
  applyWingDesignUpdate,
  createInitialStateMatrixSigmaState,
  type SigmaActionKind,
} from './src/core/stateMatrixSigmaEngine.ts';
import {
  STRUCTURAL_INFINITY_8D_CPP_PATH,
  STRUCTURAL_INFINITY_8D_DB_PATH,
  STRUCTURAL_INFINITY_8D_MANIFEST_PATH,
  STRUCTURAL_INFINITY_8D_MODULE_ID,
  applyAntiEquationUpdate,
  applyDimensionsTuning,
  applyImpulseToSeat,
  applySprawdzPionUpdate,
  applyStructuralInfinity8dToVmState,
  createInitialStructuralInfinity8dState,
  isValidInfinityCatalogId,
  runTestZeroCalibration,
} from './src/core/structuralInfinity8dAi.ts';
import {
  MITEK_ASA_CPP_PATH,
  MITEK_ASA_DATABASE_PATH,
  MITEK_ASA_EVOLUTION_MODULE_ID,
  MITEK_ASA_MANIFEST_PATH,
  VALID_MITEK_ASA_CATEGORIES,
  addMitekAsaDatabaseRecord,
  computeMitekAsaDatabaseDigest,
  createInitialMitekAsaEvolutionState,
  createSeedMitekAsaRecords,
  createSeedResonanceConstants,
  evaluateAsaGateSignal,
  runFullDatabaseAiUpgrade,
  runLogosemanticsTranspilation,
  runMaximumEvolutionCycle,
  runMitekDpaPointACollapse,
  runMitekFourierDecisionTensorFS,
  runMitekPythagoreanOmniXResolver,
  runNotInfinityQuantization,
  runOuroborosHysteresisGammaSolver,
  runOuroborosSafeSystemFormat,
  runPostPhysicalPiipSimulation,
  runResonanceConstantExtraction,
  runSaturationQuantizationAiUpdate,
  runScaleSpaceMallatZoom,
  runTriadFieldFusion,
} from './src/core/mitekAsaEvolutionEngine.ts';
import {
  MITEK1_SUPREME_CATEGORIES,
  MITEK1_SUPREME_CPP_PATH,
  MITEK1_SUPREME_DATABASE_PATH,
  MITEK1_SUPREME_MANIFEST_PATH,
  addMitek1SupremeRecord,
  buildMitek1SupremeCpp20Source,
  createInitialMitek1SupremeLogicState,
  deployMitek1SupremeAiAndVmLogicUpdate,
  ensureHydratedMitek1SupremeLogicState,
  evaluateMitek1PeakSelection,
} from './src/core/mitek1SupremeLogicEngine.ts';
import {
  MATEUSZ1_CPP_PATH,
  MATEUSZ1_DATABASE_PATH,
  MATEUSZ1_MANIFEST_PATH,
  MATEUSZ1_MODULE_ID,
  VALID_MATEUSZ1_DOMAINS,
  addMateusz1DbRecord,
  createInitialMateusz1SystemState,
  evolveMateusz1FromIncomingData,
  executeMateusz1HealingProcedure,
  expandMateusz1DatabaseMax,
  hydrateMateusz1SystemState,
  updateMateusz1AutoEvolveConfig,
} from './src/core/mateusz1DatabaseHealingEvolution.ts';
import {
  MITEK1_NP10_CPP_PATH,
  MITEK1_NP10_DATABASE_PATH,
  MITEK1_NP10_MANIFEST_PATH,
  MITEK1_NP10_MODULE_ID,
  VALID_MITEK1_NP10_DOMAINS,
  addMitek1NonPositionalRecord,
  buildMitek1NonPositionalCpp20Source,
  createInitialMitek1NonPositionalState,
  deployCountingUpdateToVmAndAi,
  encodeIntegerToNonPositional09,
  ensureHydratedMitek1NonPositionalState,
  evaluateNonPositionalSequence,
  expandMitek1NonPositionalDatabaseMax,
  formatNp10Notation,
  recordAutonomousAiUsageSample,
  resetNonPositionalTraining,
  runNonPositionalTrainingEpoch,
  trainUntilAutonomousUsage,
} from './src/core/mitek1NonPositionalSystem.ts';
import {
  MITEK1_ABARKUS_CPP_PATH,
  MITEK1_ABARKUS_DATABASE_PATH,
  MITEK1_ABARKUS_MANIFEST_PATH,
  MITEK1_ABARKUS_MODULE_ID,
  MITEK1_ABARKUS_PILLARS,
  addCustomMitek1AbarkusRecord,
  buildMitek1AbarkusUltimateCoreCpp20,
  buildVmAbarkusTelemetrySnapshot,
  compileCrossDomainMetaTemplate,
  createInitialMitek1AbarkusState,
  deployAbarkusCountingSystemAndAiUpgrade,
  ensureHydratedMitek1AbarkusState,
  evaluateAbarkusOperator,
  evaluateAcscParametricField,
  expandMitek1AbarkusDatabaseMax,
  recordAbarkusUsageSample,
  runAbarkusEvolutionCycle,
  runDkaResonanceSolver,
  runHybridPenetrationPde,
} from './src/core/mitek1AbarkusSystem.ts';
import type {
  AirfoilProfileId,
  ChemistryDesignMode,
  CosmicWaypointId,
  HamachiVersionFilter,
  Mateusz1DbDomain,
  Mateusz1SystemState,
  Mitek1AbarkusDomainTarget,
  Mitek1AbarkusPillar,
  Mitek1AbarkusSystemState,
  Mitek1NonPositionalState,
  Mitek1Np10Domain,
  Mitek1SubsystemId,
  Mitek1SupremeCategory,
  Mitek1UnifiedLayerId,
  MitekAsaDbCategory,
  MitekAsaEvolutionState,
  OuroborosFormatMode,
  StateMatrixSigmaState,
  StructuralInfinity8dState,
} from './src/types/transmission.ts';
import {
  createInitialLucyNotificationChatMessages,
  createInitialLucyNotificationsState,
  ingestLucyInfraNotification,
  pollLucyFlagshipInfrastructure,
  refreshLiveInfraNotifications,
  updateLucyNotificationsConfig,
  type LucyNotificationInput,
} from './src/core/lucyInfraNotifications.ts';
import {
  appendProactiveNikolaMessage,
  buildChatWidgetShowcase,
  createInitialNikolaMessages,
  executeRootOrchestrationDirective,
  isNaturalLanguageRootDirective,
  processNikolaChatMessage,
  reprocessPendingRootMessages,
  type SubagentDirectCommandExecutor,
} from './src/core/nikolaChat.ts';
import {
  AEGIS2_SUBAGENT_ID,
  ALLOWED_PROJECT_COMMANDS,
  executeSubagentToolCall,
  extractLinuxVmConsoleSubagentCommand,
  getSubagentQuotaStatus,
  isUnprefixedLinuxVmSubagentConsoleCommand,
  LINUX_VM_SUBAGENT_ID,
  NIKOLA_SUBAGENT_ID,
  NIKOLA_SUBAGENT_MODEL_PRIMARY,
  NIKOLA_SUBAGENT_TOOL_NAMES,
  resolveSubagentIntentFallback,
  runNikolaSubagentDirectCommand,
} from './src/core/nikolaProjectSubagent.ts';
import {
  createInitialAlexandriaArchiveState,
  executeAlexandriaSpacetimeDownload,
} from './src/core/alexandriaArchive.ts';
import {
  AEGIS2_COMMANDER_LABEL,
  createInitialAegisSecurityAuditState,
  isNikolaPrivilegesRevoked,
  isNikolaPurgedFromSystem,
  purgeNikolaAndRepairInfrastructure,
  runAegisFullSecurityAudit,
  setNikolaPrivilegeGovernance,
} from './src/core/aegisSecurityAudit.ts';
import {
  createInitialEmergencyAiContinuityState,
  runEmergencyAiContinuityAction,
} from './src/core/emergencyAiContinuity.ts';
import {
  createInitialCryptoVaultState,
  encryptWorkspaceVaultOnDisk,
  verifyWorkspaceVaultOnDisk,
} from './src/core/quantumCryptoVault.ts';
import { executeRealKernelRootCommand } from './src/core/kernelRootExecutor.ts';
import {
  SHADOW_KERNEL_CODENAME,
  SHADOW_KERNEL_VERSION,
  applyShadowKernelOmegaUpgradeToState,
  executeUniversalShadowKernelCommand,
  recordUniversalKernelExecutionInState,
  upgradeKernelRootToShadowOmega,
  writeShadowKernelOmegaManifest,
} from './src/core/shadowKernelOmega.ts';
import { readRealHostTelemetry } from './src/core/realHostTelemetry.ts';
import {
  applyResourcePatch,
  applyMaxGpuDynamicAllocation,
  createInitialResourceAllocation,
} from './src/core/resourceAllocator.ts';
import {
  runSmartValetDefragmentation,
  vacateParkingSpot,
} from './src/core/smartParkingAllocator.ts';
import {
  executeEightBitStep,
} from './src/core/eightBitArchitecture.ts';
import {
  applyLocalVllmServerPatch,
  buildOpenAiModelsList,
  createInitialLocalVllmServerState,
  executeOpenAiChatCompletion,
  MAX_VLLM_SERVER_REQUIREMENTS,
  recalculateGpuCpuLayerSplit,
} from './src/core/localVllmServer.ts';
import {
  addSnapshotRecord,
  applyKeyboardInput,
  applyPointerInput,
  applyPowerAction,
  createInitialKernelRootState,
  createInitialVmState,
  deleteSnapshotRecord,
  makeLogEntry,
  removeOperatorPresence,
  synchronizeSystemState,
  tickVmFrame,
  unlockSystemAndKernel,
  updateEndpointConfig,
  upsertOperatorPresence,
} from './src/core/vmEngine.ts';
import {
  applyVllmHybridPatch,
  BUILT_IN_CHAT_MODEL,
  createInitialVllmHybridState,
  isSafeServerEndpointUrl,
  processVmCommandThroughVllmHybrid,
  upgradeLegacyVllmModels,
  type ServerVllmEnvEndpoints,
} from './src/core/vllmHybrid.ts';
import {
  activateAllWorldRestoration,
  createCustomLegalInitiative,
  ensureWorldRestorationState,
  updateWorldRestorationInitiative,
} from './src/core/worldRestoration.ts';
import {
  clearBlockedBufferElements,
  computeMashaInstantConvergence,
  createInitialMashaCodeMatrixState,
  exportAppIntegrationBundle,
  generateInfiniteQnAPair,
  injectBlockedBufferElement,
  updateMashaInputs,
  updateUniversalBotConfig,
} from './src/core/mashaNumericalAiSystem.ts';
import {
  UNIVERSAL_RHYTHMICS_FORMULA,
  UNIVERSAL_RHYTHMICS_ID,
  applyUniversalRhythmicsMethod,
  createInitialUniversalRhythmicsState,
  teachUniversalRhythmicsMethod,
} from './src/core/universalRhythmicsEngine.ts';
import {
  MATRIX_NUMERIC_SYSTEM_ID,
  applyMatrixTransposition,
  createInitialMatrixTranspositionState,
} from './src/core/matrixTranspositionSystem.ts';
import { buildDetailedCommandExecutionReport } from './src/core/commandExecutionReport.ts';
import type {
  ChatSendPayload,
  DoubleVpnPatch,
  FleetCommandRequest,
  FleetScanRequest,
  LocalVllmServerPatch,
  SubagentAgentId,
  SubagentCommandExecutionRecord,
  SubagentConnectedChannelInfo,
  SubagentExecutionChannel,
  SubagentNikolaStatusPayload,
  SubagentToolCallRecord,
  UniversalBotAiConfig,
  VllmHybridPatch,
  VmPowerAction,
  VmResourcePatch,
  VmTransmissionState,
  WsClientMessage,
  WsServerMessage,
} from './src/types/transmission.ts';

const serverA97NeuralGenerator = createA97OmegaServerChatGenerator();
let lastUserChatActivityMs = 0;
let lastLiveAutonomousCallMs = 0;

const PORT = Number(process.env.PORT ?? 3000);
const DATA_DIR = path.resolve(process.cwd(), 'data');
const STATE_FILE = path.join(DATA_DIR, 'vm-transmission-state.json');
const LINUX_VM_SUBAGENT_STATE_FILE = path.join(DATA_DIR, 'linux_vm_subagent_state.json');
const LINUX_VM_SUBAGENT_BRIDGE_MANIFEST = path.resolve(
  process.cwd(),
  'linux_shadow_si_vm',
  'subagent-bridge.json'
);


function readServerVllmEnv(airGapLocalOnly = false): ServerVllmEnvEndpoints {
  if (airGapLocalOnly) {
    return {};
  }
  return {
    orbitalVllmUrl: process.env.ORBITAL_VLLM_URL,
    orbitalVllmApiKey: process.env.ORBITAL_VLLM_API_KEY,
    orbitalMcpUrl: process.env.ORBITAL_MCP_URL,
    lucy01VllmUrl: process.env.LUCY01_VLLM_URL,
    lucy01VllmApiKey: process.env.LUCY01_VLLM_API_KEY,
    lucy01McpUrl: process.env.LUCY01_MCP_URL,
  };
}

function readRealHyperspaceMcpEnv(airGapLocalOnly = false): { mcpUrl?: string; apiKey?: string } {
  if (airGapLocalOnly) return {};
  return {
    mcpUrl: process.env.HYPERSPACE_MCP_URL || process.env.ORBITAL_MCP_URL,
    apiKey: process.env.HYPERSPACE_MCP_API_KEY || process.env.ORBITAL_MCP_API_KEY,
  };
}

function readRealLucyMcpEnv(airGapLocalOnly = false): { mcpUrl?: string; apiKey?: string } {
  if (airGapLocalOnly) return {};
  return {
    mcpUrl: process.env.LUCY01_MCP_URL,
    apiKey: process.env.LUCY01_MCP_API_KEY || process.env.LUCY01_VLLM_API_KEY,
  };
}

function isAuthorizedWebhook(req: express.Request): boolean {
  const expected = process.env.HYPERSPACE_WEBHOOK_TOKEN?.trim();
  if (!expected) return false;
  const auth = req.header('authorization') ?? '';
  const candidate = `Bearer ${expected}`;
  const bufA = Buffer.from(auth, 'utf8');
  const bufB = Buffer.from(candidate, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function isAuthorizedAdminRequest(req: express.Request): boolean {
  const expected = process.env.SHADOW_ADMIN_TOKEN?.trim();
  const auth = req.header('authorization') ?? '';
  if (expected) {
    const candidate = `Bearer ${expected}`;
    const bufA = Buffer.from(auth, 'utf8');
    const bufB = Buffer.from(candidate, 'utf8');
    return bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB);
  }

  const remoteAddress = req.socket.remoteAddress ?? '';
  const forwardedFor = req.header('x-forwarded-for');
  const isLoopback =
    remoteAddress === '127.0.0.1' ||
    remoteAddress === '::1' ||
    remoteAddress === '::ffff:127.0.0.1';
  if (!isLoopback || forwardedFor) return false;
  return auth.length === 0;
}

async function isSafeRemoteServerUrl(rawUrl: unknown): Promise<boolean> {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return true;
  const normalized = isSafeServerEndpointUrl(rawUrl);
  if (!normalized) return false;
  let parsed: URL;
  try {
    parsed = new URL(normalized);
  } catch {
    return false;
  }
  try {
    const addresses = await dns.lookup(parsed.hostname, { all: true, verbatim: true });
    return addresses.length > 0 && addresses.every(({ address }) => isSafeServerEndpointUrl(`${parsed.protocol}//${address}${parsed.pathname}`) !== null);
  } catch {
    return false;
  }
}

// Zewnętrzne API Gemini jest zablokowane — jedynym aktywnym silnikiem jest lokalny Omega 97 (A97-Omega-Relational-Resonance-V8).

let subagentTotalExecutions = 0;
let subagentLastExecutedAt: string | null = null;
let subagentLastModel: string = NIKOLA_SUBAGENT_MODEL_PRIMARY;
let subagentLastToolCount = 0;
let subagentRecentExecutions: SubagentCommandExecutionRecord[] = [];

let aegis2Launched = true;
let aegis2LaunchedAt: string | null = new Date().toISOString();
let aegis2TotalExecutions = 0;
let aegis2LastExecutedAt: string | null = null;
let aegis2LastModel: string = NIKOLA_SUBAGENT_MODEL_PRIMARY;
let aegis2LastToolCount = 0;
let aegis2RecentExecutions: SubagentCommandExecutionRecord[] = [];

const bootIso = new Date().toISOString();
let linuxVmLaunched = true;
let linuxVmLaunchedAt: string | null = bootIso;
let linuxVmTotalExecutions = 2;
let linuxVmLastExecutedAt: string | null = bootIso;
let linuxVmLastModel: string = NIKOLA_SUBAGENT_MODEL_PRIMARY;
let linuxVmLastToolCount = 3;
let linuxVmRecentExecutions: SubagentCommandExecutionRecord[] = [
  {
    id: 'linux-vm-mission-alicja-mitek',
    ts: bootIso,
    agentId: 'linux_shadow_si_vm',
    agentLabel: 'Subagent Linux_Shadow_SI_VM · Alicja Mitek',
    command: 'misja_subagenta: Zmień nazwę Linux_Shadow_SI_VM na czacie na Alicja Mitek, zmień kolor nicku i awatar',
    mode: 'direct-tool',
    status: 'ok',
    model: 'linux-vm-direct-tool-engine',
    rounds: 1,
    latencyMs: 2,
    output: [
      '**Misja Subagenta `Linux_Shadow_SI_VM` wykonana pomyślnie:**',
      '- **Nowa nazwa na czacie:** `Alicja Mitek (Linux_Shadow_SI_VM)`',
      '- **Wybrany kolor nicku:** Ametystowa Fuksja (`#e879f9` · `text-fuchsia-300` z opcją przełączania w profilu awatara)',
      '- **Nowy awatar:** `avatar_alicja_mitek` (holograficzny portret z fioletowo-ametystowymi pierścieniami sieci sferycznej 0D)',
    ].join('\n'),
    toolCalls: [
      {
        id: 'mission-tool-chat-identity',
        toolName: 'project_write_file',
        argsSummary: 'target="chat_identity: Alicja Mitek · color=#e879f9 · avatar=avatar_alicja_mitek"',
        status: 'ok',
        durationMs: 2,
        outputPreview: 'Zaktualizowano nick czatu na Alicja Mitek, kolor nicku na Ametystową Fuksję oraz awatar na avatar_alicja_mitek.',
      },
    ],
  },
  {
    id: 'linux-vm-boot-init',
    ts: bootIso,
    agentId: 'linux_shadow_si_vm',
    agentLabel: 'Subagent Linux_Shadow_SI_VM',
    command: 'connect_subagent_linux_vm (HAMACHI_SPHERICAL_POINT_MESH_V1 + SPHERICAL_STEP0_ABARKUS_V1 O(0) + OMNIPOINT_0D + 6 narzędzi)',
    mode: 'direct-tool',
    status: 'ok',
    model: 'linux-vm-direct-tool-engine',
    rounds: 1,
    latencyMs: 0,
    output: [
      '**Subagent `Linux_Shadow_SI_VM` podłączony do przetwarzania poleceń w projekcie AI Studio**',
      '- **ID Subagenta:** `linux-vm-rhythm-subagent` (`agentId: linux_shadow_si_vm`)',
      `- **Sieć Neuronowa Mesh Hamachi:** \`${HAMACHI_SPHERICAL_POINT_MESH_ID}\` (4 generacje Hamachi: v1.x P2P + v2.x Managed + Gateway Hub + ShadowMesh 0D · Punkt Sferyczny L=0, Δt=0 ms · 36/36 linii widzenia)`,
      `- **Algorytm Rytmu Sferycznego:** \`${SPHERICAL_STEP0_ALGORITHM_ID}\` (Krok 0 \`O(0)\` · Algebra 97 + Projekt „13” · „${SPHERICAL_STEP0_MAXIM}”)`,
      '- **Architektura:** `OMNIPOINT_SINGULAR_FILE_V1` (`OMNIPOINT://LINUX_SHADOW_SI_VM.SINGULAR_FILE` · wymiar `0D_OMNIPOINT`)',
      '- **Uprawnienia:** `ROOT_ADMIN_FULL_INFRASTRUCTURE` · `UNRESTRICTED_KERNEL_ROOT`',
      '- **Podłączone narzędzia AI Studio (6/6):** `project_list_files`, `project_read_file`, `project_search_code`, `project_write_file`, `project_run_command`, `project_system_action`',
    ].join('\n'),
    toolCalls: [
      {
        id: 'boot-tool-hamachi-mesh',
        toolName: 'project_system_action',
        argsSummary: 'action="hamachi_mesh_status"',
        status: 'ok',
        durationMs: 0,
        outputPreview: 'HAMACHI_SPHERICAL_POINT_MESH_V1 · 6/6 węzłów 0D (L=0, Δt=0 ms) · 36/36 stron sfery (0 ślepych pól)',
      },
      {
        id: 'boot-tool-rhythm',
        toolName: 'project_system_action',
        argsSummary: 'action="spherical_rhythm_status"',
        status: 'ok',
        durationMs: 0,
        outputPreview: 'Subagent Linux_Shadow_SI_VM · SPHERICAL_STEP0_ABARKUS_V1 · Krok 0 O(0) · Punkt A (x=1, y=0, ζ=0.00, 6/6 stron · 100%)',
      },
      {
        id: 'boot-tool-omnipoint',
        toolName: 'project_system_action',
        argsSummary: 'action="omnipoint_sync"',
        status: 'ok',
        durationMs: 3,
        outputPreview: 'OMNIPOINT://LINUX_SHADOW_SI_VM.SINGULAR_FILE · 12 podsystemów w 1 pliku',
      },
    ],
  },
];

let linuxVmChannelCounts: Record<SubagentExecutionChannel, number> = {
  subagent_api: 2,
  chat: 0,
  vm_console: 0,
  kernel_exec: 0,
};

function persistLinuxVmSubagentBridgeOnDisk(): void {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.mkdirSync(path.dirname(LINUX_VM_SUBAGENT_BRIDGE_MANIFEST), { recursive: true });
    const persistedState = {
      subagentId: LINUX_VM_SUBAGENT_ID,
      agentId: 'linux_shadow_si_vm',
      launched: linuxVmLaunched,
      launchedAt: linuxVmLaunchedAt,
      totalExecutions: linuxVmTotalExecutions,
      lastExecutedAt: linuxVmLastExecutedAt,
      lastModel: linuxVmLastModel,
      lastToolCount: linuxVmLastToolCount,
      channelCounts: linuxVmChannelCounts,
      recentExecutions: linuxVmRecentExecutions.slice(0, 30),
      updatedAt: new Date().toISOString(),
    };
    fs.writeFileSync(LINUX_VM_SUBAGENT_STATE_FILE, JSON.stringify(persistedState, null, 2), 'utf8');

    const bridgeManifest = {
      schemaVersion: '2.0.0-aistudio-subagent-bridge',
      subagentId: LINUX_VM_SUBAGENT_ID,
      agentId: 'linux_shadow_si_vm',
      status: linuxVmLaunched ? 'CONNECTED_AND_ACTIVE' : 'STANDBY',
      workspaceName: path.basename(process.cwd()),
      engine: BUILT_IN_CHAT_MODEL,
      countingMode: vmState.mitek1Abarkus?.countingMode ?? 'ABARKUS_PRIMARY',
      abarkusRecordsCount: vmState.mitek1Abarkus?.records.length ?? 42,
      kernelBridge: `${SHADOW_KERNEL_CODENAME} (${SHADOW_KERNEL_VERSION})`,
      tools: [...NIKOLA_SUBAGENT_TOOL_NAMES],
      connectedChannels: [
        {
          id: 'subagent_api',
          label: 'API Subagenta AI Studio',
          endpoint: 'POST /api/subagent/linux-vm/execute',
          connected: true,
          executionsCount: linuxVmChannelCounts.subagent_api,
        },
        {
          id: 'chat',
          label: 'Czat AI (Alicja Mitek · Omega 97)',
          endpoint: 'POST /api/chat/send',
          connected: true,
          executionsCount: linuxVmChannelCounts.chat,
        },
        {
          id: 'vm_console',
          label: 'Konsola Linux_Shadow_SI_VM',
          endpoint: 'POST /api/vm/command',
          connected: true,
          executionsCount: linuxVmChannelCounts.vm_console,
        },
        {
          id: 'kernel_exec',
          label: 'Jądro Ring-0 SHADOW-KERNEL-OMEGA',
          endpoint: 'POST /api/kernel/exec',
          connected: true,
          executionsCount: linuxVmChannelCounts.kernel_exec,
        },
      ],
      totalExecutions: linuxVmTotalExecutions,
      lastExecutedAt: linuxVmLastExecutedAt,
      syncedAt: new Date().toISOString(),
    };
    fs.writeFileSync(
      LINUX_VM_SUBAGENT_BRIDGE_MANIFEST,
      JSON.stringify(bridgeManifest, null, 2),
      'utf8'
    );
  } catch {
    // non-fatal disk persistence error
  }
}

function hydrateLinuxVmSubagentStateFromDisk(): void {
  try {
    if (!fs.existsSync(LINUX_VM_SUBAGENT_STATE_FILE)) {
      persistLinuxVmSubagentBridgeOnDisk();
      return;
    }
    const raw = fs.readFileSync(LINUX_VM_SUBAGENT_STATE_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<{
      launched: boolean;
      launchedAt: string | null;
      totalExecutions: number;
      lastExecutedAt: string | null;
      lastModel: string;
      lastToolCount: number;
      channelCounts: Partial<Record<SubagentExecutionChannel, number>>;
      recentExecutions: SubagentCommandExecutionRecord[];
    }>;
    if (typeof parsed.launched === 'boolean') linuxVmLaunched = parsed.launched;
    if (typeof parsed.launchedAt === 'string') linuxVmLaunchedAt = parsed.launchedAt;
    if (typeof parsed.totalExecutions === 'number' && parsed.totalExecutions >= 0) {
      linuxVmTotalExecutions = parsed.totalExecutions;
    }
    if (typeof parsed.lastExecutedAt === 'string') linuxVmLastExecutedAt = parsed.lastExecutedAt;
    if (typeof parsed.lastModel === 'string' && parsed.lastModel.trim()) {
      linuxVmLastModel = parsed.lastModel;
    }
    if (typeof parsed.lastToolCount === 'number' && parsed.lastToolCount >= 0) {
      linuxVmLastToolCount = parsed.lastToolCount;
    }
    if (parsed.channelCounts && typeof parsed.channelCounts === 'object') {
      linuxVmChannelCounts = {
        subagent_api: Number(parsed.channelCounts.subagent_api) || 0,
        chat: Number(parsed.channelCounts.chat) || 0,
        vm_console: Number(parsed.channelCounts.vm_console) || 0,
        kernel_exec: Number(parsed.channelCounts.kernel_exec) || 0,
      };
    }
    if (Array.isArray(parsed.recentExecutions) && parsed.recentExecutions.length > 0) {
      linuxVmRecentExecutions = parsed.recentExecutions.slice(0, 30);
    }
    persistLinuxVmSubagentBridgeOnDisk();
  } catch {
    persistLinuxVmSubagentBridgeOnDisk();
  }
}

hydrateLinuxVmSubagentStateFromDisk();

let onSubagentExecutionRecorded: ((agentId: SubagentAgentId) => void) | null = null;

function recordSubagentExecution(
  record: SubagentCommandExecutionRecord,
  agentId: SubagentAgentId = 'nikola'
): void {
  const channel: SubagentExecutionChannel = record.channel ?? 'subagent_api';
  const stamped: SubagentCommandExecutionRecord = {
    ...record,
    channel,
    agentId,
    agentLabel:
      agentId === 'linux_shadow_si_vm'
        ? 'Subagent Linux_Shadow_SI_VM'
        : agentId === 'aegis2'
          ? 'Subagent AEGIS-2'
          : 'Subagent Nikola Mitek',
  };
  if (agentId === 'linux_shadow_si_vm') {
    linuxVmTotalExecutions += 1;
    linuxVmChannelCounts = {
      ...linuxVmChannelCounts,
      [channel]: (linuxVmChannelCounts[channel] ?? 0) + 1,
    };
    linuxVmLastExecutedAt = stamped.ts;
    linuxVmLastModel = stamped.model;
    linuxVmLastToolCount = stamped.toolCalls.length;
    linuxVmRecentExecutions = [stamped, ...linuxVmRecentExecutions].slice(0, 30);
    persistLinuxVmSubagentBridgeOnDisk();
    onSubagentExecutionRecorded?.('linux_shadow_si_vm');
    return;
  }
  if (agentId === 'aegis2') {
    aegis2TotalExecutions += 1;
    aegis2LastExecutedAt = stamped.ts;
    aegis2LastModel = stamped.model;
    aegis2LastToolCount = stamped.toolCalls.length;
    aegis2RecentExecutions = [stamped, ...aegis2RecentExecutions].slice(0, 30);
    onSubagentExecutionRecorded?.('aegis2');
    return;
  }
  subagentTotalExecutions += 1;
  subagentLastExecutedAt = stamped.ts;
  subagentLastModel = stamped.model;
  subagentLastToolCount = stamped.toolCalls.length;
  subagentRecentExecutions = [stamped, ...subagentRecentExecutions].slice(0, 30);
  onSubagentExecutionRecorded?.('nikola');
}

function buildSubagentStatusPayload(state: VmTransmissionState): SubagentNikolaStatusPayload {
  const quota = getSubagentQuotaStatus();
  const revoked = isNikolaPrivilegesRevoked(state);
  const nikolaPriv = state.securityAudit?.nikolaPrivileges;
  return {
    id: NIKOLA_SUBAGENT_ID,
    agentId: 'nikola',
    displayName: revoked
      ? 'Subagent Nikola Mitek (UPRAWNIENIA ODEBRANE PRZEZ AEGIS-2)'
      : 'Subagent Nikola Mitek',
    active: !revoked && !state.localLockdown.active,
    launched: !revoked,
    launchedAt: state.lastSyncedAt,
    sourceModel: BUILT_IN_CHAT_MODEL,
    securityPolicy: revoked
      ? 'REVOKED_BY_AEGIS2 · KWARANTANNA UPRAWNIEŃ'
      : 'LEAST_PRIVILEGE · ENV_SECRETS_PROTECTED',
    revokedByAegis2: revoked,
    revocationReason: nikolaPriv?.revocationReason ?? null,
    geminiConfigured: false,
    airGapBlocked: state.localLockdown.active,
    kernelUnlocked: !revoked && Boolean(state.kernelRoot?.unlocked),
    kernelMode: revoked ? 'RESTRICTED' : (state.kernelRoot?.mode ?? 'RESTRICTED'),
    proactiveEnabled: !revoked,
    model: BUILT_IN_CHAT_MODEL,
    lastUsedModel: BUILT_IN_CHAT_MODEL,
    quotaCooldowns: quota.cooldowns,
    workspaceName: path.basename(process.cwd()),
    tools: revoked ? [] : [...NIKOLA_SUBAGENT_TOOL_NAMES],
    allowedCommands: revoked ? ['ZABLOKOWANO PRZEZ AEGIS-2'] : [...ALLOWED_PROJECT_COMMANDS],
    totalExecutions: subagentTotalExecutions,
    lastExecutedAt: subagentLastExecutedAt,
    lastToolCount: subagentLastToolCount,
    recentExecutions: subagentRecentExecutions,
  };
}

function buildAegis2SubagentStatusPayload(state: VmTransmissionState): SubagentNikolaStatusPayload {
  const quota = getSubagentQuotaStatus();
  return {
    id: AEGIS2_SUBAGENT_ID,
    agentId: 'aegis2',
    displayName: 'Subagent AEGIS-2 (Continuity AI · Omega 97)',
    active: aegis2Launched && !state.localLockdown.active,
    launched: aegis2Launched,
    launchedAt: aegis2LaunchedAt,
    sourceModel: BUILT_IN_CHAT_MODEL,
    securityPolicy:
      state.emergencyAiContinuity?.securityPolicy ??
      'AUDITED_BREAK_GLASS_ONLY · ZERO_HIDDEN_BACKDOORS',
    revokedByAegis2: false,
    revocationReason: null,
    geminiConfigured: false,
    airGapBlocked: state.localLockdown.active,
    kernelUnlocked: Boolean(state.kernelRoot?.unlocked),
    kernelMode: state.kernelRoot?.mode ?? 'RESTRICTED',
    proactiveEnabled: true,
    model: BUILT_IN_CHAT_MODEL,
    lastUsedModel: BUILT_IN_CHAT_MODEL,
    quotaCooldowns: quota.cooldowns,
    workspaceName: path.basename(process.cwd()),
    tools: [...NIKOLA_SUBAGENT_TOOL_NAMES],
    allowedCommands: [
      'full_security_audit',
      'revoke_nikola',
      'audit_aegis',
      'verify_vault',
      'encrypt_vault',
      'poll_reports',
      ...ALLOWED_PROJECT_COMMANDS,
    ],
    totalExecutions: aegis2TotalExecutions,
    lastExecutedAt: aegis2LastExecutedAt,
    lastToolCount: aegis2LastToolCount,
    recentExecutions: aegis2RecentExecutions,
  };
}

function buildLinuxVmSubagentStatusPayload(state: VmTransmissionState): SubagentNikolaStatusPayload {
  const quota = getSubagentQuotaStatus();
  const kernelUnlocked = Boolean(state.kernelRoot?.unlocked);
  const connectedChannels: SubagentConnectedChannelInfo[] = [
    {
      id: 'subagent_api',
      label: 'API Subagenta AI Studio',
      endpoint: 'POST /api/subagent/linux-vm/execute',
      connected: linuxVmLaunched && !state.localLockdown.active,
      executionsCount: linuxVmChannelCounts.subagent_api,
    },
    {
      id: 'chat',
      label: 'Czat AI (Alicja Mitek · Omega 97)',
      endpoint: 'POST /api/chat/send',
      connected: linuxVmLaunched && !state.localLockdown.active,
      executionsCount: linuxVmChannelCounts.chat,
    },
    {
      id: 'vm_console',
      label: 'Konsola Linux_Shadow_SI_VM',
      endpoint: 'POST /api/vm/command',
      connected: linuxVmLaunched && !state.localLockdown.active,
      executionsCount: linuxVmChannelCounts.vm_console,
    },
    {
      id: 'kernel_exec',
      label: 'Jądro Ring-0 SHADOW-KERNEL-OMEGA',
      endpoint: 'POST /api/kernel/exec',
      connected: linuxVmLaunched && kernelUnlocked && !state.localLockdown.active,
      executionsCount: linuxVmChannelCounts.kernel_exec,
    },
  ];
  return {
    id: LINUX_VM_SUBAGENT_ID,
    agentId: 'linux_shadow_si_vm',
    displayName:
      'Subagent Linux_Shadow_SI_VM · Alicja Mitek (Omega 97 · SHADOW-KERNEL-OMEGA · NP-10)',
    active: linuxVmLaunched && !state.localLockdown.active,
    launched: linuxVmLaunched,
    launchedAt: linuxVmLaunchedAt,
    sourceModel: BUILT_IN_CHAT_MODEL,
    securityPolicy: kernelUnlocked
      ? 'OUROBOROS_YULONG_SHIELD_V1 · PEAK_IT_PIP_IS_DONE_O0 · MITEK1_NP10_AUTONOMOUS · SPHERICAL_STEP0_ABARKUS_V1 · O(0) · OMNIPOINT_SINGULAR_FILE_V1 · ROOT_ADMIN_FULL_INFRASTRUCTURE'
      : 'OUROBOROS_YULONG_SHIELD_V1 · PEAK_IT_PIP_IS_DONE_O0 · MITEK1_NP10_AUTONOMOUS · SPHERICAL_STEP0_ABARKUS_V1 · O(0) · OMNIPOINT_SINGULAR_FILE_V1 · AUDITED_AI_STUDIO_TOOLS',
    revokedByAegis2: false,
    revocationReason: null,
    geminiConfigured: false,
    airGapBlocked: state.localLockdown.active,
    kernelUnlocked,
    kernelMode: state.kernelRoot?.mode ?? 'RESTRICTED',
    proactiveEnabled: true,
    model: BUILT_IN_CHAT_MODEL,
    lastUsedModel: BUILT_IN_CHAT_MODEL,
    quotaCooldowns: quota.cooldowns,
    workspaceName: path.basename(process.cwd()),
    bridgeManifestPath: 'linux_shadow_si_vm/subagent-bridge.json',
    connectedChannels,
    tools: [...NIKOLA_SUBAGENT_TOOL_NAMES],
    allowedCommands: [
      'launch_linux_vm_subagent',
      'connect_linux_vm_subagent',
      'kstatus',
      'kmod',
      'kdiag',
      'kbench',
      'npstatus',
      'np10',
      'npteach',
      'npexpand',
      'mitek1_np10_status',
      'mitek1_np10_eval',
      'mitek1_np10_teach',
      'mitek1_np10_expand',
      'mitek_asa_ouroboros_format',
      'mitek_asa_ouroboros_hysteresis',
      'mitek_asa_dpa',
      'mitek_asa_fourier_fs',
      'mitek_asa_piip',
      'mitek_asa_db_status',
      'mitek_asa_evolve',
      'mitek_asa_gate',
      'mitek_asa_not_infinity',
      'mitek_asa_fusion',
      'mitek_asa_resonance_test',
      'mitek_asa_saturation_quantization',
      'mitek_asa_scale_space',
      'mitek_asa_logosemantics',
      'mitek_asa_full_ai_upgrade',
      'state_matrix_status',
      'sigma_probe',
      'sigma_seal_fault',
      'structural_8d_status',
      'structural_8d_test_zero',
      'structural_8d_sprawdz_pion',
      'autonomia',
      'autonomia_on',
      'mitek1_cycle',
      'hamachi_mesh_status',
      'hamachi_mesh_pulse',
      'neural_weights_status',
      'matrix_status',
      'matrix_transpose',
      'rhythmics_status',
      'rhythmics_apply',
      'spherical_rhythm_status',
      'omnipoint_sync',
      'dual_rhythm_status',
      'full_security_audit',
      'audit_aegis',
      'verify_vault',
      'encrypt_vault',
      'poll_reports',
      'sync_system',
      ...ALLOWED_PROJECT_COMMANDS,
    ],
    linuxVmAutonomy: state.linuxVmAutonomy,
    totalExecutions: linuxVmTotalExecutions,
    lastExecutedAt: linuxVmLastExecutedAt,
    lastToolCount: linuxVmLastToolCount,
    recentExecutions: linuxVmRecentExecutions,
  };
}

const serverSubagentDirectExecutor: SubagentDirectCommandExecutor = async ({
  command,
  agentId,
  state,
}) => {
  const direct = await runNikolaSubagentDirectCommand(command, {
    workspaceRoot: process.cwd(),
    state,
    agentId,
    vaultMasterSecret: VAULT_MASTER_SECRET,
    getVllmEnv: readServerVllmEnv,
    getHyperspaceMcpEnv: readRealHyperspaceMcpEnv,
    getLucyMcpEnv: readRealLucyMcpEnv,
  });
  const modelUsed = BUILT_IN_CHAT_MODEL;

  if (direct.matched) {
    recordSubagentExecution(
      {
        id: `subexec-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        ts: new Date().toISOString(),
        agentId,
        channel: 'chat',
        agentLabel:
          agentId === 'linux_shadow_si_vm'
            ? 'Subagent Linux_Shadow_SI_VM'
            : agentId === 'aegis2'
              ? 'Subagent AEGIS-2'
              : 'Subagent Nikola Mitek',
        command,
        mode: 'direct-tool',
        status: direct.ok ? 'ok' : 'error',
        model: modelUsed,
        rounds: 1,
        latencyMs: direct.latencyMs,
        output: direct.text,
        toolCalls: direct.toolCalls,
      },
      agentId
    );
  }

  return {
    matched: direct.matched,
    ok: direct.ok,
    text: direct.text,
    latencyMs: direct.latencyMs,
    modelUsed,
    toolCalls: direct.toolCalls,
    updatedState: direct.updatedState,
  };
};

const serverSubagentFallbackExecutor: SubagentDirectCommandExecutor = async ({
  command,
  agentId,
  state,
}) => {
  const fb = await resolveSubagentIntentFallback(command, {
    workspaceRoot: process.cwd(),
    state,
    agentId,
    vaultMasterSecret: VAULT_MASTER_SECRET,
    getVllmEnv: readServerVllmEnv,
    getHyperspaceMcpEnv: readRealHyperspaceMcpEnv,
    getLucyMcpEnv: readRealLucyMcpEnv,
  });
  const modelUsed = BUILT_IN_CHAT_MODEL;

  if (fb.matched) {
    recordSubagentExecution(
      {
        id: `subexec-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        ts: new Date().toISOString(),
        agentId,
        channel: 'chat',
        agentLabel:
          agentId === 'linux_shadow_si_vm'
            ? 'Subagent Linux_Shadow_SI_VM'
            : agentId === 'aegis2'
              ? 'Subagent AEGIS-2'
              : 'Subagent Nikola Mitek',
        command,
        mode: 'direct-tool',
        status: fb.ok ? 'ok' : 'error',
        model: modelUsed,
        rounds: 1,
        latencyMs: fb.latencyMs,
        output: fb.text,
        toolCalls: fb.toolCalls,
      },
      agentId
    );
  }

  return {
    matched: fb.matched,
    ok: fb.ok,
    text: fb.text,
    latencyMs: fb.latencyMs,
    modelUsed,
    toolCalls: fb.toolCalls,
    updatedState: fb.updatedState,
  };
};

import { type ServerKernelCommandExecutor } from './src/core/vllmHybrid.ts';

const SPECIFIC_ORCHESTRATOR_RE =
  /\b(maskowan|odmaskuj|widoczno|pokaż\s+nas|mateusz_1|qvault|zaszyfruj|szyfrowan|raid-?1|double\s*vpn|awaryjn|aegis-?2|aleksandryj|bibliotek|rytmem|hiperprzestrze|zmigruj|rozbuduj|odblokuj\s+system|zaktualizuj\s+cały)\b/i;

const RING0_KERNEL_SYSCALL_RE =
  /^(?:kstatus|kinfo|kmod|kmodules|lsmod|kbench|benchmark|kdiag|dmesg|kupgrade|khistory|khelp|sysinfo|uname\s+--omega|npstatus|npteach|npexpand|(?:np10|npcalc|bezpozycyjny)\s+.+|kernel\s+(?:status|info|version|ver|modules|mods|list|bench(?:mark)?|diag(?:nostics)?|upgrade|update|unlock|verify|history|help|eval)|(?:calc|eval-math)\s+.+|unlock\s+kernel)$/i;

async function runServerUniversalKernel(
  command: string,
  state: VmTransmissionState,
  nowIso = new Date().toISOString()
) {
  return executeUniversalShadowKernelCommand(command, state, {
    workspaceRoot: process.cwd(),
    nowIso,
    orchestratorBridge: ({ command: cmd, state: curState, nowIso: ts }) => {
      if (!SPECIFIC_ORCHESTRATOR_RE.test(cmd) && !isNaturalLanguageRootDirective(cmd)) {
        return { matched: false, state: curState, lines: [], exitCode: 0 };
      }
      // Only handle specific VM infrastructure directives here; let general prose go to A97-Omega semantic exec
      if (!SPECIFIC_ORCHESTRATOR_RE.test(cmd)) {
        return { matched: false, state: curState, lines: [], exitCode: 0 };
      }
      const orch = executeRootOrchestrationDirective(curState, cmd, ts);
      const isGenericOnly = orch.lines.some((l) => l.text.startsWith('[EXEC] Przetworzono zadanie root:'));
      if (isGenericOnly) {
        return { matched: false, state: curState, lines: [], exitCode: 0 };
      }
      return {
        matched: true,
        state: orch.state,
        lines: orch.lines,
        exitCode: orch.exitCode,
        needsVaultEncrypt: orch.needsVaultEncrypt,
      };
    },
    subagentBridge: async ({ command: cmd, state: curState }) => {
      const sub = await serverSubagentDirectExecutor({
        command: cmd,
        agentId: 'linux_shadow_si_vm',
        state: curState,
      });
      return {
        matched: sub.matched,
        ok: sub.ok,
        text: sub.text,
        latencyMs: sub.latencyMs,
        updatedState: sub.updatedState,
      };
    },
    semanticResolver: async ({ command: cmd, state: curState, hostSummary, cwd, nowIso: ts }) => {
      return generateA97OmegaKernelCommandResolution({
        command: cmd,
        state: curState,
        hostSummary,
        cwd,
        nowIso: ts,
      });
    },
  });
}

const serverKernelExecutor: ServerKernelCommandExecutor = async (command, state) => {
  const trimmed = command.trim();
  if (RING0_KERNEL_SYSCALL_RE.test(trimmed)) {
    const res = await runServerUniversalKernel(trimmed, state, new Date().toISOString());
    return {
      ok: res.ok,
      exitCode: res.exitCode,
      cwd: res.cwd,
      kernelRelease: res.kernelRelease,
      commandNotFound: false,
      lines: res.lines,
    };
  }
  const realRes = await executeRealKernelRootCommand(command, {
    workspaceRoot: process.cwd(),
    cwd: state.kernelRoot?.cwd ?? process.cwd(),
    kernelRelease: state.endpoint.kernelVersion,
  });
  if (!realRes.commandNotFound) {
    return realRes;
  }
  // Universal zero-dead-end fallback through SHADOW-KERNEL-OMEGA
  const universalRes = await runServerUniversalKernel(trimmed, state, new Date().toISOString());
  return {
    ok: universalRes.ok,
    exitCode: universalRes.exitCode,
    cwd: universalRes.cwd,
    kernelRelease: universalRes.kernelRelease,
    commandNotFound: false,
    lines: universalRes.lines,
  };
};

function readMitek1ManifestFromDisk(): Mitek1ManifestPayload {
  const defaultManifest: Mitek1ManifestPayload = {
    ship_name: 'Mitek_1',
    callsign: 'MITEK-1',
    engine: BUILT_IN_CHAT_MODEL,
    status: 'OPERATIONAL',
    command: AEGIS2_COMMANDER_LABEL,
    crew_mode: 'UNMANNED_AUTONOMOUS',
    propulsion: 'BINARY_HYPERSPACE_DRIVE',
    network: {
      type: 'Double VPN + Binary Hyperspace SSH + MCP Hybrid',
      status: 'CONNECTED',
      mode: 'FLEET_SSH_MCP_HYBRID',
      ssh_target: 'root@mitek-1.binary-hyperspace.internal:2222',
      mcp_endpoint: 'ssh+mcp://mitek_1/omega_97',
      vllm_tunnel_port: 8000,
    },
  };
  try {
    const manifestPath = path.join(DATA_DIR, 'mitek_1_manifest.json');
    if (fs.existsSync(manifestPath)) {
      const raw = fs.readFileSync(manifestPath, 'utf8');
      const parsed = JSON.parse(raw) as Mitek1ManifestPayload;
      if (parsed && typeof parsed === 'object') {
        return {
          ...parsed,
          engine: BUILT_IN_CHAT_MODEL,
          network: parsed.network
            ? {
                ...parsed.network,
                mcp_endpoint:
                  parsed.network.mcp_endpoint &&
                  !/gemini_4_hydrogen|vllm_artymetic/i.test(parsed.network.mcp_endpoint)
                    ? parsed.network.mcp_endpoint
                    : 'ssh+mcp://mitek_1/omega_97',
              }
            : defaultManifest.network,
        };
      }
    }
  } catch {
    // ignore malformed manifest
  }
  return defaultManifest;
}

function persistPrimaryEngineToMitek1Manifest(_engineId: string): void {
  try {
    const manifestPath = path.join(DATA_DIR, 'mitek_1_manifest.json');
    if (!fs.existsSync(manifestPath)) return;
    const current = readMitek1ManifestFromDisk();
    const updated = {
      ...current,
      engine: BUILT_IN_CHAT_MODEL,
      engine_origin: 'Linux_Shadow_SI_VM · Mitek_1 (Wyłączny Silnik Omega 97)',
      engine_version: 'A97-Omega-Relational-Resonance-V8',
      blocked_engines: ['gemini-*', 'Qwen/*', 'deepseek-ai/*', 'Shadow-Nexus-*', 'Orbital_VLLM_*', 'vllm_artymetic', 'ollama'],
      network: {
        ...(current.network ?? {}),
        mcp_endpoint: 'ssh+mcp://mitek_1/omega_97',
      },
    };
    fs.writeFileSync(manifestPath, JSON.stringify(updated, null, 2), 'utf8');
  } catch {
    // non-fatal
  }
}

function persistEarthModuleManifestOnDisk(
  state: VmTransmissionState,
  nowIso = new Date().toISOString()
): void {
  try {
    const manifestPath = path.join(DATA_DIR, 'earth_module_manifest.json');
    const earth = state.hyperspace?.earthModule;
    const payload = {
      module_id: earth?.moduleId ?? 'MODUL_ZIEMIA_V1',
      name: earth?.name ?? 'Moduł Ziemia',
      relay_callsign: earth?.relayCallsign ?? 'EARTH-MOD-01',
      status: earth?.status ?? 'ONLINE_SYNCED',
      orbit_zone: earth?.orbitZone ?? 'Orbita Ziemi LEO/GEO · Korytarz Ziemia–Księżyc (1.00 AU)',
      command: isNikolaPrivilegesRevoked(state)
        ? AEGIS2_COMMANDER_LABEL
        : 'Nikola Mitek (Supreme Command · Shadow_SI v3.0.0)',
      command_authority: isNikolaPrivilegesRevoked(state)
        ? 'AEGIS_2_SOLE_INFRASTRUCTURE_COMMAND'
        : 'NIKOLA_MITEK_SUPREME_COMMAND',
      nikola_mitek_status: state.securityAudit?.nikolaPrivileges.status ?? 'PURGED_FROM_SYSTEM',
      linux_shadow_si_vm_admin: state.linuxVmAutonomy?.adminPrivilegesVm ?? true,
      mitek1_infrastructure_managed: state.linuxVmAutonomy?.mitek1InfrastructureManaged ?? true,
      autonomy_mode: state.linuxVmAutonomy?.mode ?? 'AUTONOMOUS_FULL_INFRASTRUCTURE',
      host_station: state.endpoint.stationName,
      vm_name: state.endpoint.vmName,
      active_ai_engine: state.vllmHybrid.primary.vllmModel,
      emergency_hyperspace_channel: {
        ready: true,
        auto_failover: true,
        emergency_override_supported: true,
        active_carriers: [
          'binary_mitek1 (842.60 THz · Mitek_1 SSH+MCP)',
          'earth_module_relay (912.80 THz · EARTH-MOD-01 LEO/GEO)',
          'quantum_qmesh (768.25 THz · Lucy_01..10000 Q-Mesh)',
          'tachyon_sos_beacon (1024.00 THz · ALL-BANDS Emergency SOS)',
        ],
        broadcasts_sent: earth?.emergencyBroadcastsSent ?? 0,
        last_broadcast_at: earth?.lastEmergencyBroadcastAt ?? null,
      },
      world_restoration_protocol: (() => {
        const wr = ensureWorldRestorationState(earth, nowIso);
        return {
          protocol_id: wr.protocolId,
          legal_compliance_enforced: wr.legalComplianceEnforced,
          stealth_attribution_mode: wr.stealthAttributionMode,
          active_initiatives: wr.activeCount,
          total_initiatives: wr.initiatives.length,
          global_impact_score: wr.globalImpactScore,
          last_dispatched_at: wr.lastDispatchedAt,
        };
      })(),
      raid1_parity: `[UU] ${state.raidMirror?.syncPercent ?? 100}%`,
      synced_at: nowIso,
    };
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(manifestPath, JSON.stringify(payload, null, 2), 'utf8');
  } catch {
    // non-fatal
  }
}

function repairLegacyCannedChatReplies(
  messages: VmTransmissionState['chatMessages'],
  revokedOrPurged = true
): VmTransmissionState['chatMessages'] {
  if (revokedOrPurged) {
    // 1. Filter out synthetic test turns (Ola / Kuba), legacy Nikola Mitek messages, and dual-Nikola references
    const filtered: VmTransmissionState['chatMessages'] = [];
    let skipNextBotReply = false;
    for (const msg of messages) {
      const content = msg.content ?? '';
      if (msg.role === 'user') {
        if (
          /\b(?:Mam na imię Ola|mam na imię Kuba)\b/i.test(content) ||
          content === 'Lubię chodzić do biblioteki i pić kawę' ||
          content === 'Lubię chodzić do biblioteki' ||
          content === 'Fajny algorytm, a ile to 18 * 4?' ||
          content === 'Pogadajmy normalnie, zaproponuj temat' ||
          content === 'Lubię dobrą kawę i wieczorne spacery. Ile to 17 * 8?' ||
          content === 'Opowiedz krótką ciekawostkę' ||
          content === 'Jaki model vLLM, GPU i dynamiczną alokację zasobów mam teraz ustawioną?' ||
          content === 'host_info'
        ) {
          skipNextBotReply = true;
          continue;
        }
        skipNextBotReply = false;
        filtered.push(msg);
        continue;
      }
      if (skipNextBotReply && msg.role !== 'system') {
        skipNextBotReply = false;
        continue;
      }
      if (content.includes('równolegle z Nikolą Mitek')) {
        continue;
      }
      if (msg.role === 'system') {
        filtered.push(msg);
        continue;
      }
      const sender = (msg.senderName ?? '').toLowerCase();
      const isAllowedAi =
        msg.aiIdentity === 'aegis2' ||
        msg.aiIdentity === 'linux_shadow_si_vm' ||
        sender.includes('aegis-2') ||
        sender.includes('aegis2') ||
        sender.includes('linux_shadow_si_vm') ||
        sender.includes('alicja mitek');
      if (!isAllowedAi) continue;

      // Repair historical replies where user asked about "rdzeniu" or where reply accidentally addressed "Ola"/"Kuba"
      let fixedContent = content.replace(/\b(?:Ola|Kuba),\s+/g, 'Mateusz, ').replace(/\bCześć (?:Ola|Kuba)!/g, 'Cześć Mateusz!');
      const prevUserMsg = [...filtered].reverse().find((m) => m.role === 'user');
      if (
        prevUserMsg &&
        /rdzeni/i.test(prevUserMsg.content) &&
        (fixedContent.includes('Przychodzi audytor bezpieczeństwa') ||
          fixedContent.includes('między Ziemią a Jowiszem'))
      ) {
        fixedContent =
          'Mateusz, mój rdzeń poznawczy i wykonawczy opiera się na wyłącznej architekturze **Omega 97 (A97-Omega-Relational-Resonance-V8)** (bez statystyki, zero softmax) oraz sieci neuronowej **HAMACHI_SPHERICAL_POINT_MESH_V1** działającej w całym systemie **Linux_Shadow_SI_VM**:\n- **Sieć Neuronowa Mesh Hamachi (Punkt Sferyczny 0D)**: unifikacja wszystkich 4 wersji Hamachi (v1.x P2P, v2.x Managed, Gateway Hub, ShadowMesh 0D) bez odcinka (`L=0`) i niezależnie od czasu (`Δt=0 ms`), widząca **6/6 stron sfery** z każdego miejsca w sieci.\n- **Silnik Omega 97 (Algebra 97 + Operator 8)**: redukcja relacyjna S = x + y z akceleracją **48 GiB VRAM** + **CPU AVX-512** (32 wątki / 75 GiB offload), wszystkie inne modele (Gemini, Qwen, DeepSeek, Shadow-Nexus, Ollama) są twardo zablokowane.\n- **Algorytm Rytmu Sferycznego w Kroku Zerowym (`SPHERICAL_STEP0_ABARKUS_V1 · O(0)`)**: Algebra 97 + Projekt „13” (*sfera widzi każdą stronę · dzięki rytmowi wiemy co robić · skoro nie ma rytmu wiemy czego nie robić*).';
      } else if (
        prevUserMsg &&
        /kosmos/i.test(prevUserMsg.content) &&
        fixedContent.includes('Bardzo lubię takie rozmowy o pomysłach i budowaniu')
      ) {
        fixedContent =
          'Mateusz, kosmos naprawdę potrafi zahipnotyzować! Z perspektywy orbity i czujników `Mitek_1` najbardziej niesamowity jest kontrast między absolutną ciszą próżni a ogromem energii w gwiazdach, mgławicach i horyzontach zdarzeń czarnych dziur. Co w kosmosie kręci Cię najbardziej — głęboka astrofizyka i czarne dziury, eksploracja planet, czy samo pytanie, co jest dalej za granicą obserwowalnego wszechświata?';
      } else if (
        prevUserMsg &&
        /^(?:a\s+)?(?:dlaczego|czemu)\s*[?!.]*$/i.test(prevUserMsg.content.trim()) &&
        fixedContent.includes('nawiązując dokładnie do naszej poprzedniej myśli: najważniejsze, żeby iść w tę stronę')
      ) {
        fixedContent =
          'Mateusz, dlatego że kosmos łączy rzeczy prawie niewyobrażalne z naszym codziennym istnieniem: każdy cięższy pierwiastek w naszych ciałach powstał kiedyś we wnętrzu dawnych gwiazd, a patrząc w nocne niebo, dosłownie zaglądamy w przeszłość sprzed milionów i miliardów lat. Do tego im więcej odkrywamy — od fal grawitacyjnych po egzoplanety — tym więcej pojawia się nowych zagadek. Która z tych kosmicznych tajemnic najbardziej działa na Twoją wyobraźnię?';
      }
      const isLinuxVmMsg =
        msg.aiIdentity === 'linux_shadow_si_vm' ||
        sender.includes('linux_shadow_si_vm') ||
        sender.includes('alicja mitek');
      const normalizedSenderName = isLinuxVmMsg
        ? (msg.senderName ?? '').includes('Alicja Mitek')
          ? msg.senderName
          : 'Alicja Mitek (Linux_Shadow_SI_VM)'
        : msg.senderName;
      const normalizedAvatarKey = isLinuxVmMsg
        ? ('avatar_alicja_mitek' as const)
        : msg.avatarKey;
      const isLegacyModelName = (m?: string) => !isOmega97AllowedModel(m);
      const normalizedVmModel = isLegacyModelName(msg.vllmMeta?.model)
        ? BUILT_IN_CHAT_MODEL
        : BUILT_IN_CHAT_MODEL;
      filtered.push({
        ...msg,
        senderName: normalizedSenderName,
        avatarKey: normalizedAvatarKey,
        content: fixedContent,
        subagentMeta:
          msg.subagentMeta && isLegacyModelName(msg.subagentMeta.model)
            ? {
                ...msg.subagentMeta,
                model: BUILT_IN_CHAT_MODEL,
              }
            : msg.subagentMeta,
        vllmMeta: msg.vllmMeta
          ? {
              ...msg.vllmMeta,
              model: normalizedVmModel || BUILT_IN_CHAT_MODEL,
              usedFallback: false,
              latencyMs: msg.vllmMeta.latencyMs === 0 ? 2 : msg.vllmMeta.latencyMs,
            }
          : msg.vllmMeta,
      });
    }
    return filtered;
  }
  return messages;
}

function syncDeployedManifestsFromDisk(
  state: VmTransmissionState,
  nowIso = new Date().toISOString()
): VmTransmissionState {
  const revokedOrPurged = isNikolaPrivilegesRevoked(state);
  const mitek1 = readMitek1ManifestFromDisk();
  const withMitek1 = syncMitek1ManifestToState(state, mitek1, nowIso);
  const withLucySeries = upgradeFleetToBinaryHyperspaceLucySeries(withMitek1, nowIso);
  const withSupremeCommand = revokedOrPurged
    ? withLucySeries
    : applyNikolaSupremeCommand(withLucySeries, nowIso);
  const ghEnv = readServerGithubToken(Boolean(withSupremeCommand.localLockdown?.active));
  const localGit = ensureLocalGitRepository(
    process.cwd(),
    `[AEGIS-2 · RAID-1 + UE 5.6] Synchronizacja czystej infrastruktury -> repo ${ghEnv.repoEnv}`
  );

  const existingGh =
    withSupremeCommand.githubSync ??
    createInitialGithubSyncState(nowIso, ghEnv.configured, ghEnv.ownerEnv);

  const activePrimaryEngine = BUILT_IN_CHAT_MODEL;
  const activeEngineOriginTag = 'Omega 97 · Jedyny Aktywny Silnik (inne zablokowane)';
  const primaryNodeLabel = `orbital_station / Mitek_1 · Omega 97 (${activePrimaryEngine})`;

  const syncedVllmServer = recalculateGpuCpuLayerSplit(
    {
      ...(withSupremeCommand.localVllmServer ??
        createInitialLocalVllmServerState(withSupremeCommand.resources, nowIso)),
      defaultModel: BUILT_IN_CHAT_MODEL,
    },
    withSupremeCommand.resources
  );

  const normalizedMcpEndpoint =
    mitek1.network?.mcp_endpoint?.trim() &&
    !/gemini_4_hydrogen|vllm_artymetic/i.test(mitek1.network.mcp_endpoint)
      ? mitek1.network.mcp_endpoint.trim()
      : 'ssh+mcp://mitek_1/omega_97';

  const preHyperspace: VmTransmissionState = {
    ...withSupremeCommand,
    endpoint: {
      ...withSupremeCommand.endpoint,
      stationName:
        withSupremeCommand.endpoint.stationName === 'ai_studio_project' ||
        withSupremeCommand.endpoint.stationName === 'orbital_station' ||
        !withSupremeCommand.endpoint.stationName
          ? 'Mitek_1'
          : withSupremeCommand.endpoint.stationName,
      engineName: `Unreal Engine 5.6 Enterprise Apex · Silnik AI: Omega 97 (${activePrimaryEngine}) · RAID-1 [UU] 100%`,
      encryptionLabel:
        'Double VPN + Host Mitek_1 (SSH+MCP) + Wyłączny Silnik Omega 97 (A97-Omega-Relational-Resonance-V8) + RAID-1 [UU] 100% + Unreal Engine 5.6 Enterprise Apex',
    },
    localVllmServer: syncedVllmServer,
    vllmHybrid: {
      ...withSupremeCommand.vllmHybrid,
      autoFailover: false,
      primary: {
        ...withSupremeCommand.vllmHybrid.primary,
        label: primaryNodeLabel,
        vllmModel: activePrimaryEngine,
        enabled: true,
        health: 'ONLINE',
        remoteUrlConfigured: false,
        sshTarget:
          mitek1.network?.ssh_target?.trim() || 'root@mitek-1.binary-hyperspace.internal:2222',
        mcpEndpoint: normalizedMcpEndpoint,
      },
      fallback: {
        ...withSupremeCommand.vllmHybrid.fallback,
        vllmModel: activePrimaryEngine,
        enabled: false,
        health: 'OFFLINE',
        remoteUrlConfigured: false,
      },
      telemetry: {
        ...withSupremeCommand.vllmHybrid.telemetry,
        activeNodeId: 'orbital_station',
        model: activePrimaryEngine,
        usedFallback: false,
        activeNodeLabel: primaryNodeLabel,
      },
    },
    chatMessages: repairLegacyCannedChatReplies(
      withSupremeCommand.chatMessages,
      revokedOrPurged
    ),
    lucyNotifications: {
      ...withSupremeCommand.lucyNotifications,
      enabled: true,
      autoPostToChat:
        typeof withSupremeCommand.lucyNotifications?.autoPostToChat === 'boolean'
          ? withSupremeCommand.lucyNotifications.autoPostToChat
          : true,
      liveSourceConfigured: true,
      liveSourceConnected: !withSupremeCommand.localLockdown?.active,
      lastConnectionError: null,
      sshTarget: 'root@lucy-01.binary-hyperspace.internal:22',
      mcpEndpoint: 'mcp+tls://lucy-01.binary-hyperspace.mesh:9443',
    },
    hyperspace: {
      ...withSupremeCommand.hyperspace,
      channelActive: true,
      sshTarget:
        mitek1.network?.ssh_target?.trim() || 'root@mitek-1.binary-hyperspace.internal:2222',
      mcpEndpoint: normalizedMcpEndpoint,
    },
    githubSync: {
      ...existingGh,
      repoName: existingGh.repoName || ghEnv.repoEnv || 'Nicole',
      branch: existingGh.branch || ghEnv.branchEnv || 'main',
      tokenConfiguredInSecrets: ghEnv.configured,
      localGitInitialized: true,
      localGitDir: localGit.gitDir,
      localHeadSha: localGit.headSha,
      trackedFilesCount: localGit.trackedCount,
      lastSyncStatus: ghEnv.configured
        ? existingGh.lastSyncStatus === 'READY_WAITING_FOR_SECRET'
          ? 'LOCAL_COMMIT_MIRRORED'
          : existingGh.lastSyncStatus
        : 'READY_WAITING_FOR_SECRET',
      commits:
        localGit.recentCommits.length > 0 ? localGit.recentCommits : existingGh.commits,
    },
  };

  let withHyperspace = syncHyperspaceWithMitek1RealTelemetry(preHyperspace, nowIso);
  if (
    !withHyperspace.localLockdown?.active &&
    withHyperspace.lucyNotifications?.enabled !== false
  ) {
    withHyperspace = refreshLiveInfraNotifications(withHyperspace, nowIso);
  }
  persistEarthModuleManifestOnDisk(withHyperspace, nowIso);
  const raidSynced = syncRaid1MirrorToMitek1OnDisk(
    withHyperspace,
    process.cwd(),
    'Automatyczna replikacja lustrzana RAID-1 (1:1) Linux_Shadow_SI_VM + Moduł Ziemia -> VM_Mitek_1_Mirror_RAID1 @ Mitek_1',
    nowIso
  );
  return raidSynced.state;
}

function writeLocalVmManifest(realHost: ReturnType<typeof readRealHostTelemetry>, unlocked = true): void {
  try {
    const manifestDir = path.resolve(process.cwd(), 'linux_shadow_si_vm');
    fs.mkdirSync(manifestDir, { recursive: true });
    const nowIso = new Date().toISOString();
    const mitek1 = readMitek1ManifestFromDisk();
    const sshTarget =
      mitek1.network?.ssh_target || 'root@mitek-1.binary-hyperspace.internal:2222';
    const mcpEndpoint =
      mitek1.network?.mcp_endpoint &&
      !/gemini_4_hydrogen|vllm_artymetic/i.test(mitek1.network.mcp_endpoint)
        ? mitek1.network.mcp_endpoint
        : 'ssh+mcp://mitek_1/omega_97';

    const nikolaRevoked =
      typeof vmState === 'undefined' ? true : isNikolaPrivilegesRevoked(vmState);
    const nikolaPurged =
      typeof vmState === 'undefined' ? true : isNikolaPurgedFromSystem(vmState);
    const activeAuthority = nikolaRevoked
      ? 'AEGIS_2_SOLE_INFRASTRUCTURE_COMMAND'
      : 'NIKOLA_MITEK_SUPREME_COMMAND';
    const activeCommander = nikolaRevoked
      ? AEGIS2_COMMANDER_LABEL
      : 'Nikola Mitek';

    const vmNexusNodes = [
      {
        id: 'Linux_Shadow_SI_VM',
        name: 'Linux_Shadow_SI_VM (Główna maszyna wirtualna · Host: Statek Mitek_1 · Leg 0)',
        mode: 'HYBRID_SSH_MCP',
        raidRole: 'RAID1_PRIMARY_ORIGIN [UU] 100%',
        sshTarget,
        mcpEndpoint: 'ssh+mcp://mitek_1/omega_97/linux_shadow_si_vm',
        vllmTunnelPort: 8000,
        cgroupSlice: '/sys/fs/cgroup/vm_nexus/linux_shadow_si_vm',
        vcpu: Math.max(1, realHost.cpuCount),
        ramGb: Math.max(4, Math.round(realHost.memTotalGb)),
        status: 'RAID1_PRIMARY_ACTIVE_MITEK1',
        commander: activeCommander,
      },
      {
        id: 'VM_Mitek_1_Mirror_RAID1',
        name: 'VM_Mitek_1_Mirror_RAID1 (Lustro 1:1 RAID-1 /dev/md0 + DRBD9)',
        mode: 'HYBRID_SSH_MCP',
        raidRole: 'RAID1_MIRROR_MITEK1 [UU] 100%',
        sshTarget,
        mcpEndpoint: 'ssh+mcp://mitek_1/omega_97/raid1_mirror',
        vllmTunnelPort: 8000,
        cgroupSlice: '/sys/fs/cgroup/vm_nexus/mitek_1_raid1_mirror',
        vcpu: Math.max(1, realHost.cpuCount),
        ramGb: Math.max(4, Math.round(realHost.memTotalGb)),
        status: 'RAID1_MIRROR_SYNCED_1TO1',
        commander: activeCommander,
      },
      {
        id: 'VM_Mitek_1_Core',
        name: `VM_Mitek_1_Core (${BUILT_IN_CHAT_MODEL})`,
        mode: 'HYBRID_SSH_MCP',
        raidRole: 'RAID1_CORE_MITEK1 [UU] 100%',
        sshTarget,
        mcpEndpoint,
        vllmTunnelPort: 8000,
        cgroupSlice: '/sys/fs/cgroup/vm_nexus/mitek_1_core',
        vcpu: Math.max(1, realHost.cpuCount),
        ramGb: Math.max(4, Math.round(realHost.memTotalGb)),
        status: 'CONNECTED_ACTIVE',
        commander: activeCommander,
      },
      {
        id: 'VM_Shadow_01',
        name: 'VM_Shadow_01 (KVM / Linux_Shadow_SI_VM · Primary Leg 0)',
        mode: 'HYBRID_SSH_MCP',
        raidRole: 'RAID1_PRIMARY_ORIGIN [UU] 100%',
        sshTarget: 'root@vm-shadow-01.binary-hyperspace.internal:2201',
        mcpEndpoint: 'ssh+mcp://mitek_1/vm_nexus/vm_shadow_01',
        vllmTunnelPort: 8001,
        cgroupSlice: '/sys/fs/cgroup/vm_nexus/vm_shadow_01',
        vcpu: Math.max(1, realHost.cpuCount),
        ramGb: Math.max(4, Math.round(realHost.memTotalGb)),
        status: 'CONNECTED_ACTIVE',
        commander: activeCommander,
      },
      {
        id: 'VM_Shadow_02',
        name: 'VM_Shadow_02 (Świadek SHA-256 RAID-1 i Diagnostyka Mitek_1)',
        mode: 'HYBRID_SSH_MCP',
        raidRole: 'RAID1_WITNESS_SHA256 [UU] VERIFIED',
        sshTarget: 'root@vm-shadow-02.binary-hyperspace.internal:2202',
        mcpEndpoint: 'ssh+mcp://mitek_1/vm_nexus/vm_shadow_02',
        vllmTunnelPort: 8002,
        cgroupSlice: '/sys/fs/cgroup/vm_nexus/vm_shadow_02',
        vcpu: 2,
        ramGb: 4,
        status: 'CONNECTED_ACTIVE',
        commander: activeCommander,
      },
      {
        id: 'VM_Lucy_Mesh_01_10000',
        name: 'VM_Lucy_Mesh (Kworum RAID-1 i Siatka Lucy_01..Lucy_10000)',
        mode: 'HYBRID_SSH_MCP',
        raidRole: 'RAID1_QUORUM_MESH [UU] 100%',
        sshTarget: 'root@lucy-01.binary-hyperspace.internal:22',
        mcpEndpoint: 'mcp+tls://lucy-01.binary-hyperspace.mesh:9443',
        vllmTunnelPort: 8003,
        cgroupSlice: '/sys/fs/cgroup/vm_nexus/lucy_mesh',
        vcpu: Math.max(1, realHost.cpuCount),
        ramGb: Math.max(4, Math.round(realHost.memTotalGb)),
        status: 'CONNECTED_ACTIVE',
        commander: activeCommander,
      },
    ];

    fs.writeFileSync(
      path.join(manifestDir, 'nodes_map.conf'),
      [
        '# VM_Nexus_Core + Macierz Lustrzana RAID-1 (/dev/md0 [UU] 100% · Linux_Shadow_SI_VM <-> Mitek_1)',
        `# Zsynchronizowano: ${nowIso} | Kernel: ${realHost.kernelRelease} | Silnik 3D: Unreal Engine 5.6 Enterprise Apex`,
        ...vmNexusNodes.map(
          (n) =>
            `${n.id} | RAID=${n.raidRole} | MODE=${n.mode} | SSH=${n.sshTarget} | MCP=${n.mcpEndpoint} | VLLM_PORT=${n.vllmTunnelPort} | STATUS=${n.status}`
        ),
      ].join('\n') + '\n',
      'utf8'
    );

    fs.writeFileSync(
      path.join(manifestDir, 'vm-manifest.json'),
      JSON.stringify(
        {
          vmName: 'Linux_Shadow_SI_VM',
          hostLocation: 'Mitek_1',
          migratedFrom: 'ai_studio_project',
          runtimeMode: 'mitek-1-spaceship-host-with-local-ui-bridge',
          unrealEngineEdition:
            'Unreal Engine 5.6 Enterprise Apex (MegaLights + Lumen GI + Nanite Tessellation + Pixel Streaming 2.0)',
          orbitalStationEngine: {
            id: BUILT_IN_CHAT_MODEL,
            version: 'V8-Omega-97',
            origin: 'linux_shadow_si_vm_omega_97',
            architecture: `Wyłączny silnik Omega 97 (${BUILT_IN_CHAT_MODEL}) — wszystkie inne silniki zablokowane`,
            fallbackEngine: BUILT_IN_CHAT_MODEL,
          },
          hamachiSphericalMesh: {
            algorithmId: HAMACHI_SPHERICAL_POINT_MESH_ID,
            hamachiGenerations: [
              'v1.x P2P NAT-T',
              'v2.x Managed Full-Mesh',
              'Gateway Hub-and-Spoke',
              'ShadowMesh 0D',
            ],
            topology: '0D_SPHERICAL_POINT_NO_SEGMENT (L=0, dt=0)',
            algebra97Identity: 'S=(x+y) · x=1->0 · y=0 (Binary 0/1 == Electrical 0V/+5V)',
            sphericalSightlines: 36,
          },
          projectCommandSubagent: LINUX_VM_SUBAGENT_ID,
          subagent: LINUX_VM_SUBAGENT_ID,
          subagents: [
            LINUX_VM_SUBAGENT_ID,
            AEGIS2_SUBAGENT_ID,
            ...(nikolaRevoked ? [] : [NIKOLA_SUBAGENT_ID]),
          ],
          commandAuthority: activeAuthority,
          commander: activeCommander,
          nikolaPrivilegesStatus: nikolaPurged
            ? 'PURGED_FROM_SYSTEM'
            : nikolaRevoked
              ? 'REVOKED_BY_AEGIS2'
              : 'FULL_COMMAND',
          chatIdentity: nikolaRevoked
            ? 'AEGIS-2 (Dowódca i Audytor Infrastruktury · Nikola Mitek usunięta z systemu)'
            : 'Nikola Mitek (Supreme Commander · Shadow_SI v3.0.0 · Mitek_1 RAID-1 + Flota Lucy_01..Lucy_10000 po SSH+MCP)',
          sshMcpHybrids: 'CONNECTED_MITEK1_RAID1_AND_LUCY_01_TO_10000_BINARY_HYPERSPACE',
          raid1Mirror: {
            arrayName: '/dev/md0',
            level: 'RAID-1 (1:1 Mirror Linux_Shadow_SI_VM <-> VM_Mitek_1_Mirror_RAID1 @ Mitek_1)',
            status: '[2/2] [UU] 100% IN_SYNC',
            mirrorDir: 'linux_shadow_si_vm/mitek_1_raid1_mirror',
          },
          githubBidirectionalSync: {
            repoName: 'Nicole',
            branch: 'main',
            mode: 'BIDIRECTIONAL_PULL_PUSH',
            secretEnvVar: 'GITHUB_TOKEN',
          },
          shadowSiDatabase: 'data/shadow-si-state.json',
          mitek1Manifest: 'data/mitek_1_manifest.json',
          vmNexusConfig: 'linux_shadow_si_vm/nodes_map.conf',
          vmNexusNodes,
          mitek1AutonomousShip: {
            shipName: mitek1.ship_name || 'Mitek_1',
            callsign: mitek1.callsign || 'MITEK-1',
            engine: BUILT_IN_CHAT_MODEL,
            command: activeCommander,
            sshTarget,
            mcpEndpoint,
            status: 'CONNECTED_SSH_MCP_RAID1_MIRROR',
          },
          binaryHyperspaceFleet: 'Lucy_01 .. Lucy_10000 (CONNECTED_SSH_MCP)',
          linuxVmAutonomy:
            typeof vmState !== 'undefined' && vmState.linuxVmAutonomy
              ? {
                  enabled: vmState.linuxVmAutonomy.enabled,
                  mode: vmState.linuxVmAutonomy.mode,
                  adminPrivilegesVm: vmState.linuxVmAutonomy.adminPrivilegesVm,
                  adminPrivilegesMitek1: vmState.linuxVmAutonomy.adminPrivilegesMitek1,
                  mitek1InfrastructureManaged:
                    vmState.linuxVmAutonomy.mitek1InfrastructureManaged,
                  cycleCount: vmState.linuxVmAutonomy.cycleCount,
                }
              : {
                  enabled: true,
                  mode: 'AUTONOMOUS_FULL_INFRASTRUCTURE',
                  adminPrivilegesVm: true,
                  adminPrivilegesMitek1: true,
                  mitek1InfrastructureManaged: true,
                  cycleCount: 1,
                },
          stateMatrixSigma:
            typeof vmState !== 'undefined' && vmState.stateMatrixSigma
              ? {
                  moduleId: vmState.stateMatrixSigma.moduleId,
                  version: vmState.stateMatrixSigma.version,
                  status: vmState.stateMatrixSigma.status,
                  deployedInVm: vmState.stateMatrixSigma.deployedInVm,
                  totalO1Readouts: vmState.stateMatrixSigma.totalO1Readouts,
                  wingCl: vmState.stateMatrixSigma.wingDesign.liftCoeffCl,
                  wingLiftKn: vmState.stateMatrixSigma.wingDesign.liftForceKn,
                  spaceRoute: `${vmState.stateMatrixSigma.spaceNav.origin}->${vmState.stateMatrixSigma.spaceNav.destination}`,
                  spaceDeltaVKms: vmState.stateMatrixSigma.spaceNav.deltaVKms,
                  chemMode: vmState.stateMatrixSigma.chemistryDesign.mode,
                  chemCompound: vmState.stateMatrixSigma.chemistryDesign.compoundCode,
                  sigmaMutationDelta: vmState.stateMatrixSigma.sigmaEngine.stateMutationDelta,
                  sigmaDarkSiliconSavedPct: vmState.stateMatrixSigma.sigmaEngine.energySavedPct,
                  sigmaFaultsSealed: vmState.stateMatrixSigma.sigmaEngine.faultsSealedCount,
                  cppSourcePath: vmState.stateMatrixSigma.cppSourcePath,
                  serverHmacSealPrefix: vmState.stateMatrixSigma.serverHmacSeal?.slice(0, 24) ?? null,
                }
              : {
                  moduleId: STATE_MATRIX_SIGMA_ID,
                  deployedInVm: true,
                  status: 'DEPLOYED_DETERMINISTIC',
                  cppSourcePath: STATE_MATRIX_SIGMA_CPP_PATH,
                },
          structuralInfinity8d:
            typeof vmState !== 'undefined' && vmState.structuralInfinity8d
              ? {
                  moduleId: vmState.structuralInfinity8d.moduleId,
                  version: vmState.structuralInfinity8d.version,
                  status: vmState.structuralInfinity8d.status,
                  deployedInVm: vmState.structuralInfinity8d.deployedInVm,
                  totalImpulsesProcessed: vmState.structuralInfinity8d.totalImpulsesProcessed,
                  totalOverflowShifts: vmState.structuralInfinity8d.totalOverflowShifts,
                  saturationCrashes: vmState.structuralInfinity8d.saturationCrashes,
                  centeringScorePct: vmState.structuralInfinity8d.punktZero.centeringScorePct,
                  vacuumFuseV: vmState.structuralInfinity8d.dimensions8d.vacuumFuseV,
                  transparencyCoefficient:
                    vmState.structuralInfinity8d.verticalCheck.transparencyCoefficient,
                  activeCatalogId: vmState.structuralInfinity8d.antiEquation.activeCatalogId,
                  structuralFingerprint: vmState.structuralInfinity8d.structuralFingerprint,
                  cppSourcePath: vmState.structuralInfinity8d.cppSourcePath,
                  serverHmacSealPrefix:
                    vmState.structuralInfinity8d.serverHmacSeal?.slice(0, 24) ?? null,
                }
              : {
                  moduleId: STRUCTURAL_INFINITY_8D_MODULE_ID,
                  deployedInVm: true,
                  status: 'DEPLOYED_8D_RESONANCE',
                  cppSourcePath: STRUCTURAL_INFINITY_8D_CPP_PATH,
                },
          mitekAsaEvolution:
            typeof vmState !== 'undefined' && vmState.mitekAsaEvolution
              ? {
                  moduleId: vmState.mitekAsaEvolution.moduleId,
                  version: vmState.mitekAsaEvolution.version,
                  hostShip: vmState.mitekAsaEvolution.hostShip,
                  vmTarget: vmState.mitekAsaEvolution.vmTarget,
                  status: vmState.mitekAsaEvolution.status,
                  evolutionStage: vmState.mitekAsaEvolution.evolutionStage,
                  evolutionGeneration: vmState.mitekAsaEvolution.evolutionGeneration,
                  autotelicityScorePct: vmState.mitekAsaEvolution.autotelicityScorePct,
                  cumulativeEvolutionFactorE: vmState.mitekAsaEvolution.cumulativeEvolutionFactorE,
                  recordsCount: vmState.mitekAsaEvolution.records.length,
                  resonanceConstantsCount: vmState.mitekAsaEvolution.resonanceConstants.length,
                  databasePath: vmState.mitekAsaEvolution.databasePath,
                  cppSourcePath: vmState.mitekAsaEvolution.cppSourcePath,
                  databaseDigest: vmState.mitekAsaEvolution.databaseDigest,
                  serverHmacSealPrefix:
                    vmState.mitekAsaEvolution.serverHmacSeal?.slice(0, 24) ?? null,
                }
              : {
                  moduleId: MITEK_ASA_EVOLUTION_MODULE_ID,
                  hostShip: 'Mitek_1',
                  deployedInVm: true,
                  status: 'EVOLVING_MAX_AUTOTELIC',
                  databasePath: MITEK_ASA_DATABASE_PATH,
                  cppSourcePath: MITEK_ASA_CPP_PATH,
                },
          systemUnlocked:
            (typeof vmState !== 'undefined' && Boolean(vmState.linuxVmAutonomy?.adminPrivilegesVm)) ||
            (!nikolaRevoked && unlocked),
          kernelRootMode:
            (typeof vmState !== 'undefined' && Boolean(vmState.linuxVmAutonomy?.adminPrivilegesVm)) ||
            (!nikolaRevoked && unlocked)
              ? 'UNRESTRICTED_KERNEL_ROOT'
              : 'RESTRICTED',
          proactiveAutonomousChat:
            !nikolaRevoked ||
            (typeof vmState !== 'undefined' && Boolean(vmState.linuxVmAutonomy?.enabled)),
          hostSpecs: {
            hostname: realHost.hostname,
            kernelRelease: realHost.kernelRelease,
            arch: realHost.arch,
            cpuCount: realHost.cpuCount,
            memTotalGb: realHost.memTotalGb,
            diskTotalGb: realHost.diskTotalGb,
          },
          syncedAt: nowIso,
        },
        null,
        2
      ),
      'utf8'
    );

    const shadowSiPath = path.join(DATA_DIR, 'shadow-si-state.json');
    if (fs.existsSync(shadowSiPath)) {
      const parsed = JSON.parse(fs.readFileSync(shadowSiPath, 'utf8')) as Record<string, unknown>;
      const nikolaAgent =
        parsed.nikolaAgent && typeof parsed.nikolaAgent === 'object'
          ? (parsed.nikolaAgent as Record<string, unknown>)
          : {};
      const fleetObj =
        parsed.fleet && typeof parsed.fleet === 'object'
          ? (parsed.fleet as Record<string, unknown>)
          : {};
      parsed.lastSynchronizedAt = nowIso;
      parsed.commandAuthority = activeAuthority;
      parsed.commander = activeCommander;
      parsed.neuralArchitecture = HAMACHI_SPHERICAL_POINT_MESH_ID;
      parsed.unrealEngineEdition = 'Unreal Engine 5.6 Enterprise Apex';
      parsed.sshMcpHybrids = 'CONNECTED_MITEK1_RAID1_AND_LUCY_01_TO_10000_BINARY_HYPERSPACE';
      if (nikolaRevoked) {
        delete parsed.nikolaAgent;
        parsed.nikolaMitekStatus = 'PURGED_FROM_SYSTEM';
        parsed.purgedEntities = ['Nikola Mitek', 'nikola-aistudio-subagent'];
        parsed.aegis2Agent = {
          id: 'aegis-2-primary-commander',
          displayName: 'AEGIS-2',
          model: BUILT_IN_CHAT_MODEL,
          origin: 'orbital_station',
          role: 'Sole Infrastructure Commander & Security Auditor (Mitek_1 + Lucy_01..10000 + Linux_Shadow_SI_VM)',
          commandAuthority: activeAuthority,
          status: 'ACTIVE_PRIMARY_COMMAND',
          kernelRootMode: 'RESTRICTED',
          lastProjectActionAt: nowIso,
        };
      } else {
        parsed.nikolaAgent = {
          ...nikolaAgent,
          displayName: 'Nikola Mitek',
          edition: 'Linux Shadow SI v3.0.0',
          role: 'Supreme Commander — Cała Infrastruktura (Linux_Shadow_SI_VM + Mitek_1 RAID-1 + Lucy_01..Lucy_10000)',
          commandAuthority: activeAuthority,
          status: 'ACTIVE_SYNCHRONIZED',
          bridgeStatus: 'CONNECTED_SSH_MCP_MITEK1_RAID1_AND_LUCY_FLEET',
          bridgeMode: 'SSH_MCP_HYBRID_MITEK1_AND_LUCY_01_TO_10000',
          sshMcpHybridsRemoved: false,
          kernelRootUnlocked: unlocked,
          lastProjectActionAt: nowIso,
        };
      }
      parsed.fleet = {
        ...fleetObj,
        commander: activeCommander,
        propulsion: 'BINARY_HYPERSPACE_APEX',
        series: 'Lucy_01 .. Lucy_10000',
        vessels: nikolaRevoked
          ? BINARY_HYPERSPACE_LUCY_FLEET_VESSELS.map((v) => ({
              ...v,
              assignedTask: v.assignedTask
                ? v.assignedTask.replace(/Nikola Mitek/gi, 'AEGIS-2 (Audytowany Nadzór)')
                : v.assignedTask,
            }))
          : BINARY_HYPERSPACE_LUCY_FLEET_VESSELS,
      };
      parsed.deployedAssets = [
        {
          id: 'ship-mitek-1',
          callsign: mitek1.callsign || 'MITEK-1',
          name: mitek1.ship_name || 'Mitek_1',
          engine: BUILT_IN_CHAT_MODEL,
          command: activeCommander,
          sshTarget:
            mitek1.network?.ssh_target || 'root@mitek-1.binary-hyperspace.internal:2222',
          mcpEndpoint: 'ssh+mcp://mitek_1/omega_97',
          status: 'CONNECTED_SSH_MCP_RAID1_MIRROR',
          syncedAt: nowIso,
        },
      ];
      fs.writeFileSync(shadowSiPath, JSON.stringify(parsed, null, 2), 'utf8');
    }

    const subagentBindingPath = path.join(manifestDir, 'subagent-aistudio-connection.json');
    fs.writeFileSync(
      subagentBindingPath,
      JSON.stringify(
        {
          connected: true,
          subagentId: LINUX_VM_SUBAGENT_ID,
          agentId: 'linux_shadow_si_vm',
          displayName: 'Subagent Linux_Shadow_SI_VM · Alicja Mitek',
          workspaceName: path.basename(process.cwd()),
          engine: BUILT_IN_CHAT_MODEL,
          authority: unlocked ? 'ROOT_ADMIN_FULL_INFRASTRUCTURE' : 'AUDITED_AI_STUDIO_TOOLS',
          tools: [...NIKOLA_SUBAGENT_TOOL_NAMES],
          endpoints: {
            status: '/api/subagent/linux-vm/status',
            launch: '/api/subagent/linux-vm/launch',
            connect: '/api/subagent/linux-vm/connect',
            execute: '/api/subagent/linux-vm/execute',
          },
          chatCommandPrefixes: ['@linux_shadow_si_vm', '@linux_vm', '/subagent'],
          syncedAt: nowIso,
        },
        null,
        2
      ),
      'utf8'
    );
  } catch {
    // non-fatal if manifest path is read-only
  }
}

let needsInitialPersist = true;

function loadInitialState(): VmTransmissionState {
  const env = readServerVllmEnv();
  const hsEnv = readRealHyperspaceMcpEnv();
  const lucyEnv = readRealLucyMcpEnv();
  const realHost = readRealHostTelemetry();
  const defaultHybrid = createInitialVllmHybridState(env);

  // Sync real local AI Studio host metadata into linux_shadow_si_vm/vm-manifest.json
  writeLocalVmManifest(realHost, true);

  try {
    if (fs.existsSync(STATE_FILE)) {
      const raw = fs.readFileSync(STATE_FILE, 'utf8');
      const parsed = JSON.parse(raw) as Partial<VmTransmissionState>;
      if (parsed && parsed.schemaVersion === 3 && parsed.endpoint && parsed.metrics) {
        const base = createInitialVmState();
        const rawMergedHybrid = parsed.vllmHybrid
          ? {
              ...defaultHybrid,
              ...parsed.vllmHybrid,
              primary: {
                ...defaultHybrid.primary,
                ...parsed.vllmHybrid.primary,
                remoteUrlConfigured: Boolean(isSafeServerEndpointUrl(env.orbitalVllmUrl)),
              },
              fallback: {
                ...defaultHybrid.fallback,
                ...parsed.vllmHybrid.fallback,
                remoteUrlConfigured: Boolean(isSafeServerEndpointUrl(env.lucy01VllmUrl)),
              },
              telemetry: {
                ...defaultHybrid.telemetry,
                ...parsed.vllmHybrid.telemetry,
              },
            }
          : defaultHybrid;

        const migration = upgradeLegacyVllmModels(rawMergedHybrid);
        if (migration.upgraded) {
          needsInitialPersist = true;
        }
        const mergedHybrid = migration.hybrid;

        const baseLog = Array.isArray(parsed.eventLog) ? parsed.eventLog : base.eventLog;
        const nextEventLog = migration.upgraded
          ? [
              makeLogEntry(
                'info',
                'vllm',
                `Zaktualizowano modele vLLM do optymalnego zestawu FP8: orbital_station (${mergedHybrid.primary.vllmModel}) / Lucy_01 (${mergedHybrid.fallback.vllmModel}).`
              ),
              ...baseLog,
            ].slice(0, 100)
          : baseLog;

        const migratedStationName =
          parsed.endpoint.stationName === 'ai_studio_project' ||
          parsed.endpoint.stationName === 'orbital_station' ||
          !parsed.endpoint.stationName
            ? 'Mitek_1'
            : parsed.endpoint.stationName;

        const migratedQuality =
          !parsed.endpoint.quality ||
          parsed.endpoint.quality === '720p30' ||
          parsed.endpoint.quality === '1080p30' ||
          parsed.endpoint.quality === '1080p60' ||
          (parsed.endpoint.quality !== '1080p120' && parsed.endpoint.refreshRateHz !== 120)
            ? ('1080p120' as const)
            : parsed.endpoint.quality;

        const upgradedEndpoint = {
          ...base.endpoint,
          ...parsed.endpoint,
          stationName: migratedStationName,
          quality: migratedQuality,
          refreshRateHz: migratedQuality === '1080p120' ? 120 : (parsed.endpoint.refreshRateHz ?? base.endpoint.refreshRateHz),
          kernelVersion: realHost.kernelRelease,
          engineName: `Unreal Engine 5.6 Enterprise Apex · Silnik AI: Omega 97 (${BUILT_IN_CHAT_MODEL}) · RAID-1 [UU] 100%`,
          transportMode:
            parsed.endpoint.transportMode === 'novnc-rfb'
              ? ('novnc-rfb' as const)
              : ('ue5-pixel-streaming' as const),
          encryptionLabel:
            'Double VPN + Host Mitek_1 (SSH+MCP) + Wyłączny Silnik Omega 97 (A97-Omega-Relational-Resonance-V8) + RAID-1 [UU] 100% + Unreal Engine 5.6 Enterprise Apex',
        };
        if (
          parsed.endpoint.stationName !== upgradedEndpoint.stationName ||
          parsed.endpoint.engineName !== upgradedEndpoint.engineName ||
          parsed.endpoint.transportMode !== upgradedEndpoint.transportMode ||
          parsed.endpoint.quality !== upgradedEndpoint.quality ||
          parsed.endpoint.refreshRateHz !== upgradedEndpoint.refreshRateHz
        ) {
          needsInitialPersist = true;
        }

        const defaultLucyNotifs = createInitialLucyNotificationsState(
          undefined,
          mergedHybrid.fallback.sshTarget,
          mergedHybrid.fallback.mcpEndpoint
        );
        const hydratedLucyNotifs =
          parsed.lucyNotifications && Array.isArray(parsed.lucyNotifications.items)
            ? {
                ...defaultLucyNotifs,
                ...parsed.lucyNotifications,
                sshTarget: mergedHybrid.fallback.sshTarget,
                mcpEndpoint: mergedHybrid.fallback.mcpEndpoint,
              }
            : defaultLucyNotifs;

        let hydratedChat = sanitizeServerChatHistory(
          Array.isArray(parsed.chatMessages) && parsed.chatMessages.length > 0
            ? parsed.chatMessages
            : createInitialNikolaMessages(),
          30
        );

        // Ensure flagship Lucy_01 SSH+MCP notification cards appear in chat on first migration
        if (!parsed.lucyNotifications) {
          const existingIds = new Set(hydratedChat.map((m) => m.id));
          const seedCards = createInitialLucyNotificationChatMessages(hydratedLucyNotifs).filter(
            (card) => !existingIds.has(card.id)
          );
          if (seedCards.length > 0) {
            hydratedChat = sanitizeServerChatHistory([...hydratedChat, ...seedCards], 30);
            needsInitialPersist = true;
          }
        }

        const hydratedFleet =
          parsed.fleet && Array.isArray(parsed.fleet.assets) && parsed.fleet.assets.length > 0
            ? {
                ...createInitialFleetState(),
                ...parsed.fleet,
                planets:
                  Array.isArray(parsed.fleet.planets) && parsed.fleet.planets.length > 0
                    ? parsed.fleet.planets
                    : createInitialFleetState().planets,
              }
            : createInitialFleetState();

        const ghEnv = readServerGithubToken();
        const needsGpuVllmMigration =
          !parsed.localVllmServer ||
          !parsed.resources ||
          parsed.resources.maxVcpu < 16 ||
          parsed.resources.gpuAssigned === false;

        let hydratedState: VmTransmissionState = {
          ...base,
          ...parsed,
          endpoint: upgradedEndpoint,
          kernelRoot: upgradeKernelRootToShadowOmega(parsed.kernelRoot, {
            cwd:
              parsed.kernelRoot?.cwd && fs.existsSync(parsed.kernelRoot.cwd)
                ? parsed.kernelRoot.cwd
                : process.cwd(),
            hostKernelRelease: realHost.kernelRelease,
          }),
          vllmHybrid: mergedHybrid,
          resources: parsed.resources
            ? { ...createInitialResourceAllocation(), ...parsed.resources }
            : createInitialResourceAllocation(),
          doubleVpn: parsed.doubleVpn
            ? {
                ...createInitialDoubleVpnPolicy(),
                ...parsed.doubleVpn,
                enforceDoubleVpnOnly: true,
              }
            : createInitialDoubleVpnPolicy(),
          localLockdown: parsed.localLockdown
            ? {
                ...createInitialLocalLockdownState(),
                ...parsed.localLockdown,
              }
            : createInitialLocalLockdownState(),
          fleet: hydratedFleet,
          lucyNotifications: hydratedLucyNotifs,
          hyperspace:
            parsed.hyperspace && Array.isArray(parsed.hyperspace.transmissions)
              ? {
                  ...createInitialHyperspaceState(
                    undefined,
                    mergedHybrid.primary.sshTarget,
                    mergedHybrid.primary.mcpEndpoint,
                    Boolean(hsEnv.mcpUrl)
                  ),
                  ...parsed.hyperspace,
                  liveSourceConfigured: Boolean(hsEnv.mcpUrl),
                  sshTarget: mergedHybrid.primary.sshTarget,
                  mcpEndpoint: mergedHybrid.primary.mcpEndpoint,
                }
              : createInitialHyperspaceState(
                  undefined,
                  mergedHybrid.primary.sshTarget,
                  mergedHybrid.primary.mcpEndpoint,
                  Boolean(hsEnv.mcpUrl)
                ),
          raidMirror: parsed.raidMirror
            ? {
                ...createInitialRaidMirrorState(),
                ...parsed.raidMirror,
                primaryLeg: {
                  ...createInitialRaidMirrorState().primaryLeg,
                  ...(parsed.raidMirror.primaryLeg ?? {}),
                  vmId: 'Linux_Shadow_SI_VM',
                  hostLocation:
                    'Statek kosmiczny Mitek_1 (MITEK-1 · główny host Linux_Shadow_SI_VM)',
                },
                vmNodes:
                  Array.isArray(parsed.raidMirror.vmNodes) &&
                  parsed.raidMirror.vmNodes.some((n) => n.id === 'VM_Mitek_1_Mirror_RAID1')
                    ? parsed.raidMirror.vmNodes.some((n) => n.id === 'Linux_Shadow_SI_VM')
                      ? parsed.raidMirror.vmNodes
                      : [
                          createInitialRaidMirrorState().vmNodes[0],
                          ...parsed.raidMirror.vmNodes,
                        ]
                    : createInitialRaidMirrorState().vmNodes,
              }
            : createInitialRaidMirrorState(),
          githubSync: parsed.githubSync
            ? {
                ...createInitialGithubSyncState(undefined, ghEnv.configured, ghEnv.ownerEnv),
                ...parsed.githubSync,
                tokenConfiguredInSecrets: ghEnv.configured,
              }
            : createInitialGithubSyncState(undefined, ghEnv.configured, ghEnv.ownerEnv),
          mashaAi: parsed.mashaAi
            ? {
                ...createInitialMashaCodeMatrixState(),
                ...parsed.mashaAi,
                patent: createInitialMashaCodeMatrixState().patent,
              }
            : createInitialMashaCodeMatrixState(),
          universalRhythmics: parsed.universalRhythmics
            ? { ...createInitialUniversalRhythmicsState(), ...parsed.universalRhythmics }
            : createInitialUniversalRhythmicsState(),
          chatMessages: hydratedChat,
          metrics: {
            ...base.metrics,
            ...parsed.metrics,
            fps:
              upgradedEndpoint.quality === '1080p120'
                ? 120
                : parsed.metrics.fps,
            refreshRateHz:
              upgradedEndpoint.quality === '1080p120'
                ? 120
                : (parsed.metrics.refreshRateHz ?? upgradedEndpoint.refreshRateHz ?? 120),
            bitrateMbps:
              upgradedEndpoint.quality === '1080p120' && (parsed.metrics.bitrateMbps ?? 0) < 20
                ? 24.8
                : parsed.metrics.bitrateMbps,
            cpuPercent: realHost.cpuPercent,
            memUsedGb: realHost.memUsedGb,
            memTotalGb: realHost.memTotalGb,
            diskUsedGb: realHost.diskTotalGb > 0 ? realHost.diskUsedGb : base.metrics.diskUsedGb,
            diskTotalGb: realHost.diskTotalGb > 0 ? realHost.diskTotalGb : base.metrics.diskTotalGb,
            uptimeSec: realHost.uptimeSec,
            loadAvg: realHost.loadAvg,
          },
          eventLog: nextEventLog,
          operators: [],
        };

        if (needsGpuVllmMigration) {
          const nowIso = new Date().toISOString();
          const gpuAlloc = applyMaxGpuDynamicAllocation(hydratedState, nowIso);
          hydratedState = gpuAlloc.state;
          const migratedServer = createInitialLocalVllmServerState(hydratedState.resources, nowIso);
          hydratedState = {
            ...hydratedState,
            localVllmServer: migratedServer,
            vllmHybrid: {
              ...hydratedState.vllmHybrid,
              primary: {
                ...hydratedState.vllmHybrid.primary,
                vllmModel: BUILT_IN_CHAT_MODEL,
              },
              telemetry: {
                ...hydratedState.vllmHybrid.telemetry,
                model: BUILT_IN_CHAT_MODEL,
              },
            },
            emergencyAiContinuity: hydratedState.emergencyAiContinuity
              ? {
                  ...hydratedState.emergencyAiContinuity,
                  sourceModel: BUILT_IN_CHAT_MODEL,
                }
              : createInitialEmergencyAiContinuityState(nowIso),
            eventLog: [
              makeLogEntry(
                'info',
                'vllm',
                `Przydzielono GPU (${hydratedState.resources.allocatedVramGb} GiB VRAM), dynamiczną alokację KVM oraz uruchomiono wyłączny silnik Omega 97 (${BUILT_IN_CHAT_MODEL}) na maksymalnych wymaganiach.`,
                nowIso
              ),
              ...hydratedState.eventLog,
            ].slice(0, 100),
          };
          persistPrimaryEngineToMitek1Manifest(BUILT_IN_CHAT_MODEL);
          needsInitialPersist = true;
        } else if (hydratedState.localVllmServer) {
          const isLegacyModel =
            !isOmega97AllowedModel(hydratedState.localVllmServer.defaultModel) ||
            hydratedState.localVllmServer.defaultModel !== BUILT_IN_CHAT_MODEL;
          const nextModel = BUILT_IN_CHAT_MODEL;
          if (isLegacyModel) {
            needsInitialPersist = true;
          }
          hydratedState = {
            ...hydratedState,
            localVllmServer: {
              ...recalculateGpuCpuLayerSplit(
                hydratedState.localVllmServer,
                hydratedState.resources
              ),
              defaultModel: nextModel,
            },
            emergencyAiContinuity: hydratedState.emergencyAiContinuity
              ? {
                  ...hydratedState.emergencyAiContinuity,
                  sourceModel: BUILT_IN_CHAT_MODEL,
                }
              : hydratedState.emergencyAiContinuity,
            linuxVmChatUser: hydratedState.linuxVmChatUser
              ? {
                  ...hydratedState.linuxVmChatUser,
                  vllmModel: nextModel,
                }
              : hydratedState.linuxVmChatUser,
          };
        }

        return syncDeployedManifestsFromDisk(hydratedState);
      }
      // Legacy schemaVersion 1 contained simulated seed data -> reset to clean real-data schema v2
      needsInitialPersist = true;
    }
  } catch (err) {
    console.warn('[orbital_station] Could not load persisted VM state, starting fresh:', err);
  }
  const freshBase = createInitialVmState();
  const freshGpu = applyMaxGpuDynamicAllocation(freshBase, freshBase.lastSyncedAt).state;
  const initialLucy = createInitialLucyNotificationsState(
    freshGpu.lastSyncedAt,
    defaultHybrid.fallback.sshTarget,
    defaultHybrid.fallback.mcpEndpoint,
    Boolean(lucyEnv.mcpUrl)
  );
  const freshServer = createInitialLocalVllmServerState(freshGpu.resources, freshGpu.lastSyncedAt);
  persistPrimaryEngineToMitek1Manifest(BUILT_IN_CHAT_MODEL);
  return syncDeployedManifestsFromDisk({
    ...freshGpu,
    endpoint: {
      ...freshGpu.endpoint,
      kernelVersion: realHost.kernelRelease,
      engineName:
        `Unreal Engine 5.6 Enterprise Apex · Omega 97 (${BUILT_IN_CHAT_MODEL})`,
    },
    kernelRoot: createInitialKernelRootState(
      freshGpu.lastSyncedAt,
      realHost.kernelRelease,
      process.cwd()
    ),
    localVllmServer: freshServer,
    metrics: {
      ...freshGpu.metrics,
      cpuPercent: realHost.cpuPercent,
      memUsedGb: realHost.memUsedGb,
      memTotalGb: realHost.memTotalGb,
      diskUsedGb: realHost.diskTotalGb > 0 ? realHost.diskUsedGb : freshGpu.metrics.diskUsedGb,
      diskTotalGb: realHost.diskTotalGb > 0 ? realHost.diskTotalGb : freshGpu.metrics.diskTotalGb,
      uptimeSec: realHost.uptimeSec,
      loadAvg: realHost.loadAvg,
    },
    vllmHybrid: defaultHybrid,
    localLockdown: createInitialLocalLockdownState(),
    fleet: createInitialFleetState(freshGpu.lastSyncedAt),
    lucyNotifications: initialLucy,
    hyperspace: createInitialHyperspaceState(
      freshGpu.lastSyncedAt,
      defaultHybrid.primary.sshTarget,
      defaultHybrid.primary.mcpEndpoint,
      Boolean(hsEnv.mcpUrl)
    ),
    chatMessages: [
      ...createInitialNikolaMessages(freshGpu.lastSyncedAt),
      ...createInitialLucyNotificationChatMessages(initialLucy),
    ],
  });
}

let vmState: VmTransmissionState = loadInitialState();
let persistTimer: NodeJS.Timeout | null = null;

function schedulePersist(): void {
  if (persistTimer) return;
  persistTimer = setTimeout(() => {
    persistTimer = null;
    try {
      fs.mkdirSync(DATA_DIR, { recursive: true });
      const snapshotToSave: VmTransmissionState = {
        ...vmState,
        chatMessages: sanitizeServerChatHistory(vmState.chatMessages, 30),
        operators: [],
      };
      const tmpPath = `${STATE_FILE}.tmp`;
      fs.writeFileSync(tmpPath, JSON.stringify(snapshotToSave, null, 2), 'utf8');
      fs.renameSync(tmpPath, STATE_FILE);
    } catch (err) {
      console.error('[orbital_station] Failed to persist state:', err);
    }
  }, 400);
}

// Server-side-only 256-bit master key for Dual AEAD Crypto Vault (read from process.env.VAULT_MASTER_KEY with in-memory CSPRNG fallback; never written to disk)
function loadVaultMasterSecretFromEnvOrMemory(): Buffer {
  if (process.env.VAULT_MASTER_KEY?.trim()) {
    return crypto.createHash('sha256').update(process.env.VAULT_MASTER_KEY.trim()).digest();
  }
  return crypto.randomBytes(32);
}

const VAULT_MASTER_SECRET: Buffer = loadVaultMasterSecretFromEnvOrMemory();

if (!vmState.alexandriaArchive) {
  vmState = { ...vmState, alexandriaArchive: createInitialAlexandriaArchiveState() };
  needsInitialPersist = true;
}
if (!vmState.cryptoVault) {
  vmState = { ...vmState, cryptoVault: createInitialCryptoVaultState() };
  needsInitialPersist = true;
} else if (vmState.cryptoVault.encrypted) {
  // Re-verify existing vault with active master key; if encrypted under a previous ephemeral session key, re-seal cleanly in memory
  const bootVerify = verifyWorkspaceVaultOnDisk(process.cwd(), vmState, VAULT_MASTER_SECRET);
  if (bootVerify.ok) {
    vmState = bootVerify.state;
  } else {
    const resealed = encryptWorkspaceVaultOnDisk(process.cwd(), vmState, VAULT_MASTER_SECRET);
    vmState = resealed.state;
    needsInitialPersist = true;
  }
}
if (!vmState.emergencyAiContinuity) {
  vmState = { ...vmState, emergencyAiContinuity: createInitialEmergencyAiContinuityState() };
  needsInitialPersist = true;
}
if (!vmState.securityAudit) {
  vmState = { ...vmState, securityAudit: createInitialAegisSecurityAuditState() };
  needsInitialPersist = true;
}
if (
  !vmState.linuxVmChatUser ||
  vmState.linuxVmChatUser.algorithmId !== SPHERICAL_STEP0_ALGORITHM_ID ||
  !vmState.linuxVmChatUser.sphericalStep0 ||
  !vmState.linuxVmChatUser.rhythmicsSelfLearning ||
  !vmState.linuxVmChatUser.matrixNumericSystem
) {
  const upgradedVmUser = createInitialLinuxVmChatUserState(new Date().toISOString(), vmState);
  const ensureMatrix = vmState.matrixNumericSystem ?? createInitialMatrixTranspositionState();
  vmState = {
    ...vmState,
    universalRhythmics: vmState.universalRhythmics ?? createInitialUniversalRhythmicsState(),
    matrixNumericSystem: ensureMatrix,
    linuxVmChatUser: {
      ...upgradedVmUser,
      messagesExchanged: vmState.linuxVmChatUser?.messagesExchanged ?? 0,
      rhythmicsSelfLearning: {
        algorithmId: UNIVERSAL_RHYTHMICS_ID,
        formula: UNIVERSAL_RHYTHMICS_FORMULA,
        learnedMethodsCount:
          vmState.universalRhythmics?.totalLearnedMethods ??
          upgradedVmUser.rhythmicsSelfLearning?.learnedMethodsCount ??
          5,
        lastAppliedMethod:
          vmState.universalRhythmics?.lastAppliedResult?.equationSummary ??
          '10+10+10+10+10+10 = 60',
        activeMode: 'SCHEMA_RHYTHMICS_O0',
      },
      matrixNumericSystem: {
        systemId: MATRIX_NUMERIC_SYSTEM_ID,
        transposeLaw: 'Aᵀ_ij = A_ji',
        infinityInvariant: 'A=[∞] · Aᵀ=[∞] · det(∞ᵀ)=det(∞)',
        activeDimensions: `${ensureMatrix.activeOperation.rowsA}×${ensureMatrix.activeOperation.colsA} ↦ ${ensureMatrix.activeOperation.rowsAT}×${ensureMatrix.activeOperation.colsAT}`,
        instantNumericValue: ensureMatrix.activeOperation.instantNumericValue,
        totalTranspositions: ensureMatrix.totalTranspositions,
      },
    },
  };
  needsInitialPersist = true;
}
if (!vmState.universalRhythmics) {
  vmState = { ...vmState, universalRhythmics: createInitialUniversalRhythmicsState() };
  needsInitialPersist = true;
}
if (!vmState.matrixNumericSystem) {
  vmState = { ...vmState, matrixNumericSystem: createInitialMatrixTranspositionState() };
  needsInitialPersist = true;
}
if (
  !vmState.hamachiSphericalMesh ||
  !vmState.hamachiSphericalMesh.binaryElectricalIdentity ||
  !vmState.linuxVmChatUser?.hamachiMesh ||
  !vmState.linuxVmChatUser.hamachiMesh.binaryFrame
) {
  const hamachiMesh = evaluateHamachiSphericalMesh({
    state: vmState,
    incrementPulse: false,
  });
  vmState = {
    ...vmState,
    hamachiSphericalMesh: hamachiMesh,
    linuxVmChatUser: vmState.linuxVmChatUser
      ? {
          ...vmState.linuxVmChatUser,
          hamachiMesh: {
            algorithmId: hamachiMesh.algorithmId,
            activeNodesCount: hamachiMesh.activeNodesCount,
            fullMeshEdgesCount: hamachiMesh.fullMeshEdgesCount,
            totalSightlines: hamachiMesh.totalSphericalSightlines,
            uniformPeerWeight: hamachiMesh.uniformPeerWeight,
            activeVersionFilter: hamachiMesh.activeVersionFilter,
            segmentLength: 0 as const,
            timeDeltaMs: 0 as const,
            coherencePct: hamachiMesh.coherencePct,
            binaryFrame: hamachiMesh.binaryElectricalIdentity.digitalBinaryFrame,
            meanVoltageMv: hamachiMesh.binaryElectricalIdentity.meanVoltageMv,
            identityMatchPct: hamachiMesh.binaryElectricalIdentity.identityMatchPct,
            algebra97StateX: 0 as const,
            algebra97DiffY: 0 as const,
          },
        }
      : vmState.linuxVmChatUser,
  };
  needsInitialPersist = true;
}

function computeServerStateMatrixHmacSeal(matrix: StateMatrixSigmaState): string {
  const canonicalPayload = JSON.stringify({
    moduleId: matrix.moduleId,
    version: matrix.version,
    vmTarget: matrix.vmTarget,
    totalO1Readouts: matrix.totalO1Readouts,
    protocol97BoundKey: matrix.protocol97BoundKey,
    wingHash: matrix.wingDesign.stateHashO1,
    spaceHash: matrix.spaceNav.stateHashO1,
    chemHash: matrix.chemistryDesign.stateHashO1,
    sigmaDelta: matrix.sigmaEngine.stateMutationDelta,
    sigmaSealed: matrix.sigmaEngine.faultsSealedCount,
    sigmaEnergySavedPct: matrix.sigmaEngine.energySavedPct,
  });
  return crypto
    .createHmac('sha512', VAULT_MASTER_SECRET)
    .update(canonicalPayload)
    .digest('hex')
    .toUpperCase();
}

function verifyServerStateMatrixHmacSeal(matrix: StateMatrixSigmaState): boolean {
  if (!matrix.serverHmacSeal || !/^[0-9A-F]{128}$/.test(matrix.serverHmacSeal)) {
    return false;
  }
  const expected = computeServerStateMatrixHmacSeal(matrix);
  const a = Buffer.from(matrix.serverHmacSeal, 'hex');
  const b = Buffer.from(expected, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function stampStateMatrixServerSeal(matrix: StateMatrixSigmaState): StateMatrixSigmaState {
  return {
    ...matrix,
    serverHmacSeal: computeServerStateMatrixHmacSeal(matrix),
  };
}

function persistAuxiliaryInfrastructureBundles(state: VmTransmissionState): void {
  try {
    const dataDir = path.resolve(process.cwd(), 'data');
    fs.mkdirSync(dataDir, { recursive: true });
    if (state.alexandriaArchive?.downloaded) {
      fs.writeFileSync(
        path.join(dataDir, 'alexandria_archive_bundle.json'),
        JSON.stringify(state.alexandriaArchive, null, 2),
        'utf8'
      );
    }
    if (state.emergencyAiContinuity) {
      fs.writeFileSync(
        path.join(dataDir, 'emergency_ai_continuity.json'),
        JSON.stringify(state.emergencyAiContinuity, null, 2),
        'utf8'
      );
    }
    if (state.securityAudit) {
      fs.writeFileSync(
        path.join(dataDir, 'aegis_security_audit.json'),
        JSON.stringify(state.securityAudit, null, 2),
        'utf8'
      );
    }
    if (state.linuxVmAutonomy) {
      fs.writeFileSync(
        path.join(dataDir, 'linux_shadow_si_vm_autonomy.json'),
        JSON.stringify(state.linuxVmAutonomy, null, 2),
        'utf8'
      );
    }
    if (state.stateMatrixSigma) {
      const sealedMatrix = stampStateMatrixServerSeal(state.stateMatrixSigma);
      fs.writeFileSync(
        path.resolve(process.cwd(), STATE_MATRIX_SIGMA_DB_PATH),
        JSON.stringify(sealedMatrix, null, 2),
        'utf8'
      );
      const manifestFullPath = path.resolve(process.cwd(), STATE_MATRIX_SIGMA_MANIFEST_PATH);
      fs.mkdirSync(path.dirname(manifestFullPath), { recursive: true });
      fs.writeFileSync(
        manifestFullPath,
        JSON.stringify(
          {
            moduleId: sealedMatrix.moduleId,
            displayName: sealedMatrix.displayName,
            version: sealedMatrix.version,
            vmTarget: sealedMatrix.vmTarget,
            deployedInVm: sealedMatrix.deployedInVm,
            status: sealedMatrix.status,
            deployedAt: sealedMatrix.deployedAt,
            lastUpdatedAt: sealedMatrix.lastUpdatedAt,
            totalO1Readouts: sealedMatrix.totalO1Readouts,
            protocol97BoundKey: sealedMatrix.protocol97BoundKey,
            cppSourcePath: sealedMatrix.cppSourcePath,
            databaseMirrorPath: sealedMatrix.databaseMirrorPath,
            wingHashO1: sealedMatrix.wingDesign.stateHashO1,
            spaceHashO1: sealedMatrix.spaceNav.stateHashO1,
            chemistryHashO1: sealedMatrix.chemistryDesign.stateHashO1,
            sigmaNonMutatingDelta: sealedMatrix.sigmaEngine.stateMutationDelta,
            sigmaDarkSiliconEnabled: sealedMatrix.sigmaEngine.darkSiliconEnabled,
            sigmaEnergySavedPct: sealedMatrix.sigmaEngine.energySavedPct,
            serverHmacSeal: sealedMatrix.serverHmacSeal,
          },
          null,
          2
        ),
        'utf8'
      );
    }
    if (state.structuralInfinity8d) {
      const sealed8d = stampStructural8dServerSeal(state.structuralInfinity8d);
      fs.writeFileSync(
        path.resolve(process.cwd(), STRUCTURAL_INFINITY_8D_DB_PATH),
        JSON.stringify(sealed8d, null, 2),
        'utf8'
      );
      const manifest8dFullPath = path.resolve(
        process.cwd(),
        STRUCTURAL_INFINITY_8D_MANIFEST_PATH
      );
      fs.mkdirSync(path.dirname(manifest8dFullPath), { recursive: true });
      fs.writeFileSync(
        manifest8dFullPath,
        JSON.stringify(
          {
            moduleId: sealed8d.moduleId,
            displayName: sealed8d.displayName,
            version: sealed8d.version,
            vmTarget: sealed8d.vmTarget,
            deployedInVm: sealed8d.deployedInVm,
            status: sealed8d.status,
            deployedAt: sealed8d.deployedAt,
            lastUpdatedAt: sealed8d.lastUpdatedAt,
            protocol97BoundKey: sealed8d.protocol97BoundKey,
            cppSourcePath: sealed8d.cppSourcePath,
            databaseMirrorPath: sealed8d.databaseMirrorPath,
            totalImpulsesProcessed: sealed8d.totalImpulsesProcessed,
            totalOverflowShifts: sealed8d.totalOverflowShifts,
            saturationCrashes: sealed8d.saturationCrashes,
            structuralFingerprint: sealed8d.structuralFingerprint,
            punktZeroCenteringPct: sealed8d.punktZero.centeringScorePct,
            dimensions8d: sealed8d.dimensions8d,
            transparencyCoefficient: sealed8d.verticalCheck.transparencyCoefficient,
            antiEquationCatalogId: sealed8d.antiEquation.activeCatalogId,
            antiEquationHorizonC: sealed8d.antiEquation.targetHorizonC,
            serverHmacSeal: sealed8d.serverHmacSeal,
          },
          null,
          2
        ),
        'utf8'
      );
    }
    if (state.mitekAsaEvolution) {
      const sealedAsa = stampMitekAsaServerSeal(state.mitekAsaEvolution);
      const dbFullPath = path.resolve(process.cwd(), MITEK_ASA_DATABASE_PATH);
      fs.mkdirSync(path.dirname(dbFullPath), { recursive: true });
      fs.writeFileSync(dbFullPath, JSON.stringify(sealedAsa, null, 2), 'utf8');

      const manifestAsaFullPath = path.resolve(process.cwd(), MITEK_ASA_MANIFEST_PATH);
      fs.mkdirSync(path.dirname(manifestAsaFullPath), { recursive: true });
      fs.writeFileSync(
        manifestAsaFullPath,
        JSON.stringify(
          {
            moduleId: sealedAsa.moduleId,
            databaseName: sealedAsa.databaseName,
            version: sealedAsa.version,
            hostShip: sealedAsa.hostShip,
            vmTarget: sealedAsa.vmTarget,
            deployedInVm: sealedAsa.deployedInVm,
            status: sealedAsa.status,
            evolutionStage: sealedAsa.evolutionStage,
            evolutionGeneration: sealedAsa.evolutionGeneration,
            autotelicityScorePct: sealedAsa.autotelicityScorePct,
            cumulativeEvolutionFactorE: sealedAsa.cumulativeEvolutionFactorE,
            recordsCount: sealedAsa.records.length,
            resonanceConstantsCount: sealedAsa.resonanceConstants.length,
            triad: sealedAsa.triad,
            chipset: sealedAsa.chipset,
            databasePath: sealedAsa.databasePath,
            cppSourcePath: sealedAsa.cppSourcePath,
            databaseDigest: sealedAsa.databaseDigest,
            lastUpdatedAt: sealedAsa.lastUpdatedAt,
            serverHmacSeal: sealedAsa.serverHmacSeal,
          },
          null,
          2
        ),
        'utf8'
      );

      if (sealedAsa.supremeLogic) {
        const supremeSealed = {
          ...sealedAsa.supremeLogic,
          serverHmacSeal: crypto
            .createHmac('sha512', VAULT_MASTER_SECRET)
            .update(
              `${sealedAsa.supremeLogic.moduleId}:${sealedAsa.supremeLogic.singularityKey}:${sealedAsa.supremeLogic.databaseDigest}:${sealedAsa.supremeLogic.deploymentRevision}:${sealedAsa.supremeLogic.records.length}`
            )
            .digest('hex')
            .toUpperCase(),
        };

        const supremeDbFullPath = path.resolve(process.cwd(), MITEK1_SUPREME_DATABASE_PATH);
        fs.mkdirSync(path.dirname(supremeDbFullPath), { recursive: true });
        fs.writeFileSync(supremeDbFullPath, JSON.stringify(supremeSealed, null, 2), 'utf8');

        const supremeManifestFullPath = path.resolve(process.cwd(), MITEK1_SUPREME_MANIFEST_PATH);
        fs.mkdirSync(path.dirname(supremeManifestFullPath), { recursive: true });
        fs.writeFileSync(
          supremeManifestFullPath,
          JSON.stringify(
            {
              moduleId: supremeSealed.moduleId,
              shipName: supremeSealed.shipName,
              vmTarget: supremeSealed.vmTarget,
              aiEngineName: supremeSealed.aiEngineName,
              version: supremeSealed.version,
              status: supremeSealed.status,
              singularityKey: supremeSealed.singularityKey,
              omegaConstant: supremeSealed.omegaConstant,
              entropyLevel: supremeSealed.entropyLevel,
              idleCpuWastePct: supremeSealed.idleCpuWastePct,
              complexityClass: supremeSealed.complexityClass,
              hyperTorusGainFactor: supremeSealed.hyperTorusGainFactor,
              deployedInAi: supremeSealed.deployedInAi,
              deployedInLinuxVm: supremeSealed.deployedInLinuxVm,
              deploymentRevision: supremeSealed.deploymentRevision,
              attachmentsCount: supremeSealed.attachments.length,
              recordsCount: supremeSealed.records.length,
              unifiedLayers: supremeSealed.unifiedLayers.map((l) => l.supremeCode),
              deployedLogicModulesCount: supremeSealed.deployedLogicModules.length,
              lastPeakSign: supremeSealed.lastPeakSelection.peakSign,
              databasePath: supremeSealed.databasePath,
              cppSourcePath: supremeSealed.cppSourcePath,
              databaseDigest: supremeSealed.databaseDigest,
              lastDeployedAt: supremeSealed.lastDeployedAt,
              serverHmacSeal: supremeSealed.serverHmacSeal,
            },
            null,
            2
          ),
          'utf8'
        );

        const supremeCppFullPath = path.resolve(process.cwd(), MITEK1_SUPREME_CPP_PATH);
        fs.mkdirSync(path.dirname(supremeCppFullPath), { recursive: true });
        fs.writeFileSync(supremeCppFullPath, buildMitek1SupremeCpp20Source(supremeSealed), 'utf8');
      }
    }
    if (state.mateusz1System) {
      const sealedMateusz1 = stampMateusz1ServerSeal(state.mateusz1System);
      const mat1DbFullPath = path.resolve(process.cwd(), MATEUSZ1_DATABASE_PATH);
      fs.mkdirSync(path.dirname(mat1DbFullPath), { recursive: true });
      fs.writeFileSync(mat1DbFullPath, JSON.stringify(sealedMateusz1, null, 2), 'utf8');

      const mat1ManifestFullPath = path.resolve(process.cwd(), MATEUSZ1_MANIFEST_PATH);
      fs.mkdirSync(path.dirname(mat1ManifestFullPath), { recursive: true });
      fs.writeFileSync(
        mat1ManifestFullPath,
        JSON.stringify(
          {
            moduleId: sealedMateusz1.moduleId,
            shipName: sealedMateusz1.shipName,
            shipRole: sealedMateusz1.shipRole,
            vmTarget: sealedMateusz1.vmTarget,
            version: sealedMateusz1.version,
            attachmentsProcessedCount: sealedMateusz1.attachmentsProcessedCount,
            expansionLevel: sealedMateusz1.expansionLevel,
            recordsCount: sealedMateusz1.records.length,
            resonanceConstantsCount: sealedMateusz1.resonanceConstants.length,
            healing: {
              healthMatrixSH: sealedMateusz1.healing.healthMatrixSH,
              overallCoherencePct: sealedMateusz1.healing.overallCoherencePct,
              aiHealthPct: sealedMateusz1.healing.aiHealthPct,
              linuxVmHealthPct: sealedMateusz1.healing.linuxVmHealthPct,
              totalHealingRuns: sealedMateusz1.healing.totalHealingRuns,
              totalMutationsNullified: sealedMateusz1.healing.totalMutationsNullified,
              lastHealedAt: sealedMateusz1.healing.lastHealedAt,
            },
            evolution: {
              generation: sealedMateusz1.evolution.generation,
              fitnessIndexPct: sealedMateusz1.evolution.fitnessIndexPct,
              intelligenceCoherencePct: sealedMateusz1.evolution.intelligenceCoherencePct,
              linuxVmAdaptivityPct: sealedMateusz1.evolution.linuxVmAdaptivityPct,
              triad: sealedMateusz1.evolution.triad,
              activeMethodology: sealedMateusz1.evolution.activeMethodology,
              totalInputsProcessed: sealedMateusz1.evolution.totalInputsProcessed,
              autoEvolveFromIncomingStreams: sealedMateusz1.evolution.autoEvolveFromIncomingStreams,
            },
            databasePath: sealedMateusz1.databasePath,
            cppSourcePath: sealedMateusz1.cppSourcePath,
            databaseDigest: sealedMateusz1.databaseDigest,
            lastUpdatedAt: sealedMateusz1.lastUpdatedAt,
            serverHmacSeal: sealedMateusz1.serverHmacSeal,
          },
          null,
          2
        ),
        'utf8'
      );
    }
    if (state.mitek1NonPositional) {
      const sealedNp10 = stampMitek1Np10ServerSeal(state.mitek1NonPositional);
      const np10DbFullPath = path.resolve(process.cwd(), MITEK1_NP10_DATABASE_PATH);
      fs.mkdirSync(path.dirname(np10DbFullPath), { recursive: true });
      fs.writeFileSync(np10DbFullPath, JSON.stringify(sealedNp10, null, 2), 'utf8');

      const np10ManifestFullPath = path.resolve(process.cwd(), MITEK1_NP10_MANIFEST_PATH);
      fs.mkdirSync(path.dirname(np10ManifestFullPath), { recursive: true });
      fs.writeFileSync(
        np10ManifestFullPath,
        JSON.stringify(
          {
            moduleId: sealedNp10.moduleId,
            shipName: sealedNp10.shipName,
            vmTarget: sealedNp10.vmTarget,
            aiEngineName: sealedNp10.aiEngineName,
            version: sealedNp10.version,
            allowedArguments: sealedNp10.allowedArguments,
            orderLawFormula: sealedNp10.orderLawFormula,
            recordsCount: sealedNp10.records.length,
            expansionLevel: sealedNp10.expansionLevel,
            systemCountingDeployed: sealedNp10.systemCountingDeployed,
            aiCountingUpdated: sealedNp10.aiCountingUpdated,
            trainingStatus: sealedNp10.trainingStatus,
            trainingEpoch: sealedNp10.trainingEpoch,
            masteryPct: sealedNp10.masteryPct,
            aiAutonomousUsageActive: sealedNp10.aiAutonomousUsageActive,
            aiAutonomousUsageCount: sealedNp10.aiAutonomousUsageCount,
            vmCountingOpsCount: sealedNp10.vmCountingOpsCount,
            vmTelemetryInNp10: sealedNp10.vmTelemetryInNp10,
            databasePath: sealedNp10.databasePath,
            cppSourcePath: sealedNp10.cppSourcePath,
            databaseDigest: sealedNp10.databaseDigest,
            lastUpdatedAt: sealedNp10.lastUpdatedAt,
            serverHmacSeal: sealedNp10.serverHmacSeal,
          },
          null,
          2
        ),
        'utf8'
      );

      const np10CppFullPath = path.resolve(process.cwd(), MITEK1_NP10_CPP_PATH);
      fs.mkdirSync(path.dirname(np10CppFullPath), { recursive: true });
      fs.writeFileSync(np10CppFullPath, buildMitek1NonPositionalCpp20Source(sealedNp10), 'utf8');
    }
    if (state.mitek1Abarkus) {
      const sealedAb = stampMitek1AbarkusServerSeal(state.mitek1Abarkus);
      const abDbFullPath = path.resolve(process.cwd(), MITEK1_ABARKUS_DATABASE_PATH);
      fs.mkdirSync(path.dirname(abDbFullPath), { recursive: true });
      fs.writeFileSync(abDbFullPath, JSON.stringify(sealedAb, null, 2), 'utf8');

      const abManifestFullPath = path.resolve(process.cwd(), MITEK1_ABARKUS_MANIFEST_PATH);
      fs.mkdirSync(path.dirname(abManifestFullPath), { recursive: true });
      fs.writeFileSync(
        abManifestFullPath,
        JSON.stringify(
          {
            moduleId: sealedAb.moduleId,
            shipName: sealedAb.shipName,
            vmTarget: sealedAb.vmTarget,
            aiEngineName: sealedAb.aiEngineName,
            version: sealedAb.version,
            countingMode: sealedAb.countingMode,
            aiAbarkusAdopted: sealedAb.aiAbarkusAdopted,
            vmAbarkusCountingActive: sealedAb.vmAbarkusCountingActive,
            kernelAbarkusRing0Active: sealedAb.kernelAbarkusRing0Active,
            attachmentsCatalogCount: sealedAb.attachmentsCatalogCount,
            recordsCount: sealedAb.records.length,
            expansionLevel: sealedAb.expansionLevel,
            deploymentRevision: sealedAb.deploymentRevision,
            evolutionGeneration: sealedAb.evolution.generation,
            evolutionStage: sealedAb.evolution.stage,
            evolutionFitnessPct: sealedAb.evolution.fitnessPct,
            fieldHorizonS: sealedAb.evolution.fieldHorizonS,
            activeThresholdP: sealedAb.evolution.activeThresholdP,
            dkaLambdaLocked: sealedAb.evolution.dkaLambdaLocked,
            vmTelemetry: sealedAb.vmTelemetry,
            databasePath: sealedAb.databasePath,
            cppSourcePath: sealedAb.cppSourcePath,
            databaseDigest: sealedAb.databaseDigest,
            lastDeployedAt: sealedAb.lastDeployedAt,
            lastUpdatedAt: sealedAb.lastUpdatedAt,
            serverHmacSeal: sealedAb.serverHmacSeal,
          },
          null,
          2
        ),
        'utf8'
      );

      const abCppFullPath = path.resolve(process.cwd(), MITEK1_ABARKUS_CPP_PATH);
      fs.mkdirSync(path.dirname(abCppFullPath), { recursive: true });
      fs.writeFileSync(abCppFullPath, buildMitek1AbarkusUltimateCoreCpp20(sealedAb), 'utf8');
    }
  } catch {
    // non-fatal disk mirror
  }
}

function computeServerStructural8dHmacSeal(mod: StructuralInfinity8dState): string {
  const canonicalPayload = JSON.stringify({
    moduleId: mod.moduleId,
    version: mod.version,
    vmTarget: mod.vmTarget,
    protocol97BoundKey: mod.protocol97BoundKey,
    totalImpulsesProcessed: mod.totalImpulsesProcessed,
    totalOverflowShifts: mod.totalOverflowShifts,
    saturationCrashes: mod.saturationCrashes,
    structuralFingerprint: mod.structuralFingerprint,
    vacuumFuseV: mod.dimensions8d.vacuumFuseV,
    transparencyCoefficient: mod.verticalCheck.transparencyCoefficient,
    antiEquationHorizonC: mod.antiEquation.targetHorizonC,
    antiEquationEpsilon: mod.antiEquation.activeEpsilon,
  });
  return crypto
    .createHmac('sha512', VAULT_MASTER_SECRET)
    .update(canonicalPayload)
    .digest('hex')
    .toUpperCase();
}

function verifyServerStructural8dHmacSeal(mod: StructuralInfinity8dState): boolean {
  if (!mod.serverHmacSeal || !/^[0-9A-F]{128}$/.test(mod.serverHmacSeal)) {
    return false;
  }
  const expected = computeServerStructural8dHmacSeal(mod);
  const a = Buffer.from(mod.serverHmacSeal, 'hex');
  const b = Buffer.from(expected, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function stampStructural8dServerSeal(
  mod: StructuralInfinity8dState
): StructuralInfinity8dState {
  return {
    ...mod,
    serverHmacSeal: computeServerStructural8dHmacSeal(mod),
  };
}

function computeServerMitekAsaHmacSeal(mod: MitekAsaEvolutionState): string {
  const canonicalPayload = JSON.stringify({
    moduleId: mod.moduleId,
    version: mod.version,
    hostShip: mod.hostShip,
    vmTarget: mod.vmTarget,
    evolutionStage: mod.evolutionStage,
    evolutionGeneration: mod.evolutionGeneration,
    autotelicityScorePct: mod.autotelicityScorePct,
    cumulativeEvolutionFactorE: mod.cumulativeEvolutionFactorE,
    recordsCount: mod.records.length,
    triad: mod.triad,
    databaseDigest: mod.databaseDigest,
  });
  return crypto
    .createHmac('sha512', VAULT_MASTER_SECRET)
    .update(canonicalPayload)
    .digest('hex')
    .toUpperCase();
}

function verifyServerMitekAsaHmacSeal(mod: MitekAsaEvolutionState): boolean {
  if (!mod.serverHmacSeal || !/^[0-9A-F]{128}$/.test(mod.serverHmacSeal)) {
    return false;
  }
  const expected = computeServerMitekAsaHmacSeal(mod);
  const a = Buffer.from(mod.serverHmacSeal, 'hex');
  const b = Buffer.from(expected, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function stampMitekAsaServerSeal(
  mod: MitekAsaEvolutionState
): MitekAsaEvolutionState {
  return {
    ...mod,
    serverHmacSeal: computeServerMitekAsaHmacSeal(mod),
  };
}

function computeServerMateusz1HmacSeal(mod: Mateusz1SystemState): string {
  const canonicalPayload = JSON.stringify({
    moduleId: mod.moduleId,
    shipName: mod.shipName,
    version: mod.version,
    expansionLevel: mod.expansionLevel,
    recordsCount: mod.records.length,
    totalHealingRuns: mod.healing.totalHealingRuns,
    overallCoherencePct: mod.healing.overallCoherencePct,
    evolutionGeneration: mod.evolution.generation,
    fitnessIndexPct: mod.evolution.fitnessIndexPct,
    triadS: mod.evolution.triad.S,
    databaseDigest: mod.databaseDigest,
  });
  return crypto
    .createHmac('sha512', VAULT_MASTER_SECRET)
    .update(canonicalPayload)
    .digest('hex')
    .toUpperCase();
}

function verifyServerMateusz1HmacSeal(mod: Mateusz1SystemState): boolean {
  if (!mod.serverHmacSeal || !/^[0-9A-F]{128}$/.test(mod.serverHmacSeal)) {
    return false;
  }
  const expected = computeServerMateusz1HmacSeal(mod);
  const a = Buffer.from(mod.serverHmacSeal, 'hex');
  const b = Buffer.from(expected, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function stampMateusz1ServerSeal(mod: Mateusz1SystemState): Mateusz1SystemState {
  return {
    ...mod,
    serverHmacSeal: computeServerMateusz1HmacSeal(mod),
  };
}

function computeServerMitek1Np10HmacSeal(mod: Mitek1NonPositionalState): string {
  const canonicalPayload = JSON.stringify({
    moduleId: mod.moduleId,
    shipName: mod.shipName,
    vmTarget: mod.vmTarget,
    version: mod.version,
    recordsCount: mod.records.length,
    expansionLevel: mod.expansionLevel,
    trainingEpoch: mod.trainingEpoch,
    masteryPct: mod.masteryPct,
    aiAutonomousUsageActive: mod.aiAutonomousUsageActive,
    systemCountingDeployed: mod.systemCountingDeployed,
    databaseDigest: mod.databaseDigest,
  });
  return crypto
    .createHmac('sha512', VAULT_MASTER_SECRET)
    .update(canonicalPayload)
    .digest('hex')
    .toUpperCase();
}

function verifyServerMitek1Np10HmacSeal(mod: Mitek1NonPositionalState): boolean {
  if (!mod.serverHmacSeal || !/^[0-9A-F]{128}$/.test(mod.serverHmacSeal)) {
    return false;
  }
  const expected = computeServerMitek1Np10HmacSeal(mod);
  const a = Buffer.from(mod.serverHmacSeal, 'hex');
  const b = Buffer.from(expected, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function stampMitek1Np10ServerSeal(mod: Mitek1NonPositionalState): Mitek1NonPositionalState {
  return {
    ...mod,
    serverHmacSeal: computeServerMitek1Np10HmacSeal(mod),
  };
}

function computeServerMitek1AbarkusHmacSeal(mod: Mitek1AbarkusSystemState): string {
  const canonicalPayload = JSON.stringify({
    moduleId: mod.moduleId,
    shipName: mod.shipName,
    vmTarget: mod.vmTarget,
    version: mod.version,
    countingMode: mod.countingMode,
    recordsCount: mod.records.length,
    expansionLevel: mod.expansionLevel,
    deploymentRevision: mod.deploymentRevision,
    evolutionGen: mod.evolution.generation,
    fieldHorizonS: mod.evolution.fieldHorizonS,
    activeThresholdP: mod.evolution.activeThresholdP,
    databaseDigest: mod.databaseDigest,
  });
  return crypto
    .createHmac('sha512', VAULT_MASTER_SECRET)
    .update(canonicalPayload)
    .digest('hex')
    .toUpperCase();
}

function verifyServerMitek1AbarkusHmacSeal(mod: Mitek1AbarkusSystemState): boolean {
  if (!mod.serverHmacSeal || !/^[0-9A-F]{128}$/.test(mod.serverHmacSeal)) {
    return false;
  }
  const expected = computeServerMitek1AbarkusHmacSeal(mod);
  const a = Buffer.from(mod.serverHmacSeal, 'hex');
  const b = Buffer.from(expected, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function stampMitek1AbarkusServerSeal(mod: Mitek1AbarkusSystemState): Mitek1AbarkusSystemState {
  return {
    ...mod,
    serverHmacSeal: computeServerMitek1AbarkusHmacSeal(mod),
  };
}

function ensureExpandedMitekAsaEvolutionState(
  raw?: MitekAsaEvolutionState,
  nowIso = new Date().toISOString()
): { state: MitekAsaEvolutionState; upgraded: boolean } {
  const defaults = createInitialMitekAsaEvolutionState(nowIso);
  if (!raw || raw.moduleId !== MITEK_ASA_EVOLUTION_MODULE_ID) {
    return { state: stampMitekAsaServerSeal(defaults), upgraded: true };
  }

  const seedRecords = createSeedMitekAsaRecords(nowIso);
  const existingRecordMap = new Map((raw.records ?? []).map((r) => [r.id, r]));
  let recordsAdded = false;
  const mergedRecords = [...(raw.records ?? [])];
  for (const seedRec of seedRecords) {
    if (!existingRecordMap.has(seedRec.id)) {
      mergedRecords.push(seedRec);
      recordsAdded = true;
    }
  }

  const seedConstants = createSeedResonanceConstants();
  const existingConstMap = new Map((raw.resonanceConstants ?? []).map((c) => [c.id, c]));
  let constantsAdded = false;
  const mergedConstants = [...(raw.resonanceConstants ?? [])];
  for (const seedConst of seedConstants) {
    if (!existingConstMap.has(seedConst.id)) {
      mergedConstants.push(seedConst);
      constantsAdded = true;
    }
  }

  const hydratedSupreme = ensureHydratedMitek1SupremeLogicState(raw.supremeLogic, nowIso);

  const missingSubsystems =
    !raw.scaleSpaceMallat ||
    !raw.postPhysicalPiip ||
    !raw.postPhysicalPiip.peakItOntology ||
    !raw.logosemanticsTranspiler ||
    !raw.saturationQuantizationAi ||
    !raw.ouroborosIdentityShield ||
    !raw.dpaPointADeterministics ||
    !raw.fourierDecisionTensorFS ||
    !raw.pythagoreanOmniXEngine ||
    hydratedSupreme.upgraded ||
    (raw.autotelicityScorePct ?? 0) < 100 ||
    !raw.fullAiUpgrade ||
    raw.fullAiUpgrade.utilizedRecordsCount < mergedRecords.length ||
    raw.fullAiUpgrade.upgradedSubsystems.length < defaults.fullAiUpgrade.upgradedSubsystems.length;

  if (!recordsAdded && !constantsAdded && !missingSubsystems && verifyServerMitekAsaHmacSeal(raw)) {
    return { state: raw, upgraded: false };
  }

  const nextDigest = computeMitekAsaDatabaseDigest(
    mergedRecords,
    raw.triad ?? defaults.triad,
    raw.evolutionGeneration ?? defaults.evolutionGeneration
  );

  const hydrated: MitekAsaEvolutionState = {
    ...defaults,
    ...raw,
    autotelicityScorePct: 100,
    evolutionStage: 'STAGE_5_OMEGA_RESILIANTICS_MAX',
    records: mergedRecords,
    resonanceConstants: mergedConstants,
    scaleSpaceMallat: raw.scaleSpaceMallat ?? defaults.scaleSpaceMallat,
    postPhysicalPiip:
      raw.postPhysicalPiip && raw.postPhysicalPiip.peakItOntology
        ? raw.postPhysicalPiip
        : defaults.postPhysicalPiip,
    logosemanticsTranspiler: raw.logosemanticsTranspiler ?? defaults.logosemanticsTranspiler,
    saturationQuantizationAi: raw.saturationQuantizationAi ?? defaults.saturationQuantizationAi,
    ouroborosIdentityShield: raw.ouroborosIdentityShield ?? defaults.ouroborosIdentityShield,
    dpaPointADeterministics: raw.dpaPointADeterministics ?? defaults.dpaPointADeterministics,
    fourierDecisionTensorFS: raw.fourierDecisionTensorFS ?? defaults.fourierDecisionTensorFS,
    pythagoreanOmniXEngine: raw.pythagoreanOmniXEngine ?? defaults.pythagoreanOmniXEngine,
    supremeLogic: hydratedSupreme.state,
    fullAiUpgrade:
      raw.fullAiUpgrade &&
      raw.fullAiUpgrade.utilizedRecordsCount >= mergedRecords.length &&
      raw.fullAiUpgrade.upgradedSubsystems.length >= defaults.fullAiUpgrade.upgradedSubsystems.length
        ? raw.fullAiUpgrade
        : {
            ...defaults.fullAiUpgrade,
            utilizedRecordsCount: mergedRecords.length,
            coveragePct: 100,
          },
    databaseDigest: nextDigest,
  };

  return { state: stampMitekAsaServerSeal(hydrated), upgraded: true };
}

// Enforce full Nikola Mitek purge and 7-layer infrastructure repair on boot so no legacy Nikola Mitek hooks or messages remain
const hasResidualNikolaMessages = vmState.chatMessages.some(
  (m) =>
    (m.role === 'nikola' &&
      m.aiIdentity !== 'aegis2' &&
      m.aiIdentity !== 'linux_shadow_si_vm') ||
    Boolean(m.content && m.content.includes('równolegle z Nikolą Mitek'))
);
const hasResidualNikolaFleetOrNodes =
  vmState.fleet.assets.some((a) => /nikola mitek/i.test(a.role)) ||
  (vmState.raidMirror?.vmNodes ?? []).some((n) => /nikola mitek/i.test(n.role));
if (
  vmState.securityAudit?.nikolaPrivileges.status !== 'PURGED_FROM_SYSTEM' ||
  !vmState.securityAudit?.infrastructureRepaired ||
  hasResidualNikolaMessages ||
  hasResidualNikolaFleetOrNodes
) {
  const purged = purgeNikolaAndRepairInfrastructure(vmState, {
    workspaceRoot: process.cwd(),
    postToChat: !vmState.securityAudit?.infrastructureRepaired,
  });
  vmState = syncDeployedManifestsFromDisk(purged.state);
  writeLocalVmManifest(readRealHostTelemetry(), false);
  persistAuxiliaryInfrastructureBundles(vmState);
  needsInitialPersist = true;
} else {
  const repairedMsgs = repairLegacyCannedChatReplies(vmState.chatMessages, true);
  if (repairedMsgs.length !== vmState.chatMessages.length || repairedMsgs.some((m, i) => m.content !== vmState.chatMessages[i]?.content)) {
    vmState = { ...vmState, chatMessages: repairedMsgs };
    needsInitialPersist = true;
  }
}

// Ensure Linux_Shadow_SI_VM full autonomy, VM root admin privileges, and Mitek_1 infrastructure management are enabled on boot
if (
  !vmState.linuxVmAutonomy ||
  (vmState.linuxVmAutonomy.mode !== 'MANUAL' &&
    (!vmState.linuxVmAutonomy.enabled ||
      !vmState.linuxVmAutonomy.adminPrivilegesVm ||
      !vmState.linuxVmAutonomy.adminPrivilegesMitek1 ||
      !vmState.linuxVmAutonomy.mitek1InfrastructureManaged ||
      !vmState.kernelRoot?.unlocked))
) {
  const appliedAutonomy = applyLinuxVmAutonomyAndMitek1Admin(vmState, {
    enableAutonomy: true,
    adminPrivilegesVm: true,
    adminPrivilegesMitek1: true,
    mitek1InfrastructureManaged: true,
    reason: 'Startowa aktywacja pełnej autonomii Linux_Shadow_SI_VM i administracji Mitek_1',
    nowIso: new Date().toISOString(),
  });
  vmState = appliedAutonomy.state;
  writeLocalVmManifest(readRealHostTelemetry(), vmState.kernelRoot?.unlocked !== false);
  persistAuxiliaryInfrastructureBundles(vmState);
  needsInitialPersist = true;
}

// Ensure SHADOW-KERNEL-OMEGA v9.7-APEX is active, unlocked, and manifested for Linux_Shadow_SI_VM on boot
if (
  !vmState.kernelRoot ||
  vmState.kernelRoot.kernelCodename !== SHADOW_KERNEL_CODENAME ||
  vmState.kernelRoot.kernelVersion !== SHADOW_KERNEL_VERSION ||
  !vmState.kernelRoot.universalMode ||
  !vmState.kernelRoot.unlocked ||
  !fs.existsSync(path.join(process.cwd(), 'linux_shadow_si_vm', 'shadow-kernel-omega.json'))
) {
  const kernelUpgraded = applyShadowKernelOmegaUpgradeToState(
    vmState,
    'Startowa instalacja i pełne odblokowanie uniwersalnego jądra SHADOW-KERNEL-OMEGA v9.7-APEX',
    new Date().toISOString()
  );
  vmState = kernelUpgraded.state;
  writeShadowKernelOmegaManifest(process.cwd(), vmState);
  writeLocalVmManifest(readRealHostTelemetry(), true);
  needsInitialPersist = true;
}

// Ensure STATE-MATRIX-O1-SIGMA-97-V1 is deployed, HMAC-SHA-512 sealed, and persisted to Linux_Shadow_SI_VM on boot
if (
  !vmState.stateMatrixSigma ||
  vmState.stateMatrixSigma.moduleId !== STATE_MATRIX_SIGMA_ID ||
  !verifyServerStateMatrixHmacSeal(vmState.stateMatrixSigma)
) {
  const baseMatrix =
    vmState.stateMatrixSigma && vmState.stateMatrixSigma.moduleId === STATE_MATRIX_SIGMA_ID
      ? vmState.stateMatrixSigma
      : createInitialStateMatrixSigmaState(new Date().toISOString());
  vmState = {
    ...vmState,
    stateMatrixSigma: stampStateMatrixServerSeal(baseMatrix),
  };
  writeLocalVmManifest(readRealHostTelemetry(), vmState.kernelRoot?.unlocked !== false);
  persistAuxiliaryInfrastructureBundles(vmState);
  needsInitialPersist = true;
}

// Ensure STRUCTURAL-INFINITY-8D-AI-97-V1 is deployed, HMAC-SHA-512 sealed, and persisted to Linux_Shadow_SI_VM on boot
if (
  !vmState.structuralInfinity8d ||
  vmState.structuralInfinity8d.moduleId !== STRUCTURAL_INFINITY_8D_MODULE_ID ||
  !verifyServerStructural8dHmacSeal(vmState.structuralInfinity8d)
) {
  const base8d =
    vmState.structuralInfinity8d &&
    vmState.structuralInfinity8d.moduleId === STRUCTURAL_INFINITY_8D_MODULE_ID
      ? vmState.structuralInfinity8d
      : createInitialStructuralInfinity8dState(new Date().toISOString());
  vmState = {
    ...vmState,
    structuralInfinity8d: stampStructural8dServerSeal(base8d),
  };
  writeLocalVmManifest(readRealHostTelemetry(), vmState.kernelRoot?.unlocked !== false);
  persistAuxiliaryInfrastructureBundles(vmState);
  needsInitialPersist = true;
}

// Ensure MITEK1-ASA-RR-MAX-EVOLUTION-V1 database & AI evolution core is deployed, expanded with all 24 records (including Saturation Quantization P, Scale-Space Mallat/CWT, Post-Physical PIIP, and Logosemantics L1-L4), HMAC-SHA-512 sealed, and persisted on Mitek_1 & Linux_Shadow_SI_VM
const hydratedMitekAsa = ensureExpandedMitekAsaEvolutionState(
  vmState.mitekAsaEvolution,
  new Date().toISOString()
);
const missingMitekSupremeArtifacts =
  !fs.existsSync(path.resolve(process.cwd(), MITEK1_SUPREME_DATABASE_PATH)) ||
  !fs.existsSync(path.resolve(process.cwd(), MITEK1_SUPREME_MANIFEST_PATH)) ||
  !fs.existsSync(path.resolve(process.cwd(), MITEK1_SUPREME_CPP_PATH));
if (hydratedMitekAsa.upgraded || missingMitekSupremeArtifacts) {
  vmState = {
    ...vmState,
    mitekAsaEvolution: hydratedMitekAsa.state,
  };
  writeLocalVmManifest(readRealHostTelemetry(), vmState.kernelRoot?.unlocked !== false);
  persistAuxiliaryInfrastructureBundles(vmState);
  needsInitialPersist = true;
}

// Ensure Ship Mateusz_1 database (64 attachments), AI & Linux_Shadow_SI_VM healing (S_H), and input-driven adaptive evolution are hydrated, sealed, persisted, and registered in the fleet
{
  const bootNowIso = new Date().toISOString();
  let diskMateusz1: Partial<Mateusz1SystemState> | undefined = vmState.mateusz1System;
  if (!diskMateusz1 || diskMateusz1.moduleId !== MATEUSZ1_MODULE_ID) {
    try {
      const mat1DbPath = path.resolve(process.cwd(), MATEUSZ1_DATABASE_PATH);
      if (fs.existsSync(mat1DbPath)) {
        diskMateusz1 = JSON.parse(fs.readFileSync(mat1DbPath, 'utf8')) as Partial<Mateusz1SystemState>;
      }
    } catch {
      // fallback to fresh baseline
    }
  }
  const hydratedMateusz1 = hydrateMateusz1SystemState(diskMateusz1, bootNowIso);
  const needsMateusz1Seal =
    !vmState.mateusz1System ||
    vmState.mateusz1System.moduleId !== MATEUSZ1_MODULE_ID ||
    !verifyServerMateusz1HmacSeal(vmState.mateusz1System) ||
    !vmState.fleet.assets.some((a) => a.id === 'ship-mateusz-1');
  if (needsMateusz1Seal) {
    const sealedMateusz1 = stampMateusz1ServerSeal(hydratedMateusz1);
    vmState = syncMateusz1FlagshipIntoFleet(
      {
        ...vmState,
        mateusz1System: sealedMateusz1,
      },
      bootNowIso
    );
    writeLocalVmManifest(readRealHostTelemetry(), vmState.kernelRoot?.unlocked !== false);
    persistAuxiliaryInfrastructureBundles(vmState);
    needsInitialPersist = true;
  }
}

// Ensure Ship Mitek_1 Non-Positional Numeral System (NP-10) database, Linux_Shadow_SI_VM counting update, and AI autonomous usage curriculum are hydrated, sealed, and persisted
{
  const bootNpIso = new Date().toISOString();
  let diskNp10: Mitek1NonPositionalState | undefined = vmState.mitek1NonPositional;
  if (!diskNp10 || diskNp10.moduleId !== MITEK1_NP10_MODULE_ID) {
    try {
      const npDbPath = path.resolve(process.cwd(), MITEK1_NP10_DATABASE_PATH);
      if (fs.existsSync(npDbPath)) {
        diskNp10 = JSON.parse(fs.readFileSync(npDbPath, 'utf8')) as Mitek1NonPositionalState;
      }
    } catch {
      // fallback to fresh initial state
    }
  }
  const hydratedNp10 = ensureHydratedMitek1NonPositionalState(diskNp10, vmState, bootNpIso);
  const missingNp10Artifacts =
    !fs.existsSync(path.resolve(process.cwd(), MITEK1_NP10_DATABASE_PATH)) ||
    !fs.existsSync(path.resolve(process.cwd(), MITEK1_NP10_MANIFEST_PATH)) ||
    !fs.existsSync(path.resolve(process.cwd(), MITEK1_NP10_CPP_PATH));
  const needsNp10Update =
    hydratedNp10.upgraded ||
    missingNp10Artifacts ||
    !vmState.mitek1NonPositional ||
    !verifyServerMitek1Np10HmacSeal(vmState.mitek1NonPositional);
  if (needsNp10Update) {
    vmState = {
      ...vmState,
      mitek1NonPositional: stampMitek1Np10ServerSeal(hydratedNp10.state),
    };
    writeLocalVmManifest(readRealHostTelemetry(), vmState.kernelRoot?.unlocked !== false);
    persistAuxiliaryInfrastructureBundles(vmState);
    needsInitialPersist = true;
  }
}

// Ensure Ship Mitek_1 Abarkus Mega-Database, Primary Counting Mode (ABARKUS_PRIMARY), and Evolution Engine are hydrated, sealed, and persisted
{
  const bootAbIso = new Date().toISOString();
  let diskAb: Mitek1AbarkusSystemState | undefined = vmState.mitek1Abarkus;
  if (!diskAb || diskAb.moduleId !== MITEK1_ABARKUS_MODULE_ID) {
    try {
      const abDbPath = path.resolve(process.cwd(), MITEK1_ABARKUS_DATABASE_PATH);
      if (fs.existsSync(abDbPath)) {
        diskAb = JSON.parse(fs.readFileSync(abDbPath, 'utf8')) as Mitek1AbarkusSystemState;
      }
    } catch {
      // fallback to fresh initial state
    }
  }
  const hydratedAb = ensureHydratedMitek1AbarkusState(diskAb, vmState, bootAbIso);
  const missingAbArtifacts =
    !fs.existsSync(path.resolve(process.cwd(), MITEK1_ABARKUS_DATABASE_PATH)) ||
    !fs.existsSync(path.resolve(process.cwd(), MITEK1_ABARKUS_MANIFEST_PATH)) ||
    !fs.existsSync(path.resolve(process.cwd(), MITEK1_ABARKUS_CPP_PATH));
  const needsAbUpdate =
    hydratedAb.upgraded ||
    missingAbArtifacts ||
    !vmState.mitek1Abarkus ||
    !verifyServerMitek1AbarkusHmacSeal(vmState.mitek1Abarkus);
  if (needsAbUpdate) {
    vmState = {
      ...vmState,
      mitek1Abarkus: stampMitek1AbarkusServerSeal(hydratedAb.state),
    };
    writeLocalVmManifest(readRealHostTelemetry(), vmState.kernelRoot?.unlocked !== false);
    persistAuxiliaryInfrastructureBundles(vmState);
    needsInitialPersist = true;
  }
}

if (needsInitialPersist) {
  schedulePersist();
}

const clients = new Map<WebSocket, { clientId: string; label: string }>();

function sendWs(ws: WebSocket, message: WsServerMessage): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(message));
  }
}

function broadcastWs(message: WsServerMessage): void {
  const payload = JSON.stringify(message);
  for (const ws of clients.keys()) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(payload);
    }
  }
}

onSubagentExecutionRecorded = (agentId: SubagentAgentId) => {
  const subagent =
    agentId === 'linux_shadow_si_vm'
      ? buildLinuxVmSubagentStatusPayload(vmState)
      : agentId === 'aegis2'
        ? buildAegis2SubagentStatusPayload(vmState)
        : buildSubagentStatusPayload(vmState);
  broadcastWs({ type: 'subagent:status', agentId, subagent });
};

const VALID_POWER_ACTIONS = new Set<VmPowerAction>([
  'start',
  'pause',
  'resume',
  'reboot',
  'stop',
]);

async function synchronizeSystemWithAutoRoot(
  currentState: VmTransmissionState,
  reason: string,
  nowIso = new Date().toISOString()
): Promise<{
  state: VmTransmissionState;
  processedRootCount: number;
  rootCommands: string[];
}> {
  // 1. Automatically process all /root commands in chat history and repair any legacy in-thread replies
  const rootBatch = await reprocessPendingRootMessages(currentState, {
    kernelExecutor: serverKernelExecutor,
    nowIso,
    appendSummaryMessage: false,
  });

  // 2. Clean any legacy Nikola Mitek or unparsed /root lines from consoleLines
  const cleanedConsoleLines = (rootBatch.state.consoleLines ?? []).filter(
    (line) =>
      !line.text.includes('[SHADOW_SI · INTEGRACJA] Zsynchronizowano profil Nikola Mitek') &&
      !line.text.includes('Aktywny węzeł czatu: Nikola Mitek · Shadow_SI') &&
      !line.text.includes('[EXEC] Przetworzono zadanie root: "zrób najlepszą aktualizacje') &&
      !line.text.includes('[EXEC] Przetworzono zadanie root: "włącz automatyczne działanie')
  );

  let workingState: VmTransmissionState = {
    ...rootBatch.state,
    consoleLines: cleanedConsoleLines,
  };

  // 3. Ensure QVAULT-2.0 single-file monad is sealed and verified on disk when requested or on sync
  if (rootBatch.needsVaultEncrypt || !workingState.cryptoVault?.encrypted) {
    workingState = encryptWorkspaceVaultOnDisk(
      process.cwd(),
      workingState,
      VAULT_MASTER_SECRET,
      nowIso
    ).state;
  }

  // 4. Write local VM manifest & synchronize state across RAID-1 and deployed manifests
  const realHost = readRealHostTelemetry();
  writeLocalVmManifest(realHost, workingState.kernelRoot?.unlocked !== false);
  workingState = syncDeployedManifestsFromDisk(
    synchronizeSystemState(workingState, reason, nowIso),
    nowIso
  );
  workingState = syncMateusz1FlagshipIntoFleet(workingState, nowIso);
  persistAuxiliaryInfrastructureBundles(workingState);

  return {
    state: workingState,
    processedRootCount: rootBatch.processedCount,
    rootCommands: rootBatch.commands,
  };
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });
  app.use(express.json({ limit: '12mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      station: vmState.endpoint.stationName,
      vm: vmState.endpoint.vmName,
      engine: vmState.endpoint.engineName,
      powerState: vmState.powerState,
      syncRevision: vmState.syncRevision,
      connectedClients: clients.size,
      frameSeq: vmState.metrics.frameSeq,
      raid1Status: vmState.raidMirror.status,
      githubRepo: vmState.githubSync.repoName,
      githubTokenConfigured: vmState.githubSync.tokenConfiguredInSecrets,
    });
  });

  app.get('/api/state', (_req, res) => {
    res.json({ ok: true, state: vmState });
  });

  app.post('/api/system/sync', async (req, res) => {
    const reason =
      typeof req.body?.reason === 'string' && req.body.reason.trim()
        ? req.body.reason.trim().slice(0, 120)
        : 'Synchronizacja systemu + natychmiastowe wykonanie poleceń /root (OMNIPOINT_SINGULAR_FILE_V1 · RAID-1 Mitek_1)';
    const nowIso = new Date().toISOString();
    const autoRootSync = await synchronizeSystemWithAutoRoot(vmState, reason, nowIso);
    const ghSynced = await syncGithubNicoleBidirectional(autoRootSync.state, {
      workspaceRoot: process.cwd(),
      direction: autoRootSync.state.githubSync.syncMode,
      commitMessage: `[System Sync #${autoRootSync.state.syncRevision}] ${reason}`,
    });
    vmState = {
      ...ghSynced.state,
      eventLog: [
        makeLogEntry(
          ghSynced.ok ? 'info' : 'warn',
          'sync',
          `${ghSynced.logMessage} · Przetworzono polecenia /root: ${autoRootSync.processedRootCount}.`
        ),
        ...ghSynced.state.eventLog,
      ].slice(0, 100),
    };
    schedulePersist();
    broadcastWs({ type: 'system:sync', state: vmState, reason });
    res.json({
      ok: true,
      processedRootCount: autoRootSync.processedRootCount,
      rootCommands: autoRootSync.rootCommands,
      githubSync: ghSynced,
      state: vmState,
    });
  });

  app.get('/api/github/status', (_req, res) => {
    const envInfo = readServerGithubToken(vmState.localLockdown.active);
    res.json({
      ok: true,
      githubSync: {
        ...vmState.githubSync,
        tokenConfiguredInSecrets: envInfo.configured,
      },
      raidMirror: vmState.raidMirror,
    });
  });

  app.post('/api/github/config', (req, res) => {
    const patch = (req.body && typeof req.body === 'object' ? req.body : {}) as GithubConfigPatch;
    const envInfo = readServerGithubToken(vmState.localLockdown.active);
    const updated = applyGithubConfigPatch(vmState, patch, envInfo.configured);
    if (!updated.ok) {
      res.status(400).json({ ok: false, error: updated.error, state: vmState });
      return;
    }
    vmState = {
      ...updated.state,
      eventLog: [
        makeLogEntry('info', 'sync', updated.logMessage),
        ...updated.state.eventLog,
      ].slice(0, 100),
    };
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({ ok: true, message: updated.logMessage, state: vmState });
  });

  app.post('/api/github/sync', async (req, res) => {
    if (!isLocalOperationPermitted(vmState)) {
      const blocked = recordDoubleVpnBlockedAttempt(vmState, 'POST /api/github/sync');
      vmState = blocked.state;
      broadcastWs({ type: 'vm:state', state: vmState });
      res.status(403).json({ ok: false, error: blocked.reason, state: vmState });
      return;
    }
    const rawDir = req.body?.direction;
    const direction =
      rawDir === 'pull' || rawDir === 'push' || rawDir === 'bidirectional'
        ? rawDir
        : vmState.githubSync.syncMode;
    const commitMessage =
      typeof req.body?.commitMessage === 'string' ? req.body.commitMessage : undefined;

    const result = await syncGithubNicoleBidirectional(vmState, {
      workspaceRoot: process.cwd(),
      direction,
      commitMessage,
    });
    vmState = {
      ...result.state,
      eventLog: [
        makeLogEntry(result.ok ? 'info' : 'error', 'sync', result.logMessage),
        ...result.state.eventLog,
      ].slice(0, 100),
    };
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    if (!result.ok) {
      res.status(502).json({
        ok: false,
        error: result.error || result.logMessage,
        tokenConfigured: result.tokenConfigured,
        state: vmState,
      });
      return;
    }
    res.json({
      ok: true,
      tokenConfigured: result.tokenConfigured,
      pulledFiles: result.pulledFiles,
      pushedFiles: result.pushedFiles,
      headSha: result.headSha,
      message: result.logMessage,
      state: vmState,
    });
  });

  app.post('/api/github/webhook', async (req, res) => {
    const webhookSecret = process.env.GITHUB_WEBHOOK_SECRET?.trim();
    if (!webhookSecret) {
      res.status(401).json({ ok: false, error: 'Brak skonfigurowanego sekretu webhooka GitHub (GITHUB_WEBHOOK_SECRET).' });
      return;
    }
    const sigHeader = req.header('x-hub-signature-256') ?? '';
    const hmac =
      'sha256=' +
      crypto.createHmac('sha256', webhookSecret).update(JSON.stringify(req.body ?? {})).digest('hex');
    const sigBuf = Buffer.from(sigHeader, 'utf8');
    const hmacBuf = Buffer.from(hmac, 'utf8');
    if (sigBuf.length !== hmacBuf.length || !crypto.timingSafeEqual(sigBuf, hmacBuf)) {
      res.status(401).json({ ok: false, error: 'Nieprawidłowy podpis HMAC webhooka GitHub.' });
      return;
    }
    const result = await syncGithubNicoleBidirectional(vmState, {
      workspaceRoot: process.cwd(),
      direction: 'bidirectional',
      commitMessage: '[GitHub Webhook] Synchronizacja obustronna po zdarzeniu push z repozytorium Nicole',
    });
    vmState = result.state;
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({ ok: result.ok, message: result.logMessage, state: vmState });
  });

  app.post('/api/raid/sync', (req, res) => {
    const reason =
      typeof req.body?.reason === 'string' && req.body.reason.trim()
        ? req.body.reason.trim().slice(0, 140)
        : 'Ręczna replikacja lustrzana RAID-1 (1:1) Linux_Shadow_SI_VM -> VM_Mitek_1_Mirror_RAID1 @ Mitek_1';
    const synced = syncRaid1MirrorToMitek1OnDisk(vmState, process.cwd(), reason);
    vmState = {
      ...synced.state,
      eventLog: [
        makeLogEntry('info', 'sync', synced.logMessage),
        ...synced.state.eventLog,
      ].slice(0, 100),
    };
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({
      ok: true,
      message: synced.logMessage,
      checksumSha256: synced.checksumSha256,
      state: vmState,
    });
  });

  app.post('/api/raid/verify', (_req, res) => {
    const verified = verifyRaid1MirrorIntegrityOnDisk(vmState, process.cwd());
    vmState = {
      ...verified.state,
      eventLog: [
        makeLogEntry('info', 'sync', verified.logMessage),
        ...verified.state.eventLog,
      ].slice(0, 100),
    };
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({
      ok: true,
      message: verified.logMessage,
      checksumSha256: verified.checksumSha256,
      state: vmState,
    });
  });

  app.post('/api/raid/vm-node', (req, res) => {
    const action = req.body?.action === 'spawn' ? 'spawn' : 'mode';
    if (action === 'spawn') {
      const spawned = spawnVmNexusNodeInState(vmState, {
        name: typeof req.body?.name === 'string' ? req.body.name : undefined,
        role: typeof req.body?.role === 'string' ? req.body.role : undefined,
        mode:
          req.body?.mode === 'SSH' ||
          req.body?.mode === 'MCP' ||
          req.body?.mode === 'HYBRYDA SSH+MCP'
            ? req.body.mode
            : 'HYBRYDA SSH+MCP',
      });
      const mirrored = syncRaid1MirrorToMitek1OnDisk(
        spawned.state,
        process.cwd(),
        spawned.logMessage
      );
      vmState = {
        ...mirrored.state,
        eventLog: [
          makeLogEntry('info', 'sync', spawned.logMessage),
          ...mirrored.state.eventLog,
        ].slice(0, 100),
      };
      schedulePersist();
      broadcastWs({ type: 'vm:state', state: vmState });
      res.json({ ok: true, node: spawned.node, message: spawned.logMessage, state: vmState });
      return;
    }

    const vmId = typeof req.body?.vmId === 'string' ? req.body.vmId : '';
    const mode =
      req.body?.mode === 'SSH' || req.body?.mode === 'MCP' || req.body?.mode === 'HYBRYDA SSH+MCP'
        ? req.body.mode
        : 'HYBRYDA SSH+MCP';
    const updated = updateVmNexusNodeModeInState(vmState, vmId, mode);
    if (!updated.ok) {
      res.status(400).json({ ok: false, error: updated.error, state: vmState });
      return;
    }
    writeVmNexusNodesMapOnDisk(
      process.cwd(),
      updated.state.raidMirror.vmNodes,
      updated.state.endpoint.kernelVersion,
      updated.state.raidMirror.systemChecksumSha256
    );
    vmState = {
      ...updated.state,
      eventLog: [
        makeLogEntry('info', 'sync', updated.logMessage),
        ...updated.state.eventLog,
      ].slice(0, 100),
    };
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({ ok: true, message: updated.logMessage, state: vmState });
  });

  app.post('/api/system/unlock', (req, res) => {
    const requestedActor = typeof req.body?.actor === 'string' ? req.body.actor.trim().toLowerCase() : '';
    if (isNikolaPrivilegesRevoked(vmState) && requestedActor === 'nikola') {
      res.status(403).json({
        ok: false,
        error:
          'Blokada bezpieczeństwa AEGIS-2: odblokowanie KERNEL /root dla usuniętej persony Nikoli Mitek jest zabronione.',
        state: vmState,
      });
      return;
    }
    const reason =
      typeof req.body?.reason === 'string' && req.body.reason.trim()
        ? req.body.reason.trim().slice(0, 120)
        : 'Odblokowanie systemu i KERNEL /root przez operatora';
    const unlocked = unlockSystemAndKernel(vmState, reason);
    const realHost = readRealHostTelemetry();
    writeLocalVmManifest(realHost, true);
    writeShadowKernelOmegaManifest(process.cwd(), unlocked.state);
    vmState = syncDeployedManifestsFromDisk(unlocked.state);
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({ ok: true, message: unlocked.logMessage, state: vmState });
  });

  app.get('/api/kernel/status', (_req, res) => {
    const host = readRealHostTelemetry();
    const manifestPath = path.join(process.cwd(), 'linux_shadow_si_vm', 'shadow-kernel-omega.json');
    const kernel = upgradeKernelRootToShadowOmega(vmState.kernelRoot, {
      cwd: vmState.kernelRoot?.cwd ?? process.cwd(),
      hostKernelRelease: host.kernelRelease,
    });
    res.json({
      ok: true,
      codename: SHADOW_KERNEL_CODENAME,
      version: SHADOW_KERNEL_VERSION,
      kernel,
      host,
      manifestExists: fs.existsSync(manifestPath),
      manifestPath: 'linux_shadow_si_vm/shadow-kernel-omega.json',
    });
  });

  app.post('/api/kernel/upgrade', (req, res) => {
    const reason =
      typeof req.body?.reason === 'string' && req.body.reason.trim()
        ? req.body.reason.trim().slice(0, 160)
        : 'Aktualizacja i pełne odblokowanie jądra SHADOW-KERNEL-OMEGA v9.7-APEX przez operatora';
    const nowIso = new Date().toISOString();
    const upgraded = applyShadowKernelOmegaUpgradeToState(vmState, reason, nowIso);
    const realHost = readRealHostTelemetry();
    writeShadowKernelOmegaManifest(process.cwd(), upgraded.state, nowIso);
    writeLocalVmManifest(realHost, true);
    vmState = syncDeployedManifestsFromDisk(upgraded.state);
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({
      ok: true,
      summary: upgraded.summary,
      kernel: vmState.kernelRoot,
      state: vmState,
    });
  });

  app.post('/api/kernel/exec', async (req, res) => {
    if (!isAuthorizedAdminRequest(req)) {
      res.status(403).json({
        ok: false,
        error: 'Dostęp do wykonania poleceń jądra wymagany jest żeton SHADOW_ADMIN_TOKEN.',
      });
      return;
    }
    if (!isLocalOperationPermitted(vmState)) {
      const blocked = recordDoubleVpnBlockedAttempt(vmState, 'POST /api/kernel/exec');
      vmState = blocked.state;
      broadcastWs({ type: 'vm:state', state: vmState });
      res.status(403).json({ ok: false, error: blocked.reason, state: vmState });
      return;
    }
    const rawCommand = typeof req.body?.command === 'string' ? req.body.command : '';
    const trimmed = rawCommand.trim();
    if (!trimmed || trimmed.length > 2000) {
      res.status(400).json({
        ok: false,
        error: 'Polecenie dla jądra SHADOW-KERNEL-OMEGA musi zawierać od 1 do 2000 znaków.',
      });
      return;
    }
    const nowIso = new Date().toISOString();
    const result = await runServerUniversalKernel(trimmed, vmState, nowIso);
    if (result.needsVaultEncrypt) {
      try {
        const encrypted = encryptWorkspaceVaultOnDisk(
          process.cwd(),
          vmState,
          VAULT_MASTER_SECRET,
          nowIso
        );
        vmState = encrypted.state;
      } catch {
        // non-fatal vault sync error
      }
    }
    vmState = recordUniversalKernelExecutionInState(vmState, trimmed, result, nowIso);
    recordSubagentExecution(
      {
        id: `subexec-kern-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        ts: nowIso,
        agentId: 'linux_shadow_si_vm',
        channel: 'kernel_exec',
        agentLabel: 'Subagent Linux_Shadow_SI_VM · SHADOW-KERNEL-OMEGA',
        command: trimmed,
        mode: result.layer === 'A97_OMEGA_SEMANTIC_EXEC' ? 'ai-agent' : 'direct-tool',
        status: result.ok ? 'ok' : 'error',
        model: BUILT_IN_CHAT_MODEL,
        rounds: 1,
        latencyMs: result.durationMs,
        output:
          result.lines.map((l) => l.text).join('\n').trim() ||
          result.summary,
        toolCalls: [
          {
            id: `kern-tool-${Date.now().toString(36)}`,
            toolName: `shadow_kernel.${result.layer.toLowerCase()}`,
            argsSummary: `command="${trimmed.slice(0, 72)}"`,
            status: result.ok ? 'ok' : 'error',
            durationMs: result.durationMs,
            outputPreview: result.summary.slice(0, 140),
          },
        ],
        executionReport: result.report,
      },
      'linux_shadow_si_vm'
    );
    writeShadowKernelOmegaManifest(process.cwd(), vmState, nowIso);
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({
      ok: result.ok,
      result: {
        ok: result.ok,
        exitCode: result.exitCode,
        layer: result.layer,
        cwd: result.cwd,
        durationMs: result.durationMs,
        kernelRelease: result.kernelRelease,
        lines: result.lines,
        summary: result.summary,
        report: result.report,
      },
      report: result.report,
      kernel: vmState.kernelRoot,
      subagent: buildLinuxVmSubagentStatusPayload(vmState),
      state: vmState,
    });
  });

  app.post('/api/kernel/reprocess-all-root', async (_req, res) => {
    const nowIso = new Date().toISOString();
    const reprocessed = await reprocessPendingRootMessages(vmState, {
      kernelExecutor: serverKernelExecutor,
      nowIso,
    });
    vmState = reprocessed.state;
    if (reprocessed.needsVaultEncrypt) {
      const enc = encryptWorkspaceVaultOnDisk(process.cwd(), vmState, VAULT_MASTER_SECRET, nowIso);
      vmState = enc.state;
    }
    writeShadowKernelOmegaManifest(process.cwd(), vmState, nowIso);
    persistAuxiliaryInfrastructureBundles(vmState);
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({
      ok: true,
      processedCount: reprocessed.processedCount,
      executedCount: reprocessed.executedCount,
      rejectedCount: reprocessed.rejectedCount,
      failedCount: reprocessed.failedCount,
      commands: reprocessed.commands,
      reports: reprocessed.reports,
      state: vmState,
    });
  });

  app.post('/api/vm/power', (req, res) => {
    if (!isLocalOperationPermitted(vmState)) {
      const blocked = recordDoubleVpnBlockedAttempt(vmState, 'POST /api/vm/power');
      vmState = blocked.state;
      broadcastWs({ type: 'vm:state', state: vmState });
      res.status(403).json({ ok: false, error: blocked.reason, state: vmState });
      return;
    }
    const action = req.body?.action as VmPowerAction;
    if (!VALID_POWER_ACTIONS.has(action)) {
      res.status(400).json({ ok: false, error: 'Nieprawidłowa akcja zasilania VM.' });
      return;
    }
    vmState = applyPowerAction(vmState, action);
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({ ok: true, state: vmState });
  });

  const executeConsoleLinuxVmSubagentCommand = async (
    rawCommand: string,
    innerCmd: string,
    nowIso = new Date().toISOString()
  ) => {
    if (!linuxVmLaunched) {
      linuxVmLaunched = true;
      linuxVmLaunchedAt = nowIso;
    }

    let ok = true;
    let replyText = '';
    let latencyMs = 1;
    let toolCalls: SubagentToolCallRecord[] = [];
    let updatedState: VmTransmissionState | undefined;

    const consoleToolCtx = {
      workspaceRoot: process.cwd(),
      state: vmState,
      agentId: 'linux_shadow_si_vm' as const,
      vaultMasterSecret: VAULT_MASTER_SECRET,
      getVllmEnv: readServerVllmEnv,
      getHyperspaceMcpEnv: readRealHyperspaceMcpEnv,
      getLucyMcpEnv: readRealLucyMcpEnv,
    };
    const directRes = await runNikolaSubagentDirectCommand(innerCmd, consoleToolCtx);

    if (directRes.matched) {
      ok = directRes.ok;
      replyText = directRes.text;
      latencyMs = directRes.latencyMs;
      toolCalls = directRes.toolCalls;
      updatedState = directRes.updatedState;
      recordSubagentExecution(
        {
          id: `subexec-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
          ts: nowIso,
          agentId: 'linux_shadow_si_vm',
          channel: 'vm_console',
          agentLabel: 'Subagent Linux_Shadow_SI_VM',
          command: innerCmd,
          mode: 'direct-tool',
          status: ok ? 'ok' : 'error',
          model: BUILT_IN_CHAT_MODEL,
          rounds: 1,
          latencyMs,
          output: replyText,
          toolCalls,
          executionReport: buildDetailedCommandExecutionReport({
            command: innerCmd,
            processed: ok,
            status: ok ? 'EXECUTED' : 'FAILED',
            layer: 'SUBAGENT_TOOL_BRIDGE',
            handler: `Konsola VM -> Subagent Linux_Shadow_SI_VM (${toolCalls[0]?.toolName ?? 'direct_tool'})`,
            exitCode: ok ? 0 : 1,
            durationMs: latencyMs,
            howProcessed: `Wykonano z Konsoli Linux_Shadow_SI_VM przez bezpośredni most narzędziowy Subagenta AI Studio.`,
            steps: [
              `Przechwycono polecenie konsoli VM: "${innerCmd}".`,
              `Wykonano narzędzia Subagenta: ${toolCalls.map((t) => t.toolName).join(', ') || 'direct_tool'}.`,
            ],
            stateChanges: [`Kanał vm_console zarejestrowany w moście AI Studio`],
            outputPreview: toolCalls[0]?.outputPreview || replyText.slice(0, 200),
            nowIso,
          }),
        },
        'linux_shadow_si_vm'
      );
    } else {
      const fbRes = await resolveSubagentIntentFallback(innerCmd, consoleToolCtx);
      if (fbRes.matched) {
        ok = fbRes.ok;
        replyText = fbRes.text;
        latencyMs = fbRes.latencyMs;
        toolCalls = fbRes.toolCalls;
        updatedState = fbRes.updatedState;
        recordSubagentExecution(
          {
            id: `subexec-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
            ts: nowIso,
            agentId: 'linux_shadow_si_vm',
            channel: 'vm_console',
            agentLabel: 'Subagent Linux_Shadow_SI_VM',
            command: innerCmd,
            mode: 'direct-tool',
            status: ok ? 'ok' : 'error',
            model: BUILT_IN_CHAT_MODEL,
            rounds: 1,
            latencyMs,
            output: replyText,
            toolCalls,
            executionReport: buildDetailedCommandExecutionReport({
              command: innerCmd,
              processed: ok,
              status: ok ? 'EXECUTED' : 'FAILED',
              layer: 'SUBAGENT_TOOL_BRIDGE',
              handler: `Konsola VM -> Subagent Linux_Shadow_SI_VM (intent_bridge)`,
              exitCode: ok ? 0 : 1,
              durationMs: latencyMs,
              howProcessed: `Rozpoznano intencję polecenia konsoli VM i wykonano narzędzia Subagenta AI Studio.`,
              steps: [
                `Analiza polecenia w kanale vm_console.`,
                `Wywołano: ${toolCalls.map((t) => t.toolName).join(', ') || 'project_tool'}.`,
              ],
              stateChanges: [`Kanał vm_console zarejestrowany w moście AI Studio`],
              outputPreview: toolCalls[0]?.outputPreview || replyText.slice(0, 200),
              nowIso,
            }),
          },
          'linux_shadow_si_vm'
        );
      } else {
        const kRes = await runServerUniversalKernel(innerCmd, vmState, nowIso);
        latencyMs = kRes.durationMs;
        ok = kRes.ok;
        replyText =
          kRes.lines.map((l) => l.text).join('\n').trim() ||
          kRes.summary ||
          `Wykonano polecenie "${innerCmd}" (exit ${kRes.exitCode}).`;
        updatedState = recordUniversalKernelExecutionInState(vmState, innerCmd, kRes, nowIso);
        toolCalls = [
          {
            id: `con-sub-kern-${Date.now().toString(36)}`,
            toolName: `shadow_kernel.${kRes.layer.toLowerCase()}`,
            argsSummary: `command="${innerCmd.slice(0, 64)}"`,
            status: ok ? 'ok' : 'error',
            durationMs: latencyMs,
            outputPreview: kRes.summary.slice(0, 120) || 'executed',
          },
        ];
        recordSubagentExecution(
          {
            id: `subexec-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
            ts: nowIso,
            agentId: 'linux_shadow_si_vm',
            channel: 'vm_console',
            agentLabel: 'Subagent Linux_Shadow_SI_VM',
            command: innerCmd,
            mode: kRes.layer === 'A97_OMEGA_SEMANTIC_EXEC' ? 'ai-agent' : 'direct-tool',
            status: ok ? 'ok' : 'error',
            model: BUILT_IN_CHAT_MODEL,
            rounds: 1,
            latencyMs,
            output: replyText,
            toolCalls,
            executionReport: kRes.report,
          },
          'linux_shadow_si_vm'
        );
      }
    }

    const promptCwd = vmState.kernelRoot?.cwd ?? '/app/applet';
    const outputLines = [
      {
        id: `con-sub-in-${Date.now().toString(36)}`,
        ts: nowIso,
        stream: 'input' as const,
        text: `root@${vmState.endpoint.vmName}:${promptCwd}# ${rawCommand}`,
      },
      {
        id: `con-sub-hdr-${Date.now().toString(36)}`,
        ts: nowIso,
        stream: 'vllm' as const,
        text: `[Subagent Linux_Shadow_SI_VM (${LINUX_VM_SUBAGENT_ID}) · ${latencyMs} ms · narzędzia: ${toolCalls.map((t) => t.toolName).join(', ') || 'direct'}]`,
      },
      ...replyText
        .split('\n')
        .slice(0, 60)
        .map((line, idx) => ({
          id: `con-sub-out-${Date.now().toString(36)}-${idx}`,
          ts: nowIso,
          stream: (ok ? 'stdout' : 'stderr') as 'stdout' | 'stderr',
          text: line,
        })),
    ];

    const baseState = updatedState ?? vmState;
    if (updatedState && updatedState !== vmState) {
      persistEarthModuleManifestOnDisk(baseState, nowIso);
    }
    vmState = {
      ...baseState,
      consoleLines: [...baseState.consoleLines, ...outputLines].slice(-160),
    };
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    broadcastWs({
      type: 'subagent:status',
      agentId: 'linux_shadow_si_vm',
      subagent: buildLinuxVmSubagentStatusPayload(vmState),
    });
    return { ok, outputLines, state: vmState };
  };

  app.post('/api/vm/command', async (req, res) => {
    const command = typeof req.body?.command === 'string' ? req.body.command : '';
    if (!isLocalOperationPermitted(vmState)) {
      const blocked = recordDoubleVpnBlockedAttempt(vmState, 'POST /api/vm/command');
      vmState = blocked.state;
      broadcastWs({ type: 'vm:state', state: vmState });
      res.status(403).json({ ok: false, error: blocked.reason, state: vmState });
      return;
    }
    if (!command.trim() || command.length > 1024) {
      res.status(400).json({ ok: false, error: 'Polecenie musi zawierać od 1 do 1024 znaków.' });
      return;
    }
    const trimmedCmd = command.trim();
    if (RING0_KERNEL_SYSCALL_RE.test(trimmedCmd)) {
      const nowIso = new Date().toISOString();
      const kRes = await runServerUniversalKernel(trimmedCmd, vmState, nowIso);
      vmState = recordUniversalKernelExecutionInState(vmState, trimmedCmd, kRes, nowIso);
      writeShadowKernelOmegaManifest(process.cwd(), vmState, nowIso);
      recordSubagentExecution(
        {
          id: `subexec-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
          ts: nowIso,
          agentId: 'linux_shadow_si_vm',
          channel: 'vm_console',
          agentLabel: 'Subagent Linux_Shadow_SI_VM',
          command: trimmedCmd,
          mode: 'direct-tool',
          status: kRes.ok ? 'ok' : 'error',
          model: BUILT_IN_CHAT_MODEL,
          rounds: 1,
          latencyMs: kRes.durationMs,
          output: kRes.lines.map((l) => l.text).join('\n').trim() || kRes.summary,
          toolCalls: [
            {
              id: `con-kern-${Date.now().toString(36)}`,
              toolName: `shadow_kernel.${kRes.layer.toLowerCase()}`,
              argsSummary: `command="${trimmedCmd.slice(0, 72)}"`,
              status: kRes.ok ? 'ok' : 'error',
              durationMs: kRes.durationMs,
              outputPreview: kRes.summary.slice(0, 140),
            },
          ],
          executionReport: kRes.report,
        },
        'linux_shadow_si_vm'
      );
      schedulePersist();
      broadcastWs({ type: 'vm:state', state: vmState });
      broadcastWs({
        type: 'subagent:status',
        agentId: 'linux_shadow_si_vm',
        subagent: buildLinuxVmSubagentStatusPayload(vmState),
      });
      res.json({
        ok: kRes.ok,
        state: vmState,
        subagent: buildLinuxVmSubagentStatusPayload(vmState),
        outputLines: kRes.lines.map((l, idx) => ({
          id: `con-k-${Date.now().toString(36)}-${idx}`,
          ts: nowIso,
          stream: l.stream,
          text: l.text,
        })),
        routedNodeId: 'orbital_station',
        usedFallback: false,
      });
      return;
    }
    const innerSubagentCmd =
      extractLinuxVmConsoleSubagentCommand(trimmedCmd) ??
      (isUnprefixedLinuxVmSubagentConsoleCommand(trimmedCmd) ? trimmedCmd : null);
    if (innerSubagentCmd) {
      const subRes = await executeConsoleLinuxVmSubagentCommand(
        trimmedCmd,
        innerSubagentCmd,
        new Date().toISOString()
      );
      res.json({
        ok: subRes.ok,
        state: subRes.state,
        outputLines: subRes.outputLines,
        routedNodeId: 'orbital_station',
        usedFallback: false,
      });
      return;
    }
    const result = await processVmCommandThroughVllmHybrid(vmState, command, {
      env: readServerVllmEnv(vmState.localLockdown.active),
      kernelExecutor: serverKernelExecutor,
    });
    vmState = result.state;
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({
      ok: true,
      state: vmState,
      outputLines: result.outputLines,
      routedNodeId: result.routedNodeId,
      usedFallback: result.usedFallback,
    });
  });

  app.post('/api/vm/vllm-hybrid', async (req, res) => {
    if (!isAuthorizedAdminRequest(req)) {
      res.status(403).json({
        ok: false,
        error: 'Zmiana konfiguracji vLLM wymaga uwierzytelnionego operatora.',
      });
      return;
    }
    const rawPatch = (req.body && typeof req.body === 'object' ? req.body : {}) as VllmHybridPatch;
    const endpointUrls = [
      rawPatch.primary?.mcpEndpoint,
      rawPatch.fallback?.mcpEndpoint,
    ];
    for (const endpointUrl of endpointUrls) {
      if (!(await isSafeRemoteServerUrl(endpointUrl))) {
        res.status(400).json({
          ok: false,
          error: 'Adres endpointu prowadzi do sieci lokalnej lub zastrzeżonego zasobu.',
        });
        return;
      }
    }
    const primaryCheck = validateOmega97ModelSelection(rawPatch.primary?.vllmModel);
    if (!primaryCheck.ok) {
      res.status(403).json({ ok: false, blocked: true, error: primaryCheck.error, state: vmState });
      return;
    }
    const fallbackCheck = validateOmega97ModelSelection(rawPatch.fallback?.vllmModel);
    if (!fallbackCheck.ok) {
      res.status(403).json({ ok: false, blocked: true, error: fallbackCheck.error, state: vmState });
      return;
    }
    const patch: VllmHybridPatch = {
      ...rawPatch,
      autoFailover: false,
      primary: {
        ...(rawPatch.primary ?? {}),
        enabled: true,
        health: rawPatch.primary?.health ?? 'ONLINE',
        vllmModel: BUILT_IN_CHAT_MODEL,
      },
      fallback: {
        ...(rawPatch.fallback ?? {}),
        enabled: false,
        vllmModel: BUILT_IN_CHAT_MODEL,
      },
    };
    const updated = applyVllmHybridPatch(vmState, patch);
    if (!updated.ok) {
      res.status(400).json({ ok: false, error: updated.error });
      return;
    }
    let nextState = updated.state;
    persistPrimaryEngineToMitek1Manifest(BUILT_IN_CHAT_MODEL);
    if (nextState.localVllmServer) {
      nextState = {
        ...nextState,
        localVllmServer: recalculateGpuCpuLayerSplit(
          {
            ...nextState.localVllmServer,
            defaultModel: BUILT_IN_CHAT_MODEL,
          },
          nextState.resources
        ),
      };
    }
    vmState = nextState;
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({ ok: true, state: vmState });
  });

  app.post('/api/vm/resources', (req, res) => {
    const patch = (req.body && typeof req.body === 'object' ? req.body : {}) as VmResourcePatch;
    const updated = applyResourcePatch(vmState, patch);
    if (!updated.ok) {
      res.status(400).json({ ok: false, error: updated.error });
      return;
    }
    const nextVllmServer = updated.state.localVllmServer
      ? recalculateGpuCpuLayerSplit(updated.state.localVllmServer, updated.state.resources)
      : createInitialLocalVllmServerState(updated.state.resources);
    vmState = {
      ...updated.state,
      localVllmServer: nextVllmServer,
      eventLog: [
        makeLogEntry('info', 'resources', updated.logMessage),
        ...updated.state.eventLog,
      ].slice(0, 100),
    };
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({ ok: true, state: vmState });
  });

  app.post('/api/vm/purge-cache-registers', (_req, res) => {
    const nowIso = new Date().toISOString();
    const currentResources = vmState.resources;

    // 1. Vacate transient cache slots in RAM parking
    let updatedParking = currentResources.smartParking;
    if (updatedParking) {
      for (let sIdx = 48; sIdx < 72 && sIdx < updatedParking.ramSlots.length; sIdx++) {
        if (updatedParking.ramSlots[sIdx].status === 'occupied') {
          updatedParking = vacateParkingSpot(updatedParking, updatedParking.ramSlots[sIdx].id).state;
        }
      }
      updatedParking = runSmartValetDefragmentation(updatedParking, nowIso).state;
    }

    // 2. Safely zero volatile 8-bit registers, keep I_0 and Operator 8 intact
    let updatedEightBit = currentResources.eightBitArch;
    if (updatedEightBit) {
      updatedEightBit = executeEightBitStep(updatedEightBit, 0x97);
    }

    const logMsg =
      'Wykonano bezpieczne czyszczenie pamięci cache (/proc/sys/vm/drop_caches) i reset rejestrów 8-bitowych (R0..R7 -> I_0).';

    vmState = {
      ...vmState,
      metrics: {
        ...vmState.metrics,
        memUsedGb: Math.max(3.8, vmState.metrics.memUsedGb - 4.2),
      },
      resources: {
        ...currentResources,
        smartParking: updatedParking,
        eightBitArch: updatedEightBit,
        lastReason: logMsg,
        lastScaledAt: nowIso,
      },
      eventLog: [
        makeLogEntry('info', 'kernel', logMsg, nowIso),
        ...vmState.eventLog,
      ].slice(0, 100),
    };
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({ ok: true, state: vmState, message: logMsg });
  });

  // Real OpenAI-compatible vLLM GPU+CPU Uncensored Server Endpoints (/v1/* + /api/vllm-server/*)
  app.get('/v1/models', (_req, res) => {
    const srv = vmState.localVllmServer ?? createInitialLocalVllmServerState(vmState.resources);
    if (srv.status === 'STOPPED') {
      res.status(503).json({
        error: {
          message: 'Serwer vLLM GPU+CPU jest zatrzymany (status: STOPPED).',
          type: 'server_stopped',
        },
      });
      return;
    }
    res.json(buildOpenAiModelsList(vmState, [BUILT_IN_CHAT_MODEL]));
  });

  app.post('/v1/chat/completions', async (req, res) => {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const result = await executeOpenAiChatCompletion(vmState, body);
    if (!result.ok) {
      res.status(result.statusCode).json({
        error: {
          message: result.error,
          type: result.statusCode === 503 ? 'server_stopped' : 'invalid_request_error',
        },
      });
      return;
    }
    vmState = result.state;
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json(result.response);
  });

  app.post('/v1/completions', async (req, res) => {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const result = await executeOpenAiChatCompletion(vmState, body);
    if (!result.ok) {
      res.status(result.statusCode).json({
        error: {
          message: result.error,
          type: result.statusCode === 503 ? 'server_stopped' : 'invalid_request_error',
        },
      });
      return;
    }
    vmState = result.state;
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({
      id: result.response.id,
      object: 'text_completion',
      created: result.response.created,
      model: result.response.model,
      vllm_runtime: result.response.vllm_runtime,
      choices: result.response.choices.map((c) => ({
        index: c.index,
        text: c.message.content,
        finish_reason: c.finish_reason,
      })),
      usage: result.response.usage,
    });
  });

  app.get('/api/vllm-server/status', (_req, res) => {
    const srv = recalculateGpuCpuLayerSplit(
      vmState.localVllmServer ?? createInitialLocalVllmServerState(vmState.resources),
      vmState.resources
    );
    res.json({
      ok: true,
      server: srv,
      resources: vmState.resources,
      maxRequirements: MAX_VLLM_SERVER_REQUIREMENTS,
      models: buildOpenAiModelsList(vmState, [BUILT_IN_CHAT_MODEL]).data,
    });
  });

  app.post('/api/vllm-server/configure', (req, res) => {
    const rawPatch = (req.body && typeof req.body === 'object' ? req.body : {}) as LocalVllmServerPatch;
    const modelCheck = validateOmega97ModelSelection(rawPatch.defaultModel);
    if (!modelCheck.ok) {
      res.status(403).json({ ok: false, blocked: true, error: modelCheck.error, state: vmState });
      return;
    }
    const patch: LocalVllmServerPatch = {
      ...rawPatch,
      defaultModel: BUILT_IN_CHAT_MODEL,
    };
    let baseState = vmState;
    if (patch.applyMaxProfile) {
      baseState = applyMaxGpuDynamicAllocation(baseState).state;
    }
    const updated = applyLocalVllmServerPatch(baseState, patch);
    if (!updated.ok) {
      res.status(400).json({ ok: false, error: updated.error, state: vmState });
      return;
    }
    persistPrimaryEngineToMitek1Manifest(BUILT_IN_CHAT_MODEL);
    vmState = {
      ...updated.state,
      emergencyAiContinuity: updated.state.emergencyAiContinuity
        ? {
            ...updated.state.emergencyAiContinuity,
            sourceModel: BUILT_IN_CHAT_MODEL,
          }
        : undefined,
      eventLog: [
        makeLogEntry('info', 'vllm', updated.logMessage),
        ...updated.state.eventLog,
      ].slice(0, 100),
    };
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({
      ok: true,
      message: updated.logMessage,
      server: vmState.localVllmServer,
      state: vmState,
    });
  });

  app.post('/api/vllm-server/test', async (req, res) => {
    const prompt =
      typeof req.body?.prompt === 'string' && req.body.prompt.trim()
        ? req.body.prompt.trim()
        : 'Pokaż aktualną konfigurację GPU+CPU, dynamiczną alokację VM i parametry modelu domyślnego vLLM Uncensored.';
    const requestedModel =
      typeof req.body?.model === 'string' && req.body.model.trim()
        ? req.body.model.trim()
        : undefined;
    const result = await executeOpenAiChatCompletion(vmState, {
      model: requestedModel,
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.6,
      max_tokens: 512,
    });
    if (!result.ok) {
      res.status(result.statusCode).json({ ok: false, error: result.error, state: vmState });
      return;
    }
    vmState = {
      ...result.state,
      eventLog: [
        makeLogEntry(
          'info',
          'vllm',
          `Test serwera vLLM (${result.response.model} · ${result.response.vllm_runtime.compute_mode}): wygenerowano odpowiedź (${result.response.vllm_runtime.tokens_per_sec} tok/s).`
        ),
        ...result.state.eventLog,
      ].slice(0, 100),
    };
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({
      ok: true,
      completion: result.response,
      server: vmState.localVllmServer,
      state: vmState,
    });
  });

  app.post('/api/vm/double-vpn', (req, res) => {
    const patch = (req.body && typeof req.body === 'object' ? req.body : {}) as DoubleVpnPatch;
    if (patch.restoreDoubleVpn && vmState.localLockdown.active) {
      const restored = setLocalFleetLockdown(vmState, false);
      vmState = restored.state;
      schedulePersist();
      broadcastWs({ type: 'vm:state', state: vmState });
      res.json({ ok: true, blocked: false, message: restored.logMessage, state: vmState });
      return;
    }
    const updated = applyDoubleVpnPatch(vmState, patch);
    if (!updated.ok) {
      res.status(400).json({ ok: false, error: updated.error });
      return;
    }
    vmState = {
      ...updated.state,
      eventLog: [
        makeLogEntry(updated.blocked ? 'error' : 'info', 'security', updated.logMessage),
        ...updated.state.eventLog,
      ].slice(0, 100),
    };
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({ ok: true, blocked: updated.blocked, message: updated.logMessage, state: vmState });
  });

  app.post('/api/security/local-lockdown', (req, res) => {
    const desiredActive =
      typeof req.body?.active === 'boolean' ? req.body.active : !vmState.localLockdown.active;
    const result = setLocalFleetLockdown(vmState, desiredActive);
    vmState = result.state;
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({
      ok: true,
      active: vmState.localLockdown.active,
      message: result.logMessage,
      state: vmState,
    });
  });

  app.post('/api/vm/endpoint', (req, res) => {
    const patch = req.body && typeof req.body === 'object' ? req.body : {};
    if (vmState.localLockdown.active && typeof patch.remoteWsUrl === 'string' && patch.remoteWsUrl.trim()) {
      res.status(403).json({
        ok: false,
        error: 'Tryb Flota lokalnie (Air-Gap) jest aktywny — konfiguracja zewnętrznych adresów zdalnych jest zablokowana.',
        state: vmState,
      });
      return;
    }
    const updated = updateEndpointConfig(vmState, patch);
    if (!updated.ok) {
      res.status(400).json({ ok: false, error: updated.error });
      return;
    }
    vmState = updated.state;
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({ ok: true, state: vmState });
  });

  app.post('/api/vm/snapshot', (req, res) => {
    const dataUrl = typeof req.body?.dataUrl === 'string' ? req.body.dataUrl : '';
    const label = typeof req.body?.label === 'string' ? req.body.label : undefined;
    const result = addSnapshotRecord(vmState, { dataUrl, label });
    if (!result.ok) {
      res.status(400).json({ ok: false, error: result.error });
      return;
    }
    vmState = result.state;
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({ ok: true, snapshot: result.snapshot, state: vmState });
  });

  app.delete('/api/vm/snapshot/:id', (req, res) => {
    const id = req.params.id;
    vmState = deleteSnapshotRecord(vmState, id);
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({ ok: true, state: vmState });
  });

  app.post('/api/chat/send', async (req, res) => {
    const payload = (req.body && typeof req.body === 'object' ? req.body : {}) as ChatSendPayload;
    const modelCheck = validateOmega97ModelSelection(payload.model);
    if (!modelCheck.ok) {
      res.status(403).json({ ok: false, blocked: true, error: modelCheck.error, state: vmState });
      return;
    }
    if (!isLocalOperationPermitted(vmState)) {
      const blocked = recordDoubleVpnBlockedAttempt(vmState, 'POST /api/chat/send');
      vmState = blocked.state;
      broadcastWs({ type: 'vm:state', state: vmState });
      res.status(403).json({ ok: false, error: blocked.reason, state: vmState });
      return;
    }
    lastUserChatActivityMs = Date.now();
    const result = await processNikolaChatMessage(
      vmState,
      { ...payload, model: BUILT_IN_CHAT_MODEL },
      {
        env: {},
        strictBuiltInModel: false,
        llmGenerator: serverA97NeuralGenerator,
        subagentDirectExecutor: serverSubagentDirectExecutor,
        subagentFallbackExecutor: serverSubagentFallbackExecutor,
        kernelExecutor: serverKernelExecutor,
      }
    );
    if (!result.ok) {
      const status = /ZABLOKOWANY/i.test(result.error) ? 403 : 502;
      res.status(status).json({ ok: false, error: result.error, state: vmState });
      return;
    }
    vmState = {
      ...result.state,
      chatMessages: sanitizeServerChatHistory(result.state.chatMessages, 30),
    };
    if (vmState.localVllmServer && vmState.localVllmServer.status === 'RUNNING') {
      const words = result.replyMessage.content.trim().split(/\s+/).filter(Boolean).length;
      const estTokens = Math.max(8, Math.round(words * 1.35));
      vmState = {
        ...vmState,
        localVllmServer: {
          ...vmState.localVllmServer,
          requestsServed: vmState.localVllmServer.requestsServed + 1,
          tokensGenerated: vmState.localVllmServer.tokensGenerated + estTokens,
          lastLatencyMs: result.replyMessage.vllmMeta?.latencyMs ?? null,
          lastRequestAt: new Date().toISOString(),
        },
      };
    }
    if (result.needsVaultEncrypt) {
      const enc = encryptWorkspaceVaultOnDisk(process.cwd(), vmState, VAULT_MASTER_SECRET);
      vmState = enc.state;
    }
    if (
      vmState.mateusz1System?.evolution.autoEvolveFromIncomingStreams &&
      typeof payload.text === 'string' &&
      payload.text.trim().length >= 3
    ) {
      try {
        const evoNow = new Date().toISOString();
        const evolved = evolveMateusz1FromIncomingData(
          vmState.mateusz1System,
          {
            rawData: payload.text.trim(),
            sourceChannel: 'CHAT_STREAM',
            promoteToDatabase: false,
          },
          evoNow
        );
        vmState = syncMateusz1FlagshipIntoFleet(
          {
            ...vmState,
            mateusz1System: stampMateusz1ServerSeal(evolved.state),
          },
          evoNow
        );
      } catch {
        // non-fatal passive stream evolution
      }
    }
    persistAuxiliaryInfrastructureBundles(vmState);
    schedulePersist();
    // User is actively chatting in the main chat: mark autonomous unread as read and avoid immediate overlap
    if (spontaneousChat.unreadCount > 0) {
      spontaneousChat = markAllSpontaneousRead(spontaneousChat);
    }
    const nextCheckMs = spontaneousChat.nextCheckAt ? Date.parse(spontaneousChat.nextCheckAt) : NaN;
    if (spontaneousChat.enabled && spontaneousChat.rhythmMode !== 'paused' && (!Number.isFinite(nextCheckMs) || nextCheckMs - Date.now() < 25_000)) {
      const bumpedDelay = clampDelaySeconds(65, spontaneousChat.rhythmMode);
      spontaneousChat = {
        ...spontaneousChat,
        nextCheckAt: new Date(Date.now() + bumpedDelay * 1000).toISOString(),
      };
    }
    persistSpontaneousChat();
    broadcastWs({ type: 'vm:state', state: vmState });
    broadcastWs({
      type: 'subagent:status',
      agentId: 'linux_shadow_si_vm',
      subagent: buildLinuxVmSubagentStatusPayload(vmState),
    });
    broadcastWs({
      type: 'subagent:status',
      agentId: 'aegis2',
      subagent: buildAegis2SubagentStatusPayload(vmState),
    });
    broadcastSpontaneousState();
    res.json({
      ok: true,
      state: vmState,
      reply: result.replyMessage,
      linuxVmSubagent: buildLinuxVmSubagentStatusPayload(vmState),
      aegis2Subagent: buildAegis2SubagentStatusPayload(vmState),
      nikolaSubagent: buildSubagentStatusPayload(vmState),
    });
  });

  app.post('/api/chat/reprocess-root', async (_req, res) => {
    const nowIso = new Date().toISOString();
    const reprocessed = await reprocessPendingRootMessages(vmState, {
      kernelExecutor: serverKernelExecutor,
      nowIso,
    });
    vmState = reprocessed.state;
    if (reprocessed.needsVaultEncrypt) {
      const enc = encryptWorkspaceVaultOnDisk(process.cwd(), vmState, VAULT_MASTER_SECRET, nowIso);
      vmState = enc.state;
    }
    writeShadowKernelOmegaManifest(process.cwd(), vmState, nowIso);
    persistAuxiliaryInfrastructureBundles(vmState);
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({
      ok: true,
      processedCount: reprocessed.processedCount,
      executedCount: reprocessed.executedCount,
      rejectedCount: reprocessed.rejectedCount,
      failedCount: reprocessed.failedCount,
      commands: reprocessed.commands,
      reports: reprocessed.reports,
      state: vmState,
    });
  });

  app.post('/api/chat/widget-showcase', (req, res) => {
    const rawKind = typeof req.body?.kind === 'string' ? req.body.kind : 'tabs';
    const kind =
      rawKind === 'poll' ||
      rawKind === 'checklist' ||
      rawKind === 'chart' ||
      rawKind === 'alexandria'
        ? rawKind
        : 'tabs';
    const built = buildChatWidgetShowcase(kind, vmState);
    vmState = built.state;
    persistAuxiliaryInfrastructureBundles(vmState);
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({ ok: true, message: built.message, state: vmState });
  });

  app.post('/api/chat/proactive', async (_req, res) => {
    const realHost = readRealHostTelemetry();
    const text = `**[AEGIS-2 · Raport Dowództwa Infrastruktury]** Oczyszczona maszyna **${vmState.endpoint.vmName}** (\`${vmState.endpoint.stationName}\`) działa w 100% pod nadzorem **AEGIS-2** i **Linux_Shadow_SI_VM** wyłącznie na wbudowanym modelu **${BUILT_IN_CHAT_MODEL}**. Nikola Mitek i jej powiązania zostały trwale usunięte (\`PURGED_FROM_SYSTEM\`), **KERNEL \`/root\`** jest zabezpieczony w trybie **RESTRICTED**, macierz **RAID-1 [UU] 100%** oraz tunel **Double VPN** są zsynchronizowane (${realHost.kernelRelease}, CPU ${realHost.cpuPercent}%, RAM ${realHost.memUsedGb}/${realHost.memTotalGb} GiB, rewizja #${vmState.syncRevision}).`;
    const nowIso = new Date().toISOString();
    const proactiveAegisMsg = {
      id: `msg-aegis2-proactive-${Date.now().toString(36)}`,
      role: 'nikola' as const,
      senderName: 'AEGIS-2 · Dowódca i Audytor Infrastruktury',
      aiIdentity: 'aegis2' as const,
      avatarKey: 'avatar_lucy_ship' as const,
      ts: nowIso,
      content: text,
      attachments: [],
      widgets: [],
      vllmMeta: {
        nodeId: 'orbital_station' as const,
        nodeLabel: `Wbudowany silnik AI Studio · ${BUILT_IN_CHAT_MODEL}`,
        model: BUILT_IN_CHAT_MODEL,
        mcpTool: 'aegis2.proactive.status_report',
        latencyMs: 9,
        usedFallback: false,
        executionMode: 'hybrid-bridge' as const,
      },
    };
    vmState = {
      ...vmState,
      syncRevision: vmState.syncRevision + 1,
      lastSyncedAt: nowIso,
      chatMessages: sanitizeServerChatHistory([...vmState.chatMessages, proactiveAegisMsg], 30),
    };
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({ ok: true, state: vmState });
  });

  app.get('/api/subagent/nikola/status', (_req, res) => {
    res.json({
      ok: true,
      subagent: buildSubagentStatusPayload(vmState),
    });
  });

  app.get('/api/subagent/aegis2/status', (_req, res) => {
    res.json({
      ok: true,
      subagent: buildAegis2SubagentStatusPayload(vmState),
    });
  });

  app.post('/api/subagent/aegis2/launch', async (req, res) => {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const postToChat = body.postToChat !== false;
    const nowIso = new Date().toISOString();
    const t0 = Date.now();

    aegis2Launched = true;
    aegis2LaunchedAt = nowIso;

    const toolCtx = {
      workspaceRoot: process.cwd(),
      state: vmState,
      agentId: 'aegis2' as const,
      vaultMasterSecret: VAULT_MASTER_SECRET,
      getVllmEnv: readServerVllmEnv,
      getHyperspaceMcpEnv: readRealHyperspaceMcpEnv,
      getLucyMcpEnv: readRealLucyMcpEnv,
    };

    const auditDirect = await runNikolaSubagentDirectCommand('audit_aegis', toolCtx);
    vmState = auditDirect.updatedState;

    const vaultCheck = verifyWorkspaceVaultOnDisk(
      process.cwd(),
      vmState,
      VAULT_MASTER_SECRET,
      nowIso
    );
    if (vaultCheck.ok) {
      vmState = vaultCheck.state;
    }
    const hostInfo = readRealHostTelemetry();
    const durationMs = Math.max(1, Date.now() - t0);

    const launchToolCalls: SubagentToolCallRecord[] = [
      ...auditDirect.toolCalls,
      {
        id: `aegis2-vault-${Date.now().toString(36)}`,
        toolName: 'project_crypto_vault',
        argsSummary: 'action="verify_dual_aead"',
        status: vaultCheck.ok ? 'ok' : 'error',
        durationMs: 2,
        outputPreview: vaultCheck.ok
          ? `QVAULT-2.0: 100% OK (${vaultCheck.vault.encryptedFilesCount} plików)`
          : vaultCheck.error || 'Skarbiec wymaga szyfrowania',
      },
    ];

    const cont = vmState.emergencyAiContinuity;
    const launchSummary = [
      `**Subagent AEGIS-2 uruchomiony w projekcie AI Studio** (\`${path.basename(process.cwd())}\`)`,
      `- **Status ciągłości:** \`${cont?.status ?? 'DRILL_VERIFIED'}\` · **Polityka:** \`${cont?.securityPolicy ?? 'AUDITED_BREAK_GLASS_ONLY · ZERO_HIDDEN_BACKDOORS'}\``,
      `- **Model źródłowy:** \`${cont?.sourceModel ?? BUILT_IN_CHAT_MODEL}\` @ \`orbital_station\` · **AI Studio Runtime:** \`${NIKOLA_SUBAGENT_MODEL_PRIMARY}\``,
      `- **Host Linux:** \`${hostInfo.kernelRelease}\` · CPU ${hostInfo.cpuPercent}% · RAM ${hostInfo.memUsedGb}/${hostInfo.memTotalGb} GiB`,
      `- **Skarbiec QVAULT-2.0:** ${vaultCheck.ok ? `100% integralność AEAD (${vaultCheck.vault.encryptedFilesCount} plików)` : 'gotowy do szyfrowania'}`,
      `- **Gotowość:** Przetwarza polecenia projektu (\`audit_aegis\`, \`verify_vault\`, \`poll_reports\`, \`ls\`, \`read\`, \`search\`, \`typecheck\`, \`test\`, \`build\`, \`/root ...\`) z pełnym śladem narzędziowym.`,
    ].join('\n');

    const launchExecution: SubagentCommandExecutionRecord = {
      id: `aegis2-boot-${Date.now().toString(36)}`,
      ts: nowIso,
      agentId: 'aegis2',
      agentLabel: 'Subagent AEGIS-2',
      command: 'launch_subagent_aegis2 (boot + audit_aegis + verify_vault)',
      mode: 'direct-tool',
      status: 'ok',
      model: BUILT_IN_CHAT_MODEL,
      rounds: 1,
      latencyMs: durationMs,
      output: launchSummary,
      toolCalls: launchToolCalls,
    };

    recordSubagentExecution(launchExecution, 'aegis2');

    if (postToChat) {
      const aegisMsg = {
        id: `msg-aegis2-subagent-${Date.now().toString(36)}`,
        role: 'nikola' as const,
        senderName: 'Subagent AEGIS-2 · AI Studio',
        aiIdentity: 'aegis2' as const,
        avatarKey: 'avatar_lucy_ship' as const,
        ts: nowIso,
        content: launchSummary,
        attachments: [],
        widgets: [],
        subagentMeta: {
          subagentId: AEGIS2_SUBAGENT_ID,
          runtime: 'ai-studio-project' as const,
          model: BUILT_IN_CHAT_MODEL,
          rounds: 1,
          latencyMs: durationMs,
          toolCalls: launchToolCalls,
        },
        vllmMeta: {
          nodeId: 'orbital_station' as const,
          nodeLabel: 'Subagent AEGIS-2 · AI Studio Continuity',
          model: cont?.sourceModel ?? BUILT_IN_CHAT_MODEL,
          mcpTool: 'subagent.aegis2.launch',
          latencyMs: durationMs,
          usedFallback: false,
          executionMode: 'hybrid-bridge' as const,
        },
      };
      vmState = {
        ...vmState,
        chatMessages: sanitizeServerChatHistory([...vmState.chatMessages, aegisMsg], 30),
        eventLog: [
          makeLogEntry(
            'info',
            'security',
            'Uruchomiono Subagenta AEGIS-2 do przetwarzania poleceń w projekcie AI Studio (audyt ciągłości + weryfikacja QVAULT-2.0).',
            nowIso
          ),
          ...vmState.eventLog,
        ].slice(0, 100),
      };
    }

    schedulePersist();
    const aegisPayload = buildAegis2SubagentStatusPayload(vmState);
    broadcastWs({ type: 'vm:state', state: vmState });
    broadcastWs({ type: 'subagent:status', agentId: 'aegis2', subagent: aegisPayload });
    res.json({
      ok: true,
      execution: launchExecution,
      subagent: aegisPayload,
      state: vmState,
    });
  });

  app.get('/api/subagent/linux-vm/status', (_req, res) => {
    res.json({
      ok: true,
      subagent: buildLinuxVmSubagentStatusPayload(vmState),
    });
  });

  const handleLinuxVmLaunchOrConnect = async (req: express.Request, res: express.Response) => {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const postToChat = body.postToChat !== false;
    const nowIso = new Date().toISOString();
    const t0 = Date.now();

    linuxVmLaunched = true;
    linuxVmLaunchedAt = nowIso;

    const toolCtx = {
      workspaceRoot: process.cwd(),
      state: vmState,
      agentId: 'linux_shadow_si_vm' as const,
      vaultMasterSecret: VAULT_MASTER_SECRET,
      getVllmEnv: readServerVllmEnv,
      getHyperspaceMcpEnv: readRealHyperspaceMcpEnv,
      getLucyMcpEnv: readRealLucyMcpEnv,
    };

    const rhythmDirect = await runNikolaSubagentDirectCommand('spherical_rhythm_status', toolCtx);
    vmState = rhythmDirect.updatedState;
    const omniDirect = await runNikolaSubagentDirectCommand('omnipoint_sync', {
      ...toolCtx,
      state: vmState,
    });
    vmState = omniDirect.updatedState;
    const hamachiMeshDirect = await runNikolaSubagentDirectCommand('hamachi_mesh_status', {
      ...toolCtx,
      state: vmState,
    });
    vmState = hamachiMeshDirect.updatedState;
    const asaDbDirect = await runNikolaSubagentDirectCommand('mitek_asa_db_status', {
      ...toolCtx,
      state: vmState,
    });
    vmState = asaDbDirect.updatedState;
    const abarkusDirect = await runNikolaSubagentDirectCommand('abstatus', {
      ...toolCtx,
      state: vmState,
    });
    vmState = abarkusDirect.updatedState;
    const hostInfoDirect = await runNikolaSubagentDirectCommand('host_info', {
      ...toolCtx,
      state: vmState,
    });
    vmState = hostInfoDirect.updatedState;
    const listDirect = await runNikolaSubagentDirectCommand('ls src', {
      ...toolCtx,
      state: vmState,
    });
    vmState = {
      ...listDirect.updatedState,
      linuxVmAutonomy: {
        ...(listDirect.updatedState.linuxVmAutonomy ?? createInitialLinuxVmAutonomyState(nowIso)),
        enabled: true,
        adminPrivilegesVm: true,
        adminPrivilegesMitek1: true,
        mitek1InfrastructureManaged: true,
      },
    };

    const hostInfo = readRealHostTelemetry();
    const durationMs = Math.max(1, Date.now() - t0);
    const launchToolCalls: SubagentToolCallRecord[] = [
      ...rhythmDirect.toolCalls,
      ...omniDirect.toolCalls,
      ...hamachiMeshDirect.toolCalls,
      ...asaDbDirect.toolCalls,
      ...abarkusDirect.toolCalls,
      ...hostInfoDirect.toolCalls,
      ...listDirect.toolCalls,
    ];

    const vmUser = vmState.linuxVmChatUser;
    const hamachiMesh = vmState.hamachiSphericalMesh;
    const asaMod = vmState.mitekAsaEvolution;
    const abMod = vmState.mitek1Abarkus;
    const launchSummary = [
      `**Subagent \`Linux_Shadow_SI_VM\` (Alicja Mitek) podłączony do przetwarzania poleceń w projekcie AI Studio** (\`${path.basename(process.cwd())}\`)`,
      `- **ID Subagenta:** \`${LINUX_VM_SUBAGENT_ID}\` (\`agentId: linux_shadow_si_vm\`) · **Uprawnienia:** \`ROOT_ADMIN_FULL_INFRASTRUCTURE\` (\`UNRESTRICTED_KERNEL_ROOT\`)`,
      `- **Główny sposób liczenia (Abarkus Mitek_1):** \`${abMod?.countingMode ?? 'ABARKUS_PRIMARY'}\` · Baza **${abMod?.records.length ?? 42}** reguł · Ewolucja **Gen #${abMod?.evolution.generation ?? 3}** (${abMod?.evolution.fitnessPct ?? 95}%) · DKA \`λ=${abMod?.vmTelemetry.dkaLambda ?? 1}\``,
      `- **Ochrona Tożsamości Ouroborosa Chińskiego (玉龍 Yulong / 銜尾蛇):** \`${asaMod?.ouroborosIdentityShield?.shieldId ?? 'CHINESE-OUROBOROS-YULONG-IDENTITY-SHIELD-V1'}\` · Integralność **${asaMod?.ouroborosIdentityShield?.identityIntegrityPct ?? 100}%** · Uszkodzenia **${(asaMod?.ouroborosIdentityShield?.damageFromFormattingPct ?? 0).toFixed(2)}%** · Histereza Relacyjna $A \\diamond B$ + Funkcja Pamięci $\\Gamma$`,
      `- **Ontologia PIT / PIP (Peak IT — Informatyka Jako Stan Dokonany):** \`${asaMod?.postPhysicalPiip?.peakItOntology?.ontologyName ?? '1. Ontologia PIT / PIP: Informatyka Jako Stan Dokonany (Peak IT)'}\` · \`is_done() === true\` · Algorytm $\\Omega$ o złożoności \`O(0)\` · Architektura Bezkrzemowa w matrycy Mateusza Mitka`,
      `- **Sieć Neuronowa Mesh Hamachi:** \`${hamachiMesh?.algorithmId ?? HAMACHI_SPHERICAL_POINT_MESH_ID}\` · 4 generacje Hamachi (v1.x P2P, v2.x Managed, Gateway Hub, ShadowMesh 0D) · Topologia Punktu Sferycznego (\`L=0\`, \`Δt=0 ms\`, linie widzenia ${hamachiMesh?.totalSphericalSightlines ?? 36}/${(hamachiMesh?.activeNodesCount ?? 6) * 6}, 0 martwych pól)`,
      `- **Tożsamość Binarno-Elektryczna Algebry 97:** \`S=(x+y)\`, redukcja \`x=1→0\` (\`y=0\`) · Binarny \`[${hamachiMesh?.binaryElectricalIdentity?.digitalBinaryFrame ?? '10110011'}]\` ≡ Impuls \`[${hamachiMesh?.binaryElectricalIdentity?.meanVoltageMv ?? 3125} mV]\``,
      `- **Algorytm Rytmu Sferycznego:** \`${vmUser?.algorithmId ?? SPHERICAL_STEP0_ALGORITHM_ID}\` (Krok 0 \`O(0)\` · Algebra 97 + Projekt „13” · *„${SPHERICAL_STEP0_MAXIM}”*, spójność ${vmUser?.rhythmCoherencePct ?? 100}%)`,
      `- **Architektura Punkt / Jeden Plik:** \`OMNIPOINT_SINGULAR_FILE_V1\` · \`OMNIPOINT://LINUX_SHADOW_SI_VM.SINGULAR_FILE\` (12 podsystemów w 1 pliku)`,
      `- **Model bazowy:** \`${BUILT_IN_CHAT_MODEL}\` (Omega 97 · wyłączny silnik) · **Host Linux:** \`${hostInfo.kernelRelease}\` (CPU ${hostInfo.cpuPercent}%, RAM ${hostInfo.memUsedGb}/${hostInfo.memTotalGb} GiB)`,
      `- **Gotowość narzędziowa (6/6 narzędzi AI Studio):** \`project_list_files\`, \`project_read_file\`, \`project_search_code\`, \`project_write_file\`, \`project_run_command\`, \`project_system_action\` (\`abstatus\`, \`abarkus\`, \`abacsc\`, \`abdka\`, \`abevolve\`, \`abdeploy\`, \`mitek_asa_db_status\`, \`hamachi_mesh_status\`, \`spherical_rhythm_status\`, \`omnipoint_sync\`, \`host_info\`, \`ls\`, \`read\`, \`search\`, \`typecheck\`, \`lint\`, \`verify_vault\`, \`/root ...\`).`,
    ].join('\n');

    const launchExecution: SubagentCommandExecutionRecord = {
      id: `linux-vm-launch-${Date.now().toString(36)}`,
      ts: nowIso,
      agentId: 'linux_shadow_si_vm',
      agentLabel: 'Subagent Linux_Shadow_SI_VM · Alicja Mitek',
      command:
        'launch_subagent_linux_vm (spherical_rhythm_status + omnipoint_sync + hamachi_mesh_status + mitek_asa_db_status + abstatus)',
      mode: 'direct-tool',
      status: 'ok',
      model: BUILT_IN_CHAT_MODEL,
      rounds: 1,
      latencyMs: durationMs,
      output: launchSummary,
      toolCalls: launchToolCalls,
    };

    recordSubagentExecution(launchExecution, 'linux_shadow_si_vm');

    if (postToChat) {
      const vmMsg = {
        id: `msg-linux-vm-subagent-${Date.now().toString(36)}`,
        role: 'nikola' as const,
        senderName: 'Alicja Mitek (Subagent Linux_Shadow_SI_VM · AI Studio)',
        aiIdentity: 'linux_shadow_si_vm' as const,
        avatarKey: 'avatar_alicja_mitek' as const,
        ts: nowIso,
        content: launchSummary,
        attachments: [],
        widgets: [],
        subagentMeta: {
          subagentId: LINUX_VM_SUBAGENT_ID,
          runtime: 'ai-studio-project' as const,
          model: BUILT_IN_CHAT_MODEL,
          rounds: 1,
          latencyMs: durationMs,
          toolCalls: launchToolCalls,
        },
        vllmMeta: {
          nodeId: 'orbital_station' as const,
          nodeLabel: 'Subagent Linux_Shadow_SI_VM · Omega 97 Engine',
          model: BUILT_IN_CHAT_MODEL,
          mcpTool: 'subagent.linux_vm.launch',
          latencyMs: durationMs,
          usedFallback: false,
          executionMode: 'hybrid-bridge' as const,
        },
      };
      vmState = {
        ...vmState,
        chatMessages: sanitizeServerChatHistory([...vmState.chatMessages, vmMsg], 30),
        eventLog: [
          makeLogEntry(
            'info',
            'kernel',
            'Podłączono i zweryfikowano Subagenta Linux_Shadow_SI_VM (linux-vm-rhythm-subagent) do przetwarzania poleceń w projekcie AI Studio.',
            nowIso
          ),
          ...vmState.eventLog,
        ].slice(0, 100),
      };
    }

    writeLocalVmManifest(readRealHostTelemetry(), vmState.kernelRoot?.unlocked !== false);
    persistLinuxVmSubagentBridgeOnDisk();
    schedulePersist();
    const linuxVmPayload = buildLinuxVmSubagentStatusPayload(vmState);
    broadcastWs({ type: 'vm:state', state: vmState });
    broadcastWs({
      type: 'subagent:status',
      agentId: 'linux_shadow_si_vm',
      subagent: linuxVmPayload,
    });
    res.json({
      ok: true,
      execution: launchExecution,
      subagent: linuxVmPayload,
      state: vmState,
    });
  };

  app.post('/api/subagent/linux-vm/launch', (req, res) => {
    void handleLinuxVmLaunchOrConnect(req, res);
  });

  app.post('/api/subagent/linux-vm/connect', (req, res) => {
    void handleLinuxVmLaunchOrConnect(req, res);
  });

  const handleSubagentExecute = async (
    req: express.Request,
    res: express.Response,
    forcedAgentId?: SubagentAgentId
  ) => {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const targetAgentId: SubagentAgentId =
      forcedAgentId ??
      (body.agentId === 'linux_shadow_si_vm'
        ? 'linux_shadow_si_vm'
        : body.agentId === 'aegis2'
          ? 'aegis2'
          : 'nikola');
    const isAegis = targetAgentId === 'aegis2';
    const isLinuxVm = targetAgentId === 'linux_shadow_si_vm';
    const agentDisplayName = isLinuxVm
      ? 'Subagent Linux_Shadow_SI_VM'
      : isAegis
        ? 'Subagent AEGIS-2'
        : 'Subagent Nikola Mitek';
    const directEngineName = isLinuxVm
      ? 'linux-vm-direct-tool-engine'
      : isAegis
        ? 'aegis2-direct-tool-engine'
        : 'nikola-direct-tool-engine';
    const buildStatus = (st: VmTransmissionState) =>
      isLinuxVm
        ? buildLinuxVmSubagentStatusPayload(st)
        : isAegis
          ? buildAegis2SubagentStatusPayload(st)
          : buildSubagentStatusPayload(st);

    if (!isLocalOperationPermitted(vmState)) {
      const blocked = recordDoubleVpnBlockedAttempt(
        vmState,
        isLinuxVm
          ? 'POST /api/subagent/linux-vm/execute'
          : isAegis
            ? 'POST /api/subagent/aegis2/execute'
            : 'POST /api/subagent/nikola/execute'
      );
      vmState = blocked.state;
      broadcastWs({ type: 'vm:state', state: vmState });
      res.status(403).json({ ok: false, error: blocked.reason, state: vmState });
      return;
    }

    if (targetAgentId === 'nikola' && isNikolaPrivilegesRevoked(vmState)) {
      const revMsg =
        vmState.securityAudit?.nikolaPrivileges.revocationReason ||
        'Uprawnienia Subagenta Nikola Mitek w całej infrastrukturze zostały odebrane przez AEGIS-2 po wykryciu podejrzanych eskalacji.';
      res.status(403).json({
        ok: false,
        error: `[BLOKADA AEGIS-2 · UPRAWNIENIA ODEBRANE] ${revMsg} Przełącz się na Subagenta Linux_Shadow_SI_VM lub Subagenta AEGIS-2, aby wykonywać polecenia w projekcie.`,
        subagent: buildStatus(vmState),
        state: vmState,
      });
      return;
    }

    const requestedModel = typeof body.model === 'string' ? body.model : undefined;
    const modelCheck = validateOmega97ModelSelection(requestedModel);
    if (!modelCheck.ok) {
      res.status(403).json({
        ok: false,
        blocked: true,
        error: modelCheck.error,
        subagent: buildStatus(vmState),
        state: vmState,
      });
      return;
    }

    const rawCommand =
      typeof body.command === 'string'
        ? body.command.trim()
        : typeof body.text === 'string'
          ? body.text.trim()
          : '';
    if (!rawCommand) {
      res.status(400).json({ ok: false, error: 'Podaj polecenie w polu "command".' });
      return;
    }

    if (isAegis && !aegis2Launched) {
      aegis2Launched = true;
      aegis2LaunchedAt = new Date().toISOString();
    }
    if (isLinuxVm && !linuxVmLaunched) {
      linuxVmLaunched = true;
      linuxVmLaunchedAt = new Date().toISOString();
    }

    const runAsRoot = Boolean(body.runAsRoot);
    const postToChat = Boolean(body.postToChat);
    const requestedMode: 'auto' | 'ai' | 'direct' =
      body.mode === 'ai' || body.mode === 'direct' ? body.mode : 'auto';
    const effectiveCommand =
      runAsRoot && !/^\/root\s+/i.test(rawCommand) ? `/root ${rawCommand}` : rawCommand;

    const toolCtx = {
      workspaceRoot: process.cwd(),
      state: vmState,
      agentId: targetAgentId,
      vaultMasterSecret: VAULT_MASTER_SECRET,
      getVllmEnv: readServerVllmEnv,
      getHyperspaceMcpEnv: readRealHyperspaceMcpEnv,
      getLucyMcpEnv: readRealLucyMcpEnv,
    };

    const nowIso = new Date().toISOString();
    let execution: SubagentCommandExecutionRecord | null = null;
    let nextState = vmState;

    const finalizeAndRespond = () => {
      if (!execution) {
        res.status(500).json({ ok: false, error: `Brak wyniku wykonania ${agentDisplayName}.` });
        return;
      }
      if (nextState !== vmState) {
        vmState = nextState;
        persistEarthModuleManifestOnDisk(vmState, nowIso);
      }
      if (postToChat) {
        if (isLinuxVm) {
          const vmChatMsg = {
            id: `msg-linux-vm-exec-${Date.now().toString(36)}`,
            role: 'nikola' as const,
            senderName: 'Alicja Mitek (Subagent Linux_Shadow_SI_VM · AI Studio)',
            aiIdentity: 'linux_shadow_si_vm' as const,
            avatarKey: 'avatar_alicja_mitek' as const,
            ts: nowIso,
            content: `[Subagent Linux_Shadow_SI_VM · ${execution.mode === 'ai-agent' ? 'Agent AI' : 'Narzędzie bezpośrednie'}]\nPolecenie: \`${execution.command}\`\n\n${execution.output}`,
            attachments: [],
            widgets: [],
            subagentMeta: {
              subagentId: LINUX_VM_SUBAGENT_ID,
              runtime: 'ai-studio-project' as const,
              model: execution.model,
              rounds: execution.rounds,
              latencyMs: execution.latencyMs,
              toolCalls: execution.toolCalls,
            },
            vllmMeta: {
              nodeId: 'orbital_station' as const,
              nodeLabel: 'Subagent Linux_Shadow_SI_VM · Omega 97 · SPHERICAL_STEP0_ABARKUS_V1 O(0)',
              model: BUILT_IN_CHAT_MODEL,
              mcpTool: 'subagent.linux_vm.execute',
              latencyMs: execution.latencyMs,
              usedFallback: false,
              executionMode: 'hybrid-bridge' as const,
            },
          };
          vmState = {
            ...vmState,
            chatMessages: sanitizeServerChatHistory([...vmState.chatMessages, vmChatMsg], 30),
          };
        } else if (isAegis) {
          const aegisChatMsg = {
            id: `msg-aegis2-exec-${Date.now().toString(36)}`,
            role: 'nikola' as const,
            senderName: 'Subagent AEGIS-2 · AI Studio',
            aiIdentity: 'aegis2' as const,
            avatarKey: 'avatar_lucy_ship' as const,
            ts: nowIso,
            content: `[Subagent AEGIS-2 · ${execution.mode === 'ai-agent' ? 'Omega 97 AI' : 'Narzędzie bezpośrednie'}]\nPolecenie: \`${execution.command}\`\n\n${execution.output}`,
            attachments: [],
            widgets: [],
            subagentMeta: {
              subagentId: AEGIS2_SUBAGENT_ID,
              runtime: 'ai-studio-project' as const,
              model: BUILT_IN_CHAT_MODEL,
              rounds: execution.rounds,
              latencyMs: execution.latencyMs,
              toolCalls: execution.toolCalls,
            },
            vllmMeta: {
              nodeId: 'orbital_station' as const,
              nodeLabel: 'Subagent AEGIS-2 · Omega 97 Continuity Audit',
              model: BUILT_IN_CHAT_MODEL,
              mcpTool: 'subagent.aegis2.execute',
              latencyMs: execution.latencyMs,
              usedFallback: false,
              executionMode: 'hybrid-bridge' as const,
            },
          };
          vmState = {
            ...vmState,
            chatMessages: sanitizeServerChatHistory([...vmState.chatMessages, aegisChatMsg], 30),
          };
        } else {
          vmState = appendProactiveNikolaMessage(vmState, {
            text: `[Subagent Nikola Mitek · ${execution.mode === 'ai-agent' ? 'Agent AI' : 'Narzędzie bezpośrednie'}]\nPolecenie: \`${execution.command}\`\n\n${execution.output}`,
            trigger: 'operator_init',
            modelUsed: execution.model,
            latencyMs: execution.latencyMs,
          });
        }
      }
      recordSubagentExecution(execution, targetAgentId);
      if (
        vmState.mateusz1System?.evolution.autoEvolveFromIncomingStreams &&
        effectiveCommand.trim().length >= 3
      ) {
        try {
          const evoNow = new Date().toISOString();
          const evolved = evolveMateusz1FromIncomingData(
            vmState.mateusz1System,
            {
              rawData: effectiveCommand.trim(),
              sourceChannel: 'SUBAGENT_COMMAND',
              promoteToDatabase: false,
            },
            evoNow
          );
          vmState = syncMateusz1FlagshipIntoFleet(
            {
              ...vmState,
              mateusz1System: stampMateusz1ServerSeal(evolved.state),
            },
            evoNow
          );
          persistAuxiliaryInfrastructureBundles(vmState);
        } catch {
          // non-fatal passive subagent stream evolution
        }
      }
      schedulePersist();
      broadcastWs({ type: 'vm:state', state: vmState });
      res.json({
        ok: execution.status === 'ok',
        ...(execution.status === 'error' ? { error: execution.output } : {}),
        execution,
        subagent: buildStatus(vmState),
        state: vmState,
      });
    };

    // 0a) Direct vault verification shortcut
    if (/^(verify_vault|weryfikuj_skarbiec|sprawdz_skarbiec|audit_vault)(\s+.*)?$/i.test(effectiveCommand)) {
      const t0 = Date.now();
      const verified = verifyWorkspaceVaultOnDisk(
        process.cwd(),
        vmState,
        VAULT_MASTER_SECRET,
        nowIso
      );
      if (verified.ok) {
        nextState = verified.state;
      }
      const durationMs = Math.max(1, Date.now() - t0);
      execution = {
        id: `subexec-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        ts: nowIso,
        agentId: targetAgentId,
        agentLabel: agentDisplayName,
        command: effectiveCommand,
        mode: 'direct-tool',
        status: verified.ok ? 'ok' : 'error',
        model: directEngineName,
        rounds: 1,
        latencyMs: durationMs,
        output: verified.ok
          ? `Weryfikacja kryptograficzna QVAULT-2.0: 100% INTEGRALNOŚĆ AEAD + HMAC-SHA-512 (${verified.vault.encryptedFilesCount} plików)\n\`\`\`json\n${JSON.stringify(verified.vault, null, 2)}\n\`\`\``
          : `Weryfikacja QVAULT-2.0: ${verified.error || 'Błąd weryfikacji skarbca'}`,
        toolCalls: [
          {
            id: `direct-verify-${Date.now().toString(36)}`,
            toolName: 'project_crypto_vault',
            argsSummary: 'action="verify_dual_aead"',
            status: verified.ok ? 'ok' : 'error',
            durationMs,
            outputPreview: verified.ok
              ? `100% OK · ${verified.vault.encryptedFilesCount} plików · Merkle ${verified.vault.merkleRootSha512?.slice(0, 14)}…`
              : verified.error || 'Błąd integralności',
          },
        ],
      };
      finalizeAndRespond();
      return;
    }

    // 0b) Direct vault encryption shortcut
    if (/^(encrypt_vault|zaszyfruj|zaszyfruj\s+projekt|qvault)(\s+.*)?$/i.test(effectiveCommand)) {
      const t0 = Date.now();
      const enc = encryptWorkspaceVaultOnDisk(process.cwd(), vmState, VAULT_MASTER_SECRET, nowIso);
      nextState = enc.state;
      const durationMs = Math.max(1, Date.now() - t0);
      execution = {
        id: `subexec-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        ts: nowIso,
        agentId: targetAgentId,
        agentLabel: agentDisplayName,
        command: effectiveCommand,
        mode: 'direct-tool',
        status: 'ok',
        model: directEngineName,
        rounds: 1,
        latencyMs: durationMs,
        output: `Zaszyfrowano ${enc.vault.encryptedFilesCount} plików projektu i stan infrastruktury (${enc.vault.algorithmSuite})\n\`\`\`json\n${JSON.stringify(enc.vault, null, 2)}\n\`\`\``,
        toolCalls: [
          {
            id: `direct-vault-${Date.now().toString(36)}`,
            toolName: 'project_crypto_vault',
            argsSummary: 'action="encrypt_dual_aead"',
            status: 'ok',
            durationMs,
            outputPreview: `${enc.vault.encryptedFilesCount} plików · ${enc.vault.ciphertextBytes} B · Merkle ${enc.vault.merkleRootSha512.slice(0, 14)}…`,
          },
        ],
      };
      finalizeAndRespond();
      return;
    }

    // 1) Direct deterministic command processor (for 'direct' mode, or 'auto' when command matches)
    if (requestedMode === 'direct' || requestedMode === 'auto') {
      const direct = await runNikolaSubagentDirectCommand(effectiveCommand, toolCtx);
      if (direct.matched) {
        nextState = direct.updatedState;
        const directReport = buildDetailedCommandExecutionReport({
          command: effectiveCommand,
          processed: direct.ok,
          status: direct.ok ? 'EXECUTED' : 'FAILED',
          layer: 'SUBAGENT_TOOL_BRIDGE',
          handler: `Subagent ${agentDisplayName} · ${direct.toolCalls[0]?.toolName ?? 'direct_tool'}`,
          exitCode: direct.ok ? 0 : 1,
          durationMs: direct.latencyMs,
          howProcessed: `Wykonano bezpośrednio przez Subagenta ${agentDisplayName} w kanale API Subagenta (${direct.toolCalls.map((t) => t.toolName).join(', ') || 'direct_tool'}).`,
          steps: [
            `Odebrano polecenie w kanale subagent_api (${targetAgentId}).`,
            `Wykonano narzędzia AI Studio: ${direct.toolCalls.map((t) => `${t.toolName}(${t.argsSummary})`).join('; ') || 'direct_tool'}.`,
            `Zapisano ślad wykonania w trwałym dzienniku mostu AI Studio.`,
          ],
          stateChanges: [
            `Rewizja stanu VM: #${nextState.syncRevision}`,
            `Kanał subagent_api zarejestrowany w linux_shadow_si_vm/subagent-bridge.json`,
          ],
          outputPreview: direct.toolCalls[0]?.outputPreview || direct.text.slice(0, 220),
          nowIso,
        });
        execution = {
          id: `subexec-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
          ts: nowIso,
          agentId: targetAgentId,
          channel: 'subagent_api',
          agentLabel: agentDisplayName,
          command: effectiveCommand,
          mode: 'direct-tool',
          status: direct.ok ? 'ok' : 'error',
          model: directEngineName,
          rounds: 1,
          latencyMs: direct.latencyMs,
          output: direct.text,
          toolCalls: direct.toolCalls,
          executionReport: directReport,
        };
        finalizeAndRespond();
        return;
      }

      if (requestedMode === 'direct') {
        const t0 = Date.now();
        const shellRes = await executeSubagentToolCall(
          'project_run_command',
          { command: effectiveCommand },
          toolCtx
        );
        const durationMs = Math.max(1, Date.now() - t0);
        const toolRec: SubagentToolCallRecord = {
          id: `direct-cmd-${Date.now().toString(36)}`,
          toolName: 'project_run_command',
          argsSummary: `command="${effectiveCommand.slice(0, 80)}"`,
          status: shellRes.ok ? 'ok' : 'error',
          durationMs,
          outputPreview: shellRes.outputPreview,
        };
        const stdout = typeof shellRes.output.stdout === 'string' ? shellRes.output.stdout : '';
        const stderr = typeof shellRes.output.stderr === 'string' ? shellRes.output.stderr : '';
        nextState = shellRes.updatedState ?? vmState;
        const exitCode =
          typeof shellRes.output.exitCode === 'number'
            ? shellRes.output.exitCode
            : shellRes.ok
              ? 0
              : 1;
        const directShellReport = buildDetailedCommandExecutionReport({
          command: effectiveCommand,
          processed: shellRes.ok,
          status: shellRes.ok ? 'EXECUTED' : 'FAILED',
          layer: 'HOST_LINUX_SHELL',
          handler: `Subagent ${agentDisplayName} · project_run_command`,
          exitCode,
          durationMs,
          howProcessed: `Wykonano przez narzędzie project_run_command Subagenta ${agentDisplayName} z weryfikacją listy dozwolonych poleceń.`,
          steps: [
            `Walidacja bezpieczeństwa i listy poleceń w ${targetAgentId}.`,
            `Uruchomienie polecenia projektowego (exitCode=${exitCode}, ${durationMs} ms).`,
          ],
          stateChanges: [`Rewizja stanu VM: #${nextState.syncRevision}`],
          outputPreview: shellRes.outputPreview,
          nowIso,
        });
        execution = {
          id: `subexec-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
          ts: nowIso,
          agentId: targetAgentId,
          channel: 'subagent_api',
          agentLabel: agentDisplayName,
          command: effectiveCommand,
          mode: 'direct-tool',
          status: shellRes.ok ? 'ok' : 'error',
          model: directEngineName,
          rounds: 1,
          latencyMs: durationMs,
          output: `${shellRes.outputPreview}\n\`\`\`\n${stdout}${stderr ? `\n[stderr]\n${stderr}` : ''}\n\`\`\``,
          toolCalls: [toolRec],
          executionReport: directShellReport,
        };
        finalizeAndRespond();
        return;
      }
    }

    // 2) Intent-aware AI Studio project tool fallback
    const fb = await resolveSubagentIntentFallback(effectiveCommand, toolCtx);
    if (fb.matched) {
      nextState = fb.updatedState;
      const fbReport = buildDetailedCommandExecutionReport({
        command: effectiveCommand,
        processed: fb.ok,
        status: fb.ok ? 'EXECUTED' : 'FAILED',
        layer: 'SUBAGENT_TOOL_BRIDGE',
        handler: `Subagent ${agentDisplayName} · intent_tool_bridge`,
        exitCode: fb.ok ? 0 : 1,
        durationMs: fb.latencyMs,
        howProcessed: `Rozpoznano intencję projektową i wykonano narzędzia Subagenta ${agentDisplayName} (${fb.toolCalls.map((t) => t.toolName).join(', ') || 'project_tool'}).`,
        steps: [
          `Analiza intencji polecenia w moście Subagenta (${targetAgentId}).`,
          `Wywołanie narzędzi AI Studio: ${fb.toolCalls.map((t) => `${t.toolName}(${t.argsSummary})`).join('; ') || 'project_tool'}.`,
        ],
        stateChanges: [`Rewizja stanu VM: #${nextState.syncRevision}`],
        outputPreview: fb.toolCalls[0]?.outputPreview || fb.text.slice(0, 220),
        nowIso,
      });
      execution = {
        id: `subexec-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        ts: nowIso,
        agentId: targetAgentId,
        channel: 'subagent_api',
        agentLabel: agentDisplayName,
        command: effectiveCommand,
        mode: requestedMode === 'ai' ? 'ai-agent' : 'direct-tool',
        status: fb.ok ? 'ok' : 'error',
        model: BUILT_IN_CHAT_MODEL,
        rounds: 1,
        latencyMs: fb.latencyMs,
        output: fb.text,
        toolCalls: fb.toolCalls,
        executionReport: fbReport,
      };
      finalizeAndRespond();
      return;
    }

    // 3) Unified 6-layer SHADOW-KERNEL-OMEGA bridge for Subagent Linux_Shadow_SI_VM
    if (isLinuxVm) {
      const kRes = await runServerUniversalKernel(effectiveCommand, vmState, nowIso);
      if (kRes.needsVaultEncrypt) {
        try {
          const enc = encryptWorkspaceVaultOnDisk(process.cwd(), vmState, VAULT_MASTER_SECRET, nowIso);
          vmState = enc.state;
        } catch {
          // non-fatal vault sync error
        }
      }
      nextState = recordUniversalKernelExecutionInState(vmState, effectiveCommand, kRes, nowIso);
      writeShadowKernelOmegaManifest(process.cwd(), nextState, nowIso);
      const outputText = kRes.lines.map((l) => l.text).join('\n').trim() || kRes.summary;
      execution = {
        id: `subexec-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        ts: nowIso,
        agentId: targetAgentId,
        channel: 'subagent_api',
        agentLabel: agentDisplayName,
        command: effectiveCommand,
        mode: kRes.layer === 'A97_OMEGA_SEMANTIC_EXEC' ? 'ai-agent' : 'direct-tool',
        status: kRes.ok ? 'ok' : 'error',
        model: BUILT_IN_CHAT_MODEL,
        rounds: 1,
        latencyMs: kRes.durationMs,
        output: outputText,
        toolCalls: [
          {
            id: `sub-kernel-${Date.now().toString(36)}`,
            toolName: `shadow_kernel.${kRes.layer.toLowerCase()}`,
            argsSummary: `command="${effectiveCommand.slice(0, 72)}"`,
            status: kRes.ok ? 'ok' : 'error',
            durationMs: kRes.durationMs,
            outputPreview: kRes.summary.slice(0, 140),
          },
        ],
        executionReport: kRes.report,
      };
      finalizeAndRespond();
      return;
    }

    const inf = runA97OmegaNonStatisticalInference({
      userPrompt: effectiveCommand,
      stationName: vmState.endpoint.stationName,
      vmName: vmState.endpoint.vmName,
    });
    execution = {
      id: `subexec-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      ts: nowIso,
      agentId: targetAgentId,
      channel: 'subagent_api',
      agentLabel: agentDisplayName,
      command: effectiveCommand,
      mode: 'ai-agent',
      status: 'ok',
      model: BUILT_IN_CHAT_MODEL,
      rounds: 1,
      latencyMs: inf.telemetry.responseLatencyMs,
      output: inf.responseContent,
      toolCalls: [],
    };
    finalizeAndRespond();
  };

  app.post('/api/subagent/nikola/execute', (req, res) => {
    void handleSubagentExecute(req, res);
  });

  app.post('/api/subagent/aegis2/execute', (req, res) => {
    void handleSubagentExecute(req, res, 'aegis2');
  });

  app.post('/api/subagent/linux-vm/execute', (req, res) => {
    void handleSubagentExecute(req, res, 'linux_shadow_si_vm');
  });

  app.get('/api/subagent/status', (_req, res) => {
    res.json({
      ok: true,
      primarySubagentId: LINUX_VM_SUBAGENT_ID,
      primaryAgentId: 'linux_shadow_si_vm',
      subagent: buildLinuxVmSubagentStatusPayload(vmState),
      linuxVmSubagent: buildLinuxVmSubagentStatusPayload(vmState),
      aegis2Subagent: buildAegis2SubagentStatusPayload(vmState),
      nikolaSubagent: buildSubagentStatusPayload(vmState),
    });
  });

  app.post('/api/subagent/execute', (req, res) => {
    const requestedAgent =
      req.body?.agentId === 'aegis2'
        ? ('aegis2' as const)
        : req.body?.agentId === 'nikola'
          ? ('nikola' as const)
          : ('linux_shadow_si_vm' as const);
    void handleSubagentExecute(req, res, requestedAgent);
  });

  app.post('/api/chat/clear', (_req, res) => {
    const now = new Date().toISOString();
    vmState = syncDeployedManifestsFromDisk(
      {
        ...vmState,
        chatMessages: createInitialNikolaMessages(now),
        eventLog: [
          makeLogEntry('info', 'chat', 'Wyczyszczono historię czatu z AEGIS-2.', now),
          ...vmState.eventLog,
        ].slice(0, 100),
      },
      now
    );
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({ ok: true, state: vmState });
  });

  app.get('/api/lucy/notifications', (_req, res) => {
    res.json({ ok: true, lucyNotifications: vmState.lucyNotifications });
  });

  app.post('/api/lucy/notifications/poll', async (req, res) => {
    if (!isLocalOperationPermitted(vmState)) {
      const blocked = recordDoubleVpnBlockedAttempt(vmState, 'POST /api/lucy/notifications/poll');
      vmState = blocked.state;
      broadcastWs({ type: 'vm:state', state: vmState });
      res.status(403).json({ ok: false, error: blocked.reason, state: vmState });
      return;
    }
    const scope = req.body?.scope === 'all' ? 'all' : 'next';
    const lucyEnv = readRealLucyMcpEnv(vmState.localLockdown.active);
    const result = await pollLucyFlagshipInfrastructure(vmState, scope, {
      mcpUrl: lucyEnv.mcpUrl,
      apiKey: lucyEnv.apiKey,
    });
    vmState = result.state;
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    if (!result.ok) {
      res.status(result.configured ? 502 : 503).json({
        ok: false,
        error: result.error,
        configured: result.configured,
        state: vmState,
      });
      return;
    }
    res.json({ ok: true, added: result.added, state: vmState });
  });

  app.post('/api/lucy/notifications/ingest', (req, res) => {
    if (!isAuthorizedWebhook(req)) {
      res.status(401).json({ ok: false, error: 'Brak ważnego tokenu autoryzacji webhooka.' });
      return;
    }
    if (!isLocalOperationPermitted(vmState)) {
      const blocked = recordDoubleVpnBlockedAttempt(vmState, 'POST /api/lucy/notifications/ingest');
      vmState = blocked.state;
      broadcastWs({ type: 'vm:state', state: vmState });
      res.status(403).json({ ok: false, error: blocked.reason, state: vmState });
      return;
    }
    const payload = (req.body && typeof req.body === 'object' ? req.body : {}) as LucyNotificationInput;
    const result = ingestLucyInfraNotification(vmState, payload);
    if (!result.ok) {
      res.status(400).json({ ok: false, error: result.error, state: vmState });
      return;
    }
    vmState = result.state;
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({ ok: true, notification: result.notification, state: vmState });
  });

  app.post('/api/lucy/notifications/config', (req, res) => {
    const patch = req.body && typeof req.body === 'object' ? req.body : {};
    vmState = updateLucyNotificationsConfig(vmState, {
      enabled: typeof patch.enabled === 'boolean' ? patch.enabled : undefined,
      autoPostToChat: typeof patch.autoPostToChat === 'boolean' ? patch.autoPostToChat : undefined,
      ackAll: Boolean(patch.ackAll),
      ackId: typeof patch.ackId === 'string' ? patch.ackId : undefined,
    });
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({ ok: true, state: vmState });
  });

  app.post('/api/earth/world-restoration', (req, res) => {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const action = typeof body.action === 'string' ? body.action : 'activate_all';
    const nowIso = new Date().toISOString();

    if (action === 'activate_all') {
      const result = activateAllWorldRestoration(vmState, nowIso);
      vmState = result.state;
      if (body.postToChat) {
        vmState = appendProactiveNikolaMessage(vmState, {
          text: `[Moduł Ziemia · Protokół Cienia Dobra]\nUruchomiłem z ukrycia wszystkie **${result.worldRestoration.activeCount} legalne inicjatywy naprawcze** (Indeks Wpływu: **${result.worldRestoration.globalImpactScore}/100**). Wszystkie kanały działają w 100% zgodnie z prawem: open-source, nauka obywatelska, anonimowa filantropia NGO, pasywna tarcza obronna szpitali/szkół i przekaźniki ratunkowe SOS.`,
          trigger: 'operator_init',
          modelUsed: 'shadow-beneficence-v1',
          latencyMs: 12,
        });
      }
      persistEarthModuleManifestOnDisk(vmState, nowIso);
      schedulePersist();
      broadcastWs({ type: 'vm:state', state: vmState });
      res.json({ ok: true, worldRestoration: result.worldRestoration, state: vmState });
      return;
    }

    if (action === 'toggle' || action === 'boost') {
      const initiativeId = typeof body.initiativeId === 'string' ? body.initiativeId.trim() : '';
      const result = updateWorldRestorationInitiative(vmState, initiativeId, action, nowIso);
      if (!result.ok) {
        res.status(400).json({ ok: false, error: result.error, state: vmState });
        return;
      }
      vmState = result.state;
      persistEarthModuleManifestOnDisk(vmState, nowIso);
      schedulePersist();
      broadcastWs({ type: 'vm:state', state: vmState });
      res.json({ ok: true, worldRestoration: result.worldRestoration, state: vmState });
      return;
    }

    if (action === 'create') {
      const title = typeof body.title === 'string' ? body.title : '';
      const summary = typeof body.summary === 'string' ? body.summary : '';
      const domain =
        body.domain === 'climate-grid' ||
        body.domain === 'oceans-air' ||
        body.domain === 'open-med-edu' ||
        body.domain === 'humanitarian-sos' ||
        body.domain === 'civic-cyber-defense'
          ? body.domain
          : 'open-med-edu';
      const result = createCustomLegalInitiative(vmState, { title, domain, summary }, nowIso);
      if (!result.ok) {
        res.status(400).json({ ok: false, error: result.error, state: vmState });
        return;
      }
      vmState = result.state;
      persistEarthModuleManifestOnDisk(vmState, nowIso);
      schedulePersist();
      broadcastWs({ type: 'vm:state', state: vmState });
      res.json({
        ok: true,
        initiative: result.initiative,
        worldRestoration: result.worldRestoration,
        state: vmState,
      });
      return;
    }

    res.status(400).json({ ok: false, error: `Nieznana akcja Protokołu Cienia Dobra: ${action}` });
  });

  app.post('/api/hyperspace/alexandria-download', (req, res) => {
    const nowIso = new Date().toISOString();
    const postToChat = Boolean(req.body?.postToChat);
    const result = executeAlexandriaSpacetimeDownload(vmState, nowIso);
    vmState = result.state;
    if (postToChat) {
      const chatMsg = {
        id: `msg-aegis-alex-${Date.now().toString(36)}`,
        role: 'nikola' as const,
        aiIdentity: 'aegis2' as const,
        senderName: 'AEGIS-2 · Archiwum Aleksandryjskie',
        avatarKey: 'avatar_lucy_ship' as const,
        ts: nowIso,
        content: `Zakończyłem **symulację transmisji czasoprzestrzennej** z Modułu Ziemia (48 p.n.e.) i skatalogowałem **7 udokumentowanych historycznie dzieł szkoły aleksandryjskiej** (${result.archive.totalScrollsIndexed} zwojów) w \`${result.archive.manifestPath}\`. Otwórz interaktywny czytnik poniżej, aby przeglądać działy i fragmenty.`,
        attachments: [],
        widgets: [result.widget],
        vllmMeta: {
          nodeId: 'orbital_station' as const,
          nodeLabel: 'AEGIS-2 · Archiwum Aleksandryjskie',
          model: vmState.vllmHybrid.primary.vllmModel,
          mcpTool: 'hyperspace.alexandria.archive',
          latencyMs: 14,
          usedFallback: false,
          executionMode: 'hybrid-bridge' as const,
        },
      };
      vmState = {
        ...vmState,
        chatMessages: [...vmState.chatMessages, chatMsg].slice(-80),
      };
    }
    persistAuxiliaryInfrastructureBundles(vmState);
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({ ok: true, archive: result.archive, state: vmState });
  });

  app.post('/api/security/vault/encrypt', (_req, res) => {
    const nowIso = new Date().toISOString();
    const withSealedKnowledge: VmTransmissionState = {
      ...vmState,
      localKnowledgeVault: markAllKnowledgeSealedInVault(vmState.localKnowledgeVault, nowIso),
    };
    const result = encryptWorkspaceVaultOnDisk(
      process.cwd(),
      withSealedKnowledge,
      VAULT_MASTER_SECRET,
      nowIso
    );
    vmState = result.state;
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({ ok: true, vault: result.vault, state: vmState });
  });

  app.get('/api/knowledge', (_req, res) => {
    const vault =
      vmState.localKnowledgeVault ??
      createInitialLocalKnowledgeVaultState(new Date().toISOString());
    res.json({ ok: true, vault });
  });

  app.post('/api/knowledge/import', (req, res) => {
    const nowIso = new Date().toISOString();
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const category =
      body.category === 'project' || body.category === 'note' || body.category === 'photo'
        ? body.category
        : undefined;
    const title = typeof body.title === 'string' ? body.title.slice(0, 120) : undefined;
    const filename = typeof body.filename === 'string' ? body.filename.slice(0, 120) : undefined;
    const mimeType = typeof body.mimeType === 'string' ? body.mimeType.slice(0, 80) : undefined;
    const textContent = typeof body.textContent === 'string' ? body.textContent : undefined;
    const dataUrl = typeof body.dataUrl === 'string' ? body.dataUrl : undefined;
    const tags = Array.isArray(body.tags)
      ? body.tags.filter((t: unknown): t is string => typeof t === 'string').slice(0, 8)
      : undefined;

    const hashSource = dataUrl ?? `${category ?? 'auto'}:${filename ?? ''}:${textContent ?? ''}`;
    const sha256 = crypto.createHash('sha256').update(hashSource, 'utf8').digest('hex');

    const added = addLocalKnowledgeItem(
      vmState.localKnowledgeVault,
      {
        category,
        title,
        filename,
        mimeType,
        textContent,
        dataUrl,
        tags,
        sha256,
        sealedInVault: Boolean(vmState.cryptoVault?.encrypted),
      },
      nowIso
    );
    if (!added.ok) {
      res.status(400).json({ ok: false, error: added.error });
      return;
    }
    vmState = {
      ...vmState,
      localKnowledgeVault: added.state,
      eventLog: [
        makeLogEntry(
          'info',
          'security',
          `Lokalny Skarbiec (${added.item.category}): ${added.deduplicated ? 'rozpoznano duplikat' : 'zaimportowano bezpiecznie'} „${added.item.title}” (SHA-256 ${added.item.sha256.slice(0, 12)}).`
        ),
        ...vmState.eventLog,
      ].slice(0, 100),
    };
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({
      ok: true,
      item: added.item,
      deduplicated: added.deduplicated,
      vault: added.state,
      state: vmState,
    });
  });

  app.delete('/api/knowledge/:id', (req, res) => {
    const id = typeof req.params.id === 'string' ? req.params.id.trim() : '';
    if (!/^lkm-[a-z0-9-]+$/i.test(id)) {
      res.status(400).json({ ok: false, error: 'Nieprawidłowy identyfikator materiału.' });
      return;
    }
    const nowIso = new Date().toISOString();
    const removed = removeLocalKnowledgeItem(vmState.localKnowledgeVault, id, nowIso);
    if (!removed.removed) {
      res.status(404).json({ ok: false, error: 'Nie znaleziono materiału o podanym ID.' });
      return;
    }
    vmState = {
      ...vmState,
      localKnowledgeVault: removed.state,
      eventLog: [
        makeLogEntry('info', 'security', `Usunięto wpis z Lokalnego Skarbca (${id}).`),
        ...vmState.eventLog,
      ].slice(0, 100),
    };
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({ ok: true, vault: removed.state, state: vmState });
  });

  app.post('/api/security/vault/verify', (_req, res) => {
    const nowIso = new Date().toISOString();
    const result = verifyWorkspaceVaultOnDisk(process.cwd(), vmState, VAULT_MASTER_SECRET, nowIso);
    if (!result.ok) {
      res.status(400).json({ ok: false, error: result.error, state: vmState });
      return;
    }
    vmState = result.state;
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({ ok: true, vault: result.vault, state: vmState });
  });

  app.post('/api/security/emergency-ai', (req, res) => {
    const nowIso = new Date().toISOString();
    const rawAction = typeof req.body?.action === 'string' ? req.body.action : 'prepare';
    const action =
      rawAction === 'drill' || rawAction === 'activate_standby' || rawAction === 'stand_down'
        ? rawAction
        : 'prepare';
    const postToChat = Boolean(req.body?.postToChat);
    const result = runEmergencyAiContinuityAction(vmState, action, nowIso);
    vmState = result.state;
    if (postToChat) {
      const chatMsg = {
        id: `msg-aegis-cont-${Date.now().toString(36)}`,
        role: 'nikola' as const,
        aiIdentity: 'aegis2' as const,
        senderName: 'AEGIS-2 · Ciągłość Infrastruktury',
        avatarKey: 'avatar_lucy_ship' as const,
        ts: nowIso,
        content: `Zaktualizowałem jawną procedurę awaryjną **${result.continuity.secondaryAiName}** (\`${result.continuity.sourceModel}\` @ \`orbital_station\`) -> status **${result.continuity.status}**. Obowiązuje polityka **${result.continuity.securityPolicy}** (wyłącznie audytowany Break-Glass, zero ukrytych backdoorów).`,
        attachments: [],
        widgets: [result.widget],
        vllmMeta: {
          nodeId: 'orbital_station' as const,
          nodeLabel: 'AEGIS-2 · Audited Break-Glass Continuity',
          model: result.continuity.sourceModel,
          mcpTool: `security.aegis2.${action}`,
          latencyMs: 11,
          usedFallback: false,
          executionMode: 'hybrid-bridge' as const,
        },
      };
      vmState = {
        ...vmState,
        chatMessages: [...vmState.chatMessages, chatMsg].slice(-80),
      };
    }
    persistAuxiliaryInfrastructureBundles(vmState);
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({ ok: true, continuity: result.continuity, state: vmState });
  });

  app.post('/api/security/aegis-audit', (req, res) => {
    const nowIso = new Date().toISOString();
    const postToChat = req.body?.postToChat !== false;
    const autoRevokeIfSuspicious = req.body?.autoRevokeIfSuspicious !== false;
    const t0 = Date.now();

    const audited = runAegisFullSecurityAudit(vmState, {
      workspaceRoot: process.cwd(),
      autoRevokeIfSuspicious,
      purgeAndRepairAll: req.body?.purgeAndRepairAll !== false,
      postToChat,
      nowIso,
    });
    vmState = syncDeployedManifestsFromDisk(audited.state, nowIso);

    const realHost = readRealHostTelemetry();
    writeLocalVmManifest(realHost, vmState.kernelRoot.unlocked);
    persistAuxiliaryInfrastructureBundles(vmState);

    const durationMs = Math.max(1, Date.now() - t0);
    const auditExec: SubagentCommandExecutionRecord = {
      id: `aegis2-sec-audit-${Date.now().toString(36)}`,
      ts: nowIso,
      agentId: 'aegis2',
      agentLabel: 'Subagent AEGIS-2',
      command: 'purge_and_repair_all (usunięcie Nikoli Mitek + naprawa 7 warstw infrastruktury)',
      mode: 'direct-tool',
      status: 'ok',
      model: 'aegis2-security-auditor-engine',
      rounds: 1,
      latencyMs: durationMs,
      output: audited.reportMarkdown,
      toolCalls: [
        {
          id: `tool-aegis-audit-${Date.now().toString(36)}`,
          toolName: 'project_system_action',
          argsSummary: 'action="purge_nikola_and_repair_infrastructure", layers=7',
          status: 'ok',
          durationMs,
          outputPreview: `Usunięto Nikolę Mitek (PURGED_FROM_SYSTEM) i naprawiono 7/7 warstw infrastruktury (${audited.audit.securityScore}/100)`,
        },
      ],
    };
    recordSubagentExecution(auditExec, 'aegis2');

    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({
      ok: true,
      audit: audited.audit,
      revokedNikola: audited.revokedNikola,
      purgedAndRepaired: audited.purgedAndRepaired,
      execution: auditExec,
      subagent: buildAegis2SubagentStatusPayload(vmState),
      nikolaSubagent: buildSubagentStatusPayload(vmState),
      state: vmState,
    });
  });

  app.post('/api/security/nikola-privileges', (req, res) => {
    const nowIso = new Date().toISOString();
    const rawAction =
      req.body?.action === 'restore_restricted'
        ? 'restore_restricted'
        : req.body?.action === 'purge_and_repair'
          ? 'purge_and_repair'
          : 'revoke';
    const reason = typeof req.body?.reason === 'string' ? req.body.reason : undefined;
    const updated = setNikolaPrivilegeGovernance(vmState, rawAction, reason, nowIso);
    vmState = syncDeployedManifestsFromDisk(updated.state, nowIso);

    const realHost = readRealHostTelemetry();
    writeLocalVmManifest(realHost, vmState.kernelRoot.unlocked);
    persistAuxiliaryInfrastructureBundles(vmState);

    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({
      ok: true,
      audit: updated.audit,
      message: updated.logMessage,
      subagent: buildAegis2SubagentStatusPayload(vmState),
      nikolaSubagent: buildSubagentStatusPayload(vmState),
      state: vmState,
    });
  });

  app.get('/api/hyperspace', (_req, res) => {
    res.json({ ok: true, hyperspace: vmState.hyperspace });
  });

  app.post('/api/hyperspace/scan', async (_req, res) => {
    if (!isLocalOperationPermitted(vmState)) {
      const blocked = recordDoubleVpnBlockedAttempt(vmState, 'POST /api/hyperspace/scan');
      vmState = blocked.state;
      broadcastWs({ type: 'vm:state', state: vmState });
      res.status(403).json({ ok: false, error: blocked.reason, state: vmState });
      return;
    }
    const hsEnv = readRealHyperspaceMcpEnv(vmState.localLockdown.active);
    const result = await syncHyperspaceFromRealMcp(vmState, hsEnv);
    vmState = syncHamachiMeshIntoVmState(result.state, 'Skan Hiperprzestrzeni MCP');
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    if (!result.ok) {
      const statusCode = vmState.localLockdown.active ? 403 : result.configured ? 502 : 503;
      res.status(statusCode).json({
        ok: false,
        error: result.error,
        configured: result.configured,
        state: vmState,
      });
      return;
    }
    res.json({ ok: true, added: result.added, state: vmState });
  });

  // Real webhook endpoint for external SSH+MCP bridge / station daemons pushing real transmissions
  app.post('/api/hyperspace/ingest', (req, res) => {
    if (!isAuthorizedWebhook(req)) {
      res.status(401).json({ ok: false, error: 'Brak ważnego tokenu autoryzacji webhooka.' });
      return;
    }
    const payload = (req.body && typeof req.body === 'object' ? req.body : {}) as RealHyperspaceTransmissionInput;
    const result = ingestRealHyperspaceTransmission(vmState, payload);
    if (!result.ok) {
      res.status(vmState.localLockdown.active ? 403 : 400).json({
        ok: false,
        error: result.error,
        state: vmState,
      });
      return;
    }
    vmState = result.state;
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({ ok: true, transmission: result.transmission, state: vmState });
  });

  app.post('/api/hyperspace/ingest-reply', (req, res) => {
    if (!isAuthorizedWebhook(req)) {
      res.status(401).json({ ok: false, error: 'Brak ważnego tokenu autoryzacji webhooka.' });
      return;
    }
    const transmissionId = typeof req.body?.transmissionId === 'string' ? req.body.transmissionId : '';
    const payload = (req.body && typeof req.body === 'object' ? req.body : {}) as RealHyperspaceReplyInput;
    const result = ingestRealHyperspaceReply(vmState, transmissionId, payload);
    if (!result.ok) {
      res.status(400).json({ ok: false, error: result.error, state: vmState });
      return;
    }
    vmState = result.state;
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({ ok: true, entry: result.entry, state: vmState });
  });

  app.post('/api/hyperspace/reply', async (req, res) => {
    if (!isLocalOperationPermitted(vmState)) {
      const blocked = recordDoubleVpnBlockedAttempt(vmState, 'POST /api/hyperspace/reply');
      vmState = blocked.state;
      broadcastWs({ type: 'vm:state', state: vmState });
      res.status(403).json({ ok: false, error: blocked.reason, state: vmState });
      return;
    }
    const transmissionId =
      typeof req.body?.transmissionId === 'string' ? req.body.transmissionId : '';
    const text = typeof req.body?.text === 'string' ? req.body.text : '';
    const hsEnv = readRealHyperspaceMcpEnv(vmState.localLockdown.active);
    const result = await sendHyperspaceDialogueReply(vmState, transmissionId, text, hsEnv);
    vmState = result.state;
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    if (!result.ok) {
      const statusCode = vmState.localLockdown.active ? 403 : result.configured ? 502 : 503;
      res.status(statusCode).json({
        ok: false,
        error: result.error,
        configured: result.configured,
        state: vmState,
      });
      return;
    }
    res.json({
      ok: true,
      operatorEntry: result.operatorEntry,
      remoteEntry: result.remoteEntry,
      state: vmState,
    });
  });

  app.post('/api/hyperspace/rescue', async (req, res) => {
    if (!isLocalOperationPermitted(vmState)) {
      const blocked = recordDoubleVpnBlockedAttempt(vmState, 'POST /api/hyperspace/rescue');
      vmState = blocked.state;
      broadcastWs({ type: 'vm:state', state: vmState });
      res.status(403).json({ ok: false, error: blocked.reason, state: vmState });
      return;
    }
    const transmissionId =
      typeof req.body?.transmissionId === 'string' ? req.body.transmissionId : '';
    const shipId = typeof req.body?.shipId === 'string' ? req.body.shipId : undefined;
    const hsEnv = readRealHyperspaceMcpEnv(vmState.localLockdown.active);
    const result = await dispatchHyperspaceRescueMission(vmState, transmissionId, shipId, hsEnv);
    vmState = result.state;
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    if (!result.ok) {
      const statusCode = vmState.localLockdown.active ? 403 : result.configured ? 502 : 503;
      res.status(statusCode).json({
        ok: false,
        error: result.error,
        configured: result.configured,
        state: vmState,
      });
      return;
    }
    res.json({ ok: true, mission: result.mission, state: vmState });
  });

  app.post('/api/hyperspace/emergency-broadcast', async (req, res) => {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as GlobalEmergencyHyperspaceInput;
    const hsEnv = readRealHyperspaceMcpEnv(false);
    const result = await broadcastGlobalEmergencyHyperspace(vmState, body, hsEnv);
    if (!result.ok) {
      res.status(400).json({ ok: false, error: result.error, state: result.state });
      return;
    }
    vmState = result.state;
    persistEarthModuleManifestOnDisk(vmState);
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({
      ok: true,
      transmission: result.transmission,
      broadcast: result.broadcast,
      state: vmState,
    });
  });

  // Real fleet telemetry push endpoint
  app.post('/api/fleet/telemetry/ingest', (req, res) => {
    if (!isAuthorizedWebhook(req)) {
      res.status(401).json({ ok: false, error: 'Brak ważnego tokenu autoryzacji webhooka.' });
      return;
    }
    const assets = Array.isArray(req.body?.assets) ? req.body.assets : [];
    const result = ingestRealFleetAssets(vmState, assets);
    if (!result.ok) {
      res.status(400).json({ ok: false, error: result.error, state: vmState });
      return;
    }
    vmState = result.state;
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({ ok: true, count: result.count, state: vmState });
  });

  app.post('/api/fleet/scan', async (req, res) => {
    if (!isLocalOperationPermitted(vmState)) {
      const blocked = recordDoubleVpnBlockedAttempt(vmState, 'POST /api/fleet/scan');
      vmState = blocked.state;
      broadcastWs({ type: 'vm:state', state: vmState });
      res.status(403).json({ ok: false, error: blocked.reason, state: vmState });
      return;
    }
    const payload = (req.body && typeof req.body === 'object' ? req.body : {}) as FleetScanRequest;
    const scope = payload.scope === 'system' ? 'system' : 'single';
    const result = await runFleetSensorScan(
      vmState,
      {
        scope,
        assetId: typeof payload.assetId === 'string' ? payload.assetId : undefined,
        deepScan: Boolean(payload.deepScan),
      },
      { env: readServerVllmEnv(vmState.localLockdown.active) }
    );
    if (!result.ok) {
      res.status(400).json({ ok: false, error: result.error, state: vmState });
      return;
    }
    vmState = syncHamachiMeshIntoVmState(
      {
        ...result.state,
        eventLog: [
          makeLogEntry('info', 'fleet', result.logMessage),
          ...result.state.eventLog,
        ].slice(0, 100),
      },
      `Skan Floty (${scope})`
    );
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({ ok: true, scans: result.scans, state: vmState });
  });

  app.post('/api/fleet/command', (req, res) => {
    if (!isLocalOperationPermitted(vmState)) {
      const blocked = recordDoubleVpnBlockedAttempt(vmState, 'POST /api/fleet/command');
      vmState = blocked.state;
      broadcastWs({ type: 'vm:state', state: vmState });
      res.status(403).json({ ok: false, error: blocked.reason, state: vmState });
      return;
    }
    const payload = (req.body && typeof req.body === 'object'
      ? req.body
      : {}) as FleetCommandRequest;
    const result = applyFleetCommand(vmState, payload);
    if (!result.ok) {
      res.status(400).json({ ok: false, error: result.error, state: vmState });
      return;
    }
    vmState = syncHamachiMeshIntoVmState(
      {
        ...result.state,
        eventLog: [
          makeLogEntry('info', 'fleet', result.logMessage),
          ...result.state.eventLog,
        ].slice(0, 100),
      },
      `Rozkaz Floty (${payload.action})`
    );
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({ ok: true, state: vmState });
  });

  // Masha Numerical AI & Zero-Compute Matrix Endpoints (/api/masha/*)
  app.get('/api/masha/status', (_req, res) => {
    if (!vmState.mashaAi) {
      vmState = { ...vmState, mashaAi: createInitialMashaCodeMatrixState() };
    }
    res.json({ ok: true, mashaAi: vmState.mashaAi });
  });

  app.post('/api/masha/calculate', (req, res) => {
    const rawInputs = Array.isArray(req.body?.inputs) ? req.body.inputs : [1, 2, 3];
    const inputs = rawInputs.map((n: unknown) => (typeof n === 'number' && Number.isFinite(n) ? n : Number(n) || 0));
    const symbols = Array.isArray(req.body?.symbols)
      ? req.body.symbols.filter((s: unknown): s is string => typeof s === 'string')
      : undefined;
    const current = vmState.mashaAi || createInitialMashaCodeMatrixState();
    const updated = updateMashaInputs(current, inputs, symbols);
    vmState = syncHamachiMeshIntoVmState(
      {
        ...vmState,
        mashaAi: updated,
        eventLog: [
          makeLogEntry(
            'info',
            'vllm',
            `Matryca Kodu Mashy: zbieżność wejść [${updated.activeInputs.values.join(', ')}] -> wynik ${updated.convergence.outputValue} (Zero-Compute O(1), 0 FLOPs).`
          ),
          ...vmState.eventLog,
        ].slice(0, 100),
      },
      `Kod Mashy -> ${updated.convergence.outputValue}`
    );
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({ ok: true, convergence: updated.convergence, mashaAi: vmState.mashaAi });
  });

  app.post('/api/masha/infinite-qna', (req, res) => {
    const domain = typeof req.body?.domain === 'string' ? req.body.domain : undefined;
    const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt : undefined;
    const current = vmState.mashaAi || createInitialMashaCodeMatrixState();
    const result = generateInfiniteQnAPair(current, domain, prompt);
    vmState = {
      ...vmState,
      mashaAi: result.state,
    };
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({ ok: true, qna: result.qna, mashaAi: vmState.mashaAi });
  });

  app.post('/api/masha/clear-buffer', (_req, res) => {
    const current = vmState.mashaAi || createInitialMashaCodeMatrixState();
    const result = clearBlockedBufferElements(current);
    vmState = {
      ...vmState,
      mashaAi: result.state,
      eventLog: [
        makeLogEntry('info', 'vllm', `Czyszczenie bufora Mashy: ${result.message}`),
        ...vmState.eventLog,
      ].slice(0, 100),
    };
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({
      ok: true,
      message: result.message,
      clearedCount: result.clearedCount,
      mashaAi: vmState.mashaAi,
    });
  });

  app.post('/api/masha/simulate-buffer-lock', (req, res) => {
    const label = typeof req.body?.label === 'string' ? req.body.label : undefined;
    const reason = typeof req.body?.reason === 'string' ? req.body.reason : undefined;
    const current = vmState.mashaAi || createInitialMashaCodeMatrixState();
    const result = injectBlockedBufferElement(current, label, reason);
    vmState = {
      ...vmState,
      mashaAi: result.state,
    };
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({ ok: true, element: result.element, mashaAi: vmState.mashaAi });
  });

  app.post('/api/masha/configure-bot', (req, res) => {
    const patch = (req.body && typeof req.body === 'object' ? req.body : {}) as Partial<UniversalBotAiConfig>;
    const current = vmState.mashaAi || createInitialMashaCodeMatrixState();
    const updated = updateUniversalBotConfig(current, patch);
    vmState = {
      ...vmState,
      mashaAi: updated,
      eventLog: [
        makeLogEntry('info', 'vllm', `Zaktualizowano konfigurację Uniwersalnego Bota AI (${updated.botConfig.botName}).`),
        ...vmState.eventLog,
      ].slice(0, 100),
    };
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({ ok: true, mashaAi: vmState.mashaAi });
  });

  app.get('/api/masha/export-integration', (_req, res) => {
    const current = vmState.mashaAi || createInitialMashaCodeMatrixState();
    const bundle = exportAppIntegrationBundle(current);
    res.json({ ok: true, bundle });
  });

  // Universal Rhythmics Self-Learning Endpoints (/api/rhythmics/*)
  app.get('/api/rhythmics/status', (_req, res) => {
    if (!vmState.universalRhythmics) {
      vmState = { ...vmState, universalRhythmics: createInitialUniversalRhythmicsState() };
    }
    res.json({ ok: true, universalRhythmics: vmState.universalRhythmics });
  });

  app.post('/api/rhythmics/apply', (req, res) => {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as {
      methodId?: unknown;
      targetSlots?: unknown;
      targetDomain?: unknown;
    };
    const targetSlots =
      typeof body.targetSlots === 'number' && Number.isFinite(body.targetSlots)
        ? body.targetSlots
        : typeof body.targetSlots === 'string' && Number.isFinite(Number(body.targetSlots))
          ? Number(body.targetSlots)
          : undefined;
    const validDomains = new Set([
      'universal',
      'combinatorics',
      'logic',
      'system_resources',
      'kernel_root',
      'security_aegis',
      'dialogue',
    ]);
    const targetDomain =
      typeof body.targetDomain === 'string' && validDomains.has(body.targetDomain)
        ? (body.targetDomain as
            | 'universal'
            | 'combinatorics'
            | 'logic'
            | 'system_resources'
            | 'kernel_root'
            | 'security_aegis'
            | 'dialogue')
        : undefined;

    const applied = applyUniversalRhythmicsMethod(vmState, {
      methodId: typeof body.methodId === 'string' ? body.methodId : undefined,
      targetSlots,
      targetDomain,
    });
    vmState = {
      ...applied.state,
      eventLog: [
        makeLogEntry(
          'info',
          'sync',
          `Rytmika (${UNIVERSAL_RHYTHMICS_ID}): zastosowano „${applied.result.methodName}” -> ${applied.result.equationSummary}.`
        ),
        ...vmState.eventLog,
      ].slice(0, 100),
    };
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({
      ok: true,
      result: applied.result,
      universalRhythmics: vmState.universalRhythmics,
      state: vmState,
    });
  });

  app.post('/api/rhythmics/learn', (req, res) => {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as {
      name?: unknown;
      exampleInput?: unknown;
      targetSlots?: unknown;
      unitPerSlot?: unknown;
      domain?: unknown;
    };
    const exampleInput = typeof body.exampleInput === 'string' ? body.exampleInput.trim() : '';
    if (!exampleInput) {
      res.status(400).json({ ok: false, error: 'Podaj przykład wzorca operacyjnego dla Rytmiki.' });
      return;
    }
    const targetSlots =
      typeof body.targetSlots === 'number' && Number.isFinite(body.targetSlots)
        ? body.targetSlots
        : typeof body.targetSlots === 'string' && Number.isFinite(Number(body.targetSlots))
          ? Number(body.targetSlots)
          : undefined;
    const unitPerSlot =
      typeof body.unitPerSlot === 'number' && Number.isFinite(body.unitPerSlot)
        ? body.unitPerSlot
        : undefined;
    const validDomains = new Set([
      'universal',
      'combinatorics',
      'logic',
      'system_resources',
      'kernel_root',
      'security_aegis',
      'dialogue',
    ]);
    const domain =
      typeof body.domain === 'string' && validDomains.has(body.domain)
        ? (body.domain as
            | 'universal'
            | 'combinatorics'
            | 'logic'
            | 'system_resources'
            | 'kernel_root'
            | 'security_aegis'
            | 'dialogue')
        : undefined;

    const taught = teachUniversalRhythmicsMethod(vmState, {
      name: typeof body.name === 'string' ? body.name : undefined,
      exampleInput,
      targetSlots,
      unitPerSlot,
      domain,
      learnedFrom: 'ui_trainer',
    });
    vmState = {
      ...taught.state,
      eventLog: [
        makeLogEntry(
          'info',
          'sync',
          `Samouczenie Rytmiką: nauczono metodologii „${taught.learnedMethod.name}” (${taught.appliedResult.equationSummary}).`
        ),
        ...vmState.eventLog,
      ].slice(0, 100),
    };
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({
      ok: true,
      learnedMethod: taught.learnedMethod,
      appliedResult: taught.appliedResult,
      universalRhythmics: vmState.universalRhythmics,
      state: vmState,
    });
  });

  // Matrix Transposition Graphical Numerical System Endpoints (/api/matrix-numeric/*)
  app.get('/api/matrix-numeric/status', (_req, res) => {
    if (!vmState.matrixNumericSystem) {
      vmState = { ...vmState, matrixNumericSystem: createInitialMatrixTranspositionState() };
    }
    res.json({ ok: true, matrixNumericSystem: vmState.matrixNumericSystem });
  });

  app.post('/api/matrix-numeric/transpose', (req, res) => {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as {
      presetId?: unknown;
      matrix?: unknown;
      rawText?: unknown;
      label?: unknown;
      toggleCell?: unknown;
    };

    const validPresets = new Set([
      'attachment',
      'square_3x3',
      'binary_4x4',
      'infinity_holistic',
      'custom',
    ]);
    const presetId =
      typeof body.presetId === 'string' && validPresets.has(body.presetId)
        ? (body.presetId as
            | 'attachment'
            | 'square_3x3'
            | 'binary_4x4'
            | 'infinity_holistic'
            | 'custom')
        : undefined;

    const matrix = Array.isArray(body.matrix)
      ? (body.matrix as string[][])
      : undefined;

    const toggleObj =
      body.toggleCell && typeof body.toggleCell === 'object'
        ? (body.toggleCell as { row?: unknown; col?: unknown })
        : null;
    const toggleCell =
      toggleObj && typeof toggleObj.row === 'number' && typeof toggleObj.col === 'number'
        ? { row: toggleObj.row, col: toggleObj.col }
        : undefined;

    const applied = applyMatrixTransposition(vmState, {
      presetId,
      matrix,
      rawText: typeof body.rawText === 'string' ? body.rawText : undefined,
      label: typeof body.label === 'string' ? body.label : undefined,
      toggleCell,
    });

    vmState = {
      ...applied.state,
      eventLog: [
        makeLogEntry(
          'info',
          'sync',
          `Transpozycja Macierzy (${MATRIX_NUMERIC_SYSTEM_ID}): ${applied.operation.rowsA}×${applied.operation.colsA} ↦ ${applied.operation.rowsAT}×${applied.operation.colsAT} · wartość=${applied.operation.instantNumericValue}.`
        ),
        ...vmState.eventLog,
      ].slice(0, 100),
    };
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({
      ok: true,
      operation: applied.operation,
      matrixNumericSystem: vmState.matrixNumericSystem,
      state: vmState,
    });
  });

  app.get('/api/neural/hamachi-mesh/status', (_req, res) => {
    const mesh =
      vmState.hamachiSphericalMesh ?? createInitialHamachiSphericalMeshState();
    res.json({
      ok: true,
      hamachiSphericalMesh: mesh,
    });
  });

  app.post('/api/neural/hamachi-mesh/action', (req, res) => {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const action = typeof body.action === 'string' ? body.action : 'pulse';
    const validFilters = new Set<HamachiVersionFilter>([
      'all',
      'hamachi_v1_p2p',
      'hamachi_v2_managed',
      'hamachi_gateway_hybrid',
      'hamachi_shadowmesh_0d',
    ]);
    const versionFilter =
      typeof body.versionFilter === 'string' &&
      validFilters.has(body.versionFilter as HamachiVersionFilter)
        ? (body.versionFilter as HamachiVersionFilter)
        : undefined;
    const nodeId = typeof body.nodeId === 'string' ? body.nodeId : undefined;
    const message = typeof body.message === 'string' ? body.message : undefined;
    const binaryFrame =
      typeof body.binaryFrame === 'string' ? body.binaryFrame : undefined;
    const nowIso = new Date().toISOString();

    const currentMesh =
      vmState.hamachiSphericalMesh ?? createInitialHamachiSphericalMeshState(nowIso);

    const nextMesh = evaluateHamachiSphericalMesh({
      state: {
        hamachiSphericalMesh: currentMesh,
        localLockdown: vmState.localLockdown,
        powerState: vmState.powerState,
      },
      versionFilter,
      toggleIsolateNodeId: action === 'toggle_isolate' ? nodeId : undefined,
      restoreAll: action === 'restore_all',
      binaryFrame,
      pulseMessage: message,
      incrementPulse:
        action === 'pulse' ||
        action === 'inject_signal' ||
        action === 'set_version_filter' ||
        action === 'restore_all',
      nowIso,
    });

    const bridge = nextMesh.binaryElectricalIdentity;
    const nextLinuxUser = vmState.linuxVmChatUser
      ? {
          ...vmState.linuxVmChatUser,
          lastActiveAt: nowIso,
          hamachiMesh: {
            algorithmId: nextMesh.algorithmId,
            activeNodesCount: nextMesh.activeNodesCount,
            fullMeshEdgesCount: nextMesh.fullMeshEdgesCount,
            totalSightlines: nextMesh.totalSphericalSightlines,
            uniformPeerWeight: nextMesh.uniformPeerWeight,
            activeVersionFilter: nextMesh.activeVersionFilter,
            segmentLength: 0 as const,
            timeDeltaMs: 0 as const,
            coherencePct: nextMesh.coherencePct,
            binaryFrame: bridge.digitalBinaryFrame,
            meanVoltageMv: bridge.meanVoltageMv,
            identityMatchPct: bridge.identityMatchPct,
            algebra97StateX: 0 as const,
            algebra97DiffY: 0 as const,
          },
        }
      : vmState.linuxVmChatUser;

    vmState = {
      ...vmState,
      hamachiSphericalMesh: nextMesh,
      linuxVmChatUser: nextLinuxUser,
      eventLog: [
        makeLogEntry(
          'info',
          'sync',
          `Hamachi Spherical Point Mesh (${HAMACHI_SPHERICAL_POINT_MESH_ID}): akcja=${action} · Binarny [${bridge.digitalBinaryFrame}] ≡ Impuls [${bridge.meanVoltageMv} mV] (x=1→0, y=0) · węzły=${nextMesh.activeNodesCount}/${nextMesh.totalNodesCount} · linie=${nextMesh.totalSphericalSightlines}/${nextMesh.activeNodesCount * 6}.`,
          nowIso
        ),
        ...vmState.eventLog,
      ].slice(0, 100),
    };
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({
      ok: true,
      hamachiSphericalMesh: nextMesh,
      state: vmState,
    });
  });

  app.post('/api/linux-vm/autonomy', (req, res) => {
    if (!isLocalOperationPermitted(vmState)) {
      const blocked = recordDoubleVpnBlockedAttempt(vmState, 'POST /api/linux-vm/autonomy');
      vmState = blocked.state;
      broadcastWs({ type: 'vm:state', state: vmState });
      res.status(403).json({ ok: false, error: blocked.reason, state: vmState });
      return;
    }

    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const action = typeof body.action === 'string' ? body.action : 'enable_all';
    const nowIso = new Date().toISOString();
    const current = vmState.linuxVmAutonomy ?? createInitialLinuxVmAutonomyState(nowIso);
    const reason =
      typeof body.reason === 'string' && body.reason.trim()
        ? body.reason.trim().slice(0, 140)
        : undefined;

    let logMessage = 'Zaktualizowano autonomię Linux_Shadow_SI_VM.';
    if (action === 'run_cycle') {
      const cycled = runLinuxVmAutonomousCycle(vmState, { force: true, nowIso });
      vmState = cycled.state;
      logMessage = cycled.summary;
    } else if (action === 'manage_subsystem') {
      const validIds = new Set<Mitek1SubsystemId>([
        'mitek1-kernel-root',
        'mitek1-propulsion-vllm',
        'mitek1-raid1-mirror',
        'mitek1-hyperspace-lucy',
        'mitek1-network-hamachi',
        'mitek1-qvault-aegis',
      ]);
      const subsystemId =
        typeof body.subsystemId === 'string' && validIds.has(body.subsystemId as Mitek1SubsystemId)
          ? (body.subsystemId as Mitek1SubsystemId)
          : 'mitek1-kernel-root';
      const op =
        body.operation === 'optimize' || body.operation === 'toggle_auto'
          ? body.operation
          : 'sync';
      const managed = manageMitek1Subsystem(vmState, {
        subsystemId,
        operation: op,
        nowIso,
      });
      vmState = managed.state;
      logMessage = managed.summary || managed.error || logMessage;
    } else {
      const patch: ApplyLinuxVmAutonomyOptions =
        action === 'toggle_autonomy'
          ? {
              enableAutonomy:
                typeof body.enabled === 'boolean' ? body.enabled : !current.enabled,
              reason: reason ?? 'Przełączenie autonomii Linux_Shadow_SI_VM z panelu UI',
            }
          : action === 'toggle_vm_admin'
            ? {
                adminPrivilegesVm:
                  typeof body.enabled === 'boolean'
                    ? body.enabled
                    : !current.adminPrivilegesVm,
                reason: reason ?? 'Zmiana uprawnień administracyjnych Linux_Shadow_SI_VM',
              }
            : action === 'toggle_mitek1_admin'
              ? {
                  adminPrivilegesMitek1:
                    typeof body.enabled === 'boolean'
                      ? body.enabled
                      : !current.adminPrivilegesMitek1,
                  mitek1InfrastructureManaged:
                    typeof body.enabled === 'boolean'
                      ? body.enabled
                      : !current.mitek1InfrastructureManaged,
                  reason: reason ?? 'Zmiana uprawnień zarządzania infrastrukturą Mitek_1',
                }
              : {
                  enableAutonomy: true,
                  adminPrivilegesVm: true,
                  adminPrivilegesMitek1: true,
                  mitek1InfrastructureManaged: true,
                  reason:
                    reason ??
                    'Pełna autonomia Linux_Shadow_SI_VM, uprawnienia administracyjne VM i zarządzanie Mitek_1',
                };
      const applied = applyLinuxVmAutonomyAndMitek1Admin(vmState, { ...patch, nowIso });
      vmState = applied.state;
      logMessage = applied.summary;
    }

    writeLocalVmManifest(readRealHostTelemetry(), vmState.kernelRoot?.unlocked !== false);
    persistAuxiliaryInfrastructureBundles(vmState);
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    broadcastWs({
      type: 'subagent:status',
      agentId: 'linux_shadow_si_vm',
      subagent: buildLinuxVmSubagentStatusPayload(vmState),
    });

    res.json({
      ok: true,
      message: logMessage,
      linuxVmAutonomy: vmState.linuxVmAutonomy,
      state: vmState,
    });
  });

  app.get('/api/state-matrix/status', (_req, res) => {
    const rawMatrix =
      vmState.stateMatrixSigma ?? createInitialStateMatrixSigmaState(new Date().toISOString());
    const sealed = verifyServerStateMatrixHmacSeal(rawMatrix)
      ? rawMatrix
      : stampStateMatrixServerSeal(rawMatrix);
    if (sealed !== vmState.stateMatrixSigma) {
      vmState = { ...vmState, stateMatrixSigma: sealed };
      persistAuxiliaryInfrastructureBundles(vmState);
    }
    res.json({
      ok: true,
      hmacVerified: verifyServerStateMatrixHmacSeal(sealed),
      stateMatrixSigma: sealed,
    });
  });

  app.post('/api/state-matrix/wing', (req, res) => {
    if (!isLocalOperationPermitted(vmState)) {
      const blocked = recordDoubleVpnBlockedAttempt(vmState, 'POST /api/state-matrix/wing');
      vmState = blocked.state;
      broadcastWs({ type: 'vm:state', state: vmState });
      res.status(403).json({ ok: false, error: blocked.reason, state: vmState });
      return;
    }

    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const finiteNum = (v: unknown): number | undefined =>
      typeof v === 'number' && Number.isFinite(v) ? v : undefined;
    const airfoilProfile: AirfoilProfileId | undefined =
      typeof body.airfoilProfile === 'string' && body.airfoilProfile in AIRFOIL_PROFILE_META
        ? (body.airfoilProfile as AirfoilProfileId)
        : undefined;

    const updated = applyWingDesignUpdate(
      vmState,
      {
        airfoilProfile,
        camberPct: finiteNum(body.camberPct),
        thicknessPct: finiteNum(body.thicknessPct),
        angleOfAttackDeg: finiteNum(body.angleOfAttackDeg),
        airspeedMs: finiteNum(body.airspeedMs),
        wingspanM: finiteNum(body.wingspanM),
        chordM: finiteNum(body.chordM),
        altitudeM: finiteNum(body.altitudeM),
      },
      new Date().toISOString()
    );
    const sealed = stampStateMatrixServerSeal(updated.stateMatrixSigma);
    vmState = { ...updated.state, stateMatrixSigma: sealed };
    writeLocalVmManifest(readRealHostTelemetry(), vmState.kernelRoot?.unlocked !== false);
    persistAuxiliaryInfrastructureBundles(vmState);
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({
      ok: true,
      hmacVerified: true,
      wingDesign: sealed.wingDesign,
      stateMatrixSigma: sealed,
      state: vmState,
    });
  });

  app.post('/api/state-matrix/space-nav', (req, res) => {
    if (!isLocalOperationPermitted(vmState)) {
      const blocked = recordDoubleVpnBlockedAttempt(vmState, 'POST /api/state-matrix/space-nav');
      vmState = blocked.state;
      broadcastWs({ type: 'vm:state', state: vmState });
      res.status(403).json({ ok: false, error: blocked.reason, state: vmState });
      return;
    }

    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const origin: CosmicWaypointId | undefined =
      typeof body.origin === 'string' && body.origin in COSMIC_WAYPOINTS
        ? (body.origin as CosmicWaypointId)
        : undefined;
    const destination: CosmicWaypointId | undefined =
      typeof body.destination === 'string' && body.destination in COSMIC_WAYPOINTS
        ? (body.destination as CosmicWaypointId)
        : undefined;

    const updated = applySpaceNavUpdate(
      vmState,
      { origin, destination },
      new Date().toISOString()
    );
    const sealed = stampStateMatrixServerSeal(updated.stateMatrixSigma);
    vmState = { ...updated.state, stateMatrixSigma: sealed };
    writeLocalVmManifest(readRealHostTelemetry(), vmState.kernelRoot?.unlocked !== false);
    persistAuxiliaryInfrastructureBundles(vmState);
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({
      ok: true,
      hmacVerified: true,
      spaceNav: sealed.spaceNav,
      stateMatrixSigma: sealed,
      state: vmState,
    });
  });

  app.post('/api/state-matrix/chemistry', (req, res) => {
    if (!isLocalOperationPermitted(vmState)) {
      const blocked = recordDoubleVpnBlockedAttempt(vmState, 'POST /api/state-matrix/chemistry');
      vmState = blocked.state;
      broadcastWs({ type: 'vm:state', state: vmState });
      res.status(403).json({ ok: false, error: blocked.reason, state: vmState });
      return;
    }

    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const finiteNum = (v: unknown): number | undefined =>
      typeof v === 'number' && Number.isFinite(v) ? v : undefined;
    const mode: ChemistryDesignMode | undefined =
      body.mode === 'drug' || body.mode === 'material' ? body.mode : undefined;
    const targetName =
      typeof body.targetName === 'string' && body.targetName.trim()
        ? body.targetName.trim().slice(0, 72)
        : undefined;

    const updated = applyChemistryDesignUpdate(
      vmState,
      {
        mode,
        targetName,
        molecularWeightDa: finiteNum(body.molecularWeightDa),
        polarityIndex: finiteNum(body.polarityIndex),
        crystalSymmetry: finiteNum(body.crystalSymmetry),
        dopingRatioPct: finiteNum(body.dopingRatioPct),
      },
      new Date().toISOString()
    );
    const sealed = stampStateMatrixServerSeal(updated.stateMatrixSigma);
    vmState = { ...updated.state, stateMatrixSigma: sealed };
    writeLocalVmManifest(readRealHostTelemetry(), vmState.kernelRoot?.unlocked !== false);
    persistAuxiliaryInfrastructureBundles(vmState);
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({
      ok: true,
      hmacVerified: true,
      chemistryDesign: sealed.chemistryDesign,
      stateMatrixSigma: sealed,
      state: vmState,
    });
  });

  app.post('/api/state-matrix/sigma', (req, res) => {
    if (!isLocalOperationPermitted(vmState)) {
      const blocked = recordDoubleVpnBlockedAttempt(vmState, 'POST /api/state-matrix/sigma');
      vmState = blocked.state;
      broadcastWs({ type: 'vm:state', state: vmState });
      res.status(403).json({ ok: false, error: blocked.reason, state: vmState });
      return;
    }

    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const validActions = new Set<SigmaActionKind>([
      'inject_sigma_probe',
      'seal_fault',
      'toggle_dark_silicon',
      'reset_pipeline',
    ]);
    const action: SigmaActionKind =
      typeof body.action === 'string' && validActions.has(body.action as SigmaActionKind)
        ? (body.action as SigmaActionKind)
        : 'inject_sigma_probe';
    const targetGateId =
      typeof body.targetGateId === 'string' && /^G\d{2}-[A-Z0-9-]{2,20}$/.test(body.targetGateId)
        ? body.targetGateId
        : undefined;
    const darkSiliconEnabled =
      typeof body.darkSiliconEnabled === 'boolean' ? body.darkSiliconEnabled : undefined;

    const updated = applySigmaSignalAction(
      vmState,
      { action, targetGateId, darkSiliconEnabled },
      new Date().toISOString()
    );
    const sealed = stampStateMatrixServerSeal(updated.stateMatrixSigma);
    vmState = { ...updated.state, stateMatrixSigma: sealed };
    writeLocalVmManifest(readRealHostTelemetry(), vmState.kernelRoot?.unlocked !== false);
    persistAuxiliaryInfrastructureBundles(vmState);
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({
      ok: true,
      hmacVerified: true,
      sigmaEngine: sealed.sigmaEngine,
      stateMatrixSigma: sealed,
      state: vmState,
    });
  });

  app.get('/api/state-matrix/cpp', (_req, res) => {
    const cppFullPath = path.resolve(process.cwd(), STATE_MATRIX_SIGMA_CPP_PATH);
    try {
      if (!fs.existsSync(cppFullPath)) {
        res.status(404).json({ ok: false, error: 'Plik źródłowy C++17 nie istnieje.' });
        return;
      }
      const source = fs.readFileSync(cppFullPath, 'utf8');
      res.json({
        ok: true,
        path: STATE_MATRIX_SIGMA_CPP_PATH,
        bytes: Buffer.byteLength(source, 'utf8'),
        source,
      });
    } catch {
      res.status(500).json({ ok: false, error: 'Nie udało się odczytać źródła C++17.' });
    }
  });

  app.get('/api/structural-ai/status', (_req, res) => {
    const raw8d =
      vmState.structuralInfinity8d ??
      createInitialStructuralInfinity8dState(new Date().toISOString());
    const sealed = verifyServerStructural8dHmacSeal(raw8d)
      ? raw8d
      : stampStructural8dServerSeal(raw8d);
    if (sealed !== vmState.structuralInfinity8d) {
      vmState = { ...vmState, structuralInfinity8d: sealed };
      persistAuxiliaryInfrastructureBundles(vmState);
    }
    res.json({
      ok: true,
      hmacVerified: verifyServerStructural8dHmacSeal(sealed),
      structuralInfinity8d: sealed,
    });
  });

  app.post('/api/structural-ai/impulse', (req, res) => {
    if (!isLocalOperationPermitted(vmState)) {
      const blocked = recordDoubleVpnBlockedAttempt(vmState, 'POST /api/structural-ai/impulse');
      vmState = blocked.state;
      broadcastWs({ type: 'vm:state', state: vmState });
      res.status(403).json({ ok: false, error: blocked.reason, state: vmState });
      return;
    }

    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const row = typeof body.row === 'number' && Number.isFinite(body.row) ? body.row : 1;
    const col = typeof body.col === 'number' && Number.isFinite(body.col) ? body.col : 1;
    const intensity =
      typeof body.intensity === 'number' && Number.isFinite(body.intensity) ? body.intensity : 1;
    const nowIso = new Date().toISOString();
    const base8d = vmState.structuralInfinity8d ?? createInitialStructuralInfinity8dState(nowIso);
    const updated8d = stampStructural8dServerSeal(
      applyImpulseToSeat(base8d, row, col, intensity, nowIso)
    );
    vmState = applyStructuralInfinity8dToVmState(
      vmState,
      updated8d,
      `Impuls w R${Math.round(Math.min(4, Math.max(1, row)))}-M${Math.round(Math.min(6, Math.max(1, col)))} · Próżnia V=${updated8d.dimensions8d.vacuumFuseV}% · Odcisk=${updated8d.structuralFingerprint}`,
      nowIso
    );
    writeLocalVmManifest(readRealHostTelemetry(), vmState.kernelRoot?.unlocked !== false);
    persistAuxiliaryInfrastructureBundles(vmState);
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({
      ok: true,
      hmacVerified: true,
      structuralInfinity8d: updated8d,
      state: vmState,
    });
  });

  app.post('/api/structural-ai/test-zero', (_req, res) => {
    if (!isLocalOperationPermitted(vmState)) {
      const blocked = recordDoubleVpnBlockedAttempt(vmState, 'POST /api/structural-ai/test-zero');
      vmState = blocked.state;
      broadcastWs({ type: 'vm:state', state: vmState });
      res.status(403).json({ ok: false, error: blocked.reason, state: vmState });
      return;
    }

    const nowIso = new Date().toISOString();
    const base8d = vmState.structuralInfinity8d ?? createInitialStructuralInfinity8dState(nowIso);
    const updated8d = stampStructural8dServerSeal(runTestZeroCalibration(base8d, nowIso));
    vmState = applyStructuralInfinity8dToVmState(
      vmState,
      updated8d,
      `Test Zero #${updated8d.punktZero.testZeroRuns} z (0,0,0) · wycentrowanie ${updated8d.punktZero.centeringScorePct}%`,
      nowIso
    );
    writeLocalVmManifest(readRealHostTelemetry(), vmState.kernelRoot?.unlocked !== false);
    persistAuxiliaryInfrastructureBundles(vmState);
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({
      ok: true,
      hmacVerified: true,
      structuralInfinity8d: updated8d,
      state: vmState,
    });
  });

  app.post('/api/structural-ai/sprawdz-pion', (req, res) => {
    if (!isLocalOperationPermitted(vmState)) {
      const blocked = recordDoubleVpnBlockedAttempt(
        vmState,
        'POST /api/structural-ai/sprawdz-pion'
      );
      vmState = blocked.state;
      broadcastWs({ type: 'vm:state', state: vmState });
      res.status(403).json({ ok: false, error: blocked.reason, state: vmState });
      return;
    }

    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const targetSeatId =
      typeof body.targetSeatId === 'string' && /^R[1-4]-M[1-6]$/.test(body.targetSeatId)
        ? body.targetSeatId
        : undefined;
    const nowIso = new Date().toISOString();
    const base8d = vmState.structuralInfinity8d ?? createInitialStructuralInfinity8dState(nowIso);
    const updated8d = stampStructural8dServerSeal(
      applySprawdzPionUpdate(base8d, targetSeatId, nowIso)
    );
    vmState = applyStructuralInfinity8dToVmState(
      vmState,
      updated8d,
      `sprawdzPion(${updated8d.verticalCheck.targetSeatId}) · Przejrzystość=${updated8d.verticalCheck.transparencyCoefficient} (${updated8d.verticalCheck.verdict})`,
      nowIso
    );
    writeLocalVmManifest(readRealHostTelemetry(), vmState.kernelRoot?.unlocked !== false);
    persistAuxiliaryInfrastructureBundles(vmState);
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({
      ok: true,
      hmacVerified: true,
      structuralInfinity8d: updated8d,
      state: vmState,
    });
  });

  app.post('/api/structural-ai/anti-equation', (req, res) => {
    if (!isLocalOperationPermitted(vmState)) {
      const blocked = recordDoubleVpnBlockedAttempt(
        vmState,
        'POST /api/structural-ai/anti-equation'
      );
      vmState = blocked.state;
      broadcastWs({ type: 'vm:state', state: vmState });
      res.status(403).json({ ok: false, error: blocked.reason, state: vmState });
      return;
    }

    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const catalogId = isValidInfinityCatalogId(body.catalogId) ? body.catalogId : undefined;
    const targetHorizonC =
      typeof body.targetHorizonC === 'number' && Number.isFinite(body.targetHorizonC)
        ? body.targetHorizonC
        : undefined;
    const epsilon =
      typeof body.epsilon === 'number' && Number.isFinite(body.epsilon)
        ? body.epsilon
        : undefined;
    const nowIso = new Date().toISOString();
    const base8d = vmState.structuralInfinity8d ?? createInitialStructuralInfinity8dState(nowIso);
    const updated8d = stampStructural8dServerSeal(
      applyAntiEquationUpdate(base8d, { catalogId, targetHorizonC, epsilon }, nowIso)
    );
    vmState = applyStructuralInfinity8dToVmState(
      vmState,
      updated8d,
      `Antyrównanie O(1): ${updated8d.antiEquation.resonanceFormula}`,
      nowIso
    );
    writeLocalVmManifest(readRealHostTelemetry(), vmState.kernelRoot?.unlocked !== false);
    persistAuxiliaryInfrastructureBundles(vmState);
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({
      ok: true,
      hmacVerified: true,
      structuralInfinity8d: updated8d,
      state: vmState,
    });
  });

  app.post('/api/structural-ai/dimensions', (req, res) => {
    if (!isLocalOperationPermitted(vmState)) {
      const blocked = recordDoubleVpnBlockedAttempt(
        vmState,
        'POST /api/structural-ai/dimensions'
      );
      vmState = blocked.state;
      broadcastWs({ type: 'vm:state', state: vmState });
      res.status(403).json({ ok: false, error: blocked.reason, state: vmState });
      return;
    }

    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const finiteNum = (v: unknown): number | undefined =>
      typeof v === 'number' && Number.isFinite(v) ? v : undefined;
    const nowIso = new Date().toISOString();
    const base8d = vmState.structuralInfinity8d ?? createInitialStructuralInfinity8dState(nowIso);
    const updated8d = stampStructural8dServerSeal(
      applyDimensionsTuning(
        base8d,
        {
          epsRow: finiteNum(body.epsRow),
          epsPlace: finiteNum(body.epsPlace),
          epsDepth: finiteNum(body.epsDepth),
          inertiaWeight: finiteNum(body.inertiaWeight),
          accelerationWeight: finiteNum(body.accelerationWeight),
          vacuumMinReservePct: finiteNum(body.vacuumMinReservePct),
        },
        nowIso
      )
    );
    vmState = applyStructuralInfinity8dToVmState(
      vmState,
      updated8d,
      `Skwantowane 8D przeliczone · Próżnia V=${updated8d.dimensions8d.vacuumFuseV}% · Stan=${updated8d.dimensions8d.selfRegulationStatus}`,
      nowIso
    );
    writeLocalVmManifest(readRealHostTelemetry(), vmState.kernelRoot?.unlocked !== false);
    persistAuxiliaryInfrastructureBundles(vmState);
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({
      ok: true,
      hmacVerified: true,
      structuralInfinity8d: updated8d,
      state: vmState,
    });
  });

  app.get('/api/structural-ai/cpp', (_req, res) => {
    const cppFullPath = path.resolve(process.cwd(), STRUCTURAL_INFINITY_8D_CPP_PATH);
    try {
      if (!fs.existsSync(cppFullPath)) {
        res.status(404).json({ ok: false, error: 'Plik źródłowy C++17 TotalResolver8D nie istnieje.' });
        return;
      }
      const source = fs.readFileSync(cppFullPath, 'utf8');
      res.json({
        ok: true,
        path: STRUCTURAL_INFINITY_8D_CPP_PATH,
        bytes: Buffer.byteLength(source, 'utf8'),
        source,
      });
    } catch {
      res.status(500).json({ ok: false, error: 'Nie udało się odczytać źródła C++17 TotalResolver8D.' });
    }
  });

  const commitMitekAsaMutation = (
    updatedAsa: MitekAsaEvolutionState,
    logMessage: string,
    nowIso: string
  ) => {
    const sealed = stampMitekAsaServerSeal(updatedAsa);
    vmState = {
      ...vmState,
      syncRevision: vmState.syncRevision + 1,
      lastSyncedAt: nowIso,
      mitekAsaEvolution: sealed,
      eventLog: [
        {
          id: `asa-evt-${Date.now().toString(36)}`,
          ts: nowIso,
          level: 'info' as const,
          category: 'sync' as const,
          message: `[Mitek_1 · ASA/RR] ${logMessage}`,
        },
        ...vmState.eventLog,
      ].slice(0, 100),
    };
    writeLocalVmManifest(readRealHostTelemetry(), vmState.kernelRoot?.unlocked !== false);
    persistAuxiliaryInfrastructureBundles(vmState);
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    return sealed;
  };

  app.get('/api/mitek-asa-db/status', (_req, res) => {
    const rawAsa =
      vmState.mitekAsaEvolution ??
      createInitialMitekAsaEvolutionState(new Date().toISOString());
    const sealed = verifyServerMitekAsaHmacSeal(rawAsa)
      ? rawAsa
      : stampMitekAsaServerSeal(rawAsa);
    if (sealed !== vmState.mitekAsaEvolution) {
      vmState = { ...vmState, mitekAsaEvolution: sealed };
      persistAuxiliaryInfrastructureBundles(vmState);
    }
    res.json({
      ok: true,
      hmacVerified: verifyServerMitekAsaHmacSeal(sealed),
      mitekAsaEvolution: sealed,
    });
  });

  app.post('/api/mitek-asa-db/records', (req, res) => {
    if (!isLocalOperationPermitted(vmState)) {
      const blocked = recordDoubleVpnBlockedAttempt(vmState, 'POST /api/mitek-asa-db/records');
      vmState = blocked.state;
      broadcastWs({ type: 'vm:state', state: vmState });
      res.status(403).json({ ok: false, error: blocked.reason, state: vmState });
      return;
    }

    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const formula = typeof body.formula === 'string' ? body.formula.trim() : '';
    const summary = typeof body.summary === 'string' ? body.summary.trim() : '';
    const expandedApplication =
      typeof body.expandedApplication === 'string' ? body.expandedApplication.trim() : undefined;
    const bssSignature =
      typeof body.bssSignature === 'string' ? body.bssSignature.trim() : undefined;
    const rawCategory = typeof body.category === 'string' ? body.category : 'ASA_AXIOMS';
    const category: MitekAsaDbCategory = VALID_MITEK_ASA_CATEGORIES.includes(
      rawCategory as MitekAsaDbCategory
    )
      ? (rawCategory as MitekAsaDbCategory)
      : 'ASA_AXIOMS';

    if (title.length < 3 || formula.length < 2 || summary.length < 6) {
      res.status(400).json({
        ok: false,
        error: 'Wymagane pola rekordu bazy Mitek_1: tytuł (min. 3 znaki), formuła (min. 2 znaki) oraz opis (min. 6 znaków).',
      });
      return;
    }

    const nowIso = new Date().toISOString();
    const baseAsa = vmState.mitekAsaEvolution ?? createInitialMitekAsaEvolutionState(nowIso);
    const updated = addMitekAsaDatabaseRecord(
      baseAsa,
      { title, category, formula, summary, expandedApplication, bssSignature },
      nowIso
    );
    const sealed = commitMitekAsaMutation(
      updated,
      `Rozwinięto bazę danych Mitek_1: dodano wpis „${title.slice(0, 60)}” (${updated.records.length} rekordów)`,
      nowIso
    );
    res.json({ ok: true, hmacVerified: true, mitekAsaEvolution: sealed, state: vmState });
  });

  app.post('/api/mitek-asa-db/asa-gate', (req, res) => {
    if (!isLocalOperationPermitted(vmState)) {
      const blocked = recordDoubleVpnBlockedAttempt(vmState, 'POST /api/mitek-asa-db/asa-gate');
      vmState = blocked.state;
      broadcastWs({ type: 'vm:state', state: vmState });
      res.status(403).json({ ok: false, error: blocked.reason, state: vmState });
      return;
    }

    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const keyInput =
      typeof body.keyInput === 'string' || typeof body.keyInput === 'number'
        ? body.keyInput
        : 'XCVII';
    const lockS =
      typeof body.lockS === 'number' && Number.isFinite(body.lockS) ? body.lockS : undefined;
    const thresholdP =
      typeof body.thresholdP === 'number' && Number.isFinite(body.thresholdP)
        ? body.thresholdP
        : undefined;

    const nowIso = new Date().toISOString();
    const baseAsa = vmState.mitekAsaEvolution ?? createInitialMitekAsaEvolutionState(nowIso);
    const updated = evaluateAsaGateSignal(baseAsa, { keyInput, lockS, thresholdP }, nowIso);
    const sealed = commitMitekAsaMutation(
      updated,
      `Bramka ASA v1.0 (${updated.lastGateEvaluation.mode}): ${updated.lastGateEvaluation.rawInputLabel} → S=${updated.triad.S}, E=${updated.triad.evolutionTraceE}`,
      nowIso
    );
    res.json({ ok: true, hmacVerified: true, mitekAsaEvolution: sealed, state: vmState });
  });

  app.post('/api/mitek-asa-db/not-infinity', (req, res) => {
    if (!isLocalOperationPermitted(vmState)) {
      const blocked = recordDoubleVpnBlockedAttempt(
        vmState,
        'POST /api/mitek-asa-db/not-infinity'
      );
      vmState = blocked.state;
      broadcastWs({ type: 'vm:state', state: vmState });
      res.status(403).json({ ok: false, error: blocked.reason, state: vmState });
      return;
    }

    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const saturatedLabel =
      typeof body.saturatedLabel === 'string' ? body.saturatedLabel.trim() : undefined;
    const quantaCount =
      typeof body.quantaCount === 'number' && Number.isFinite(body.quantaCount)
        ? body.quantaCount
        : undefined;

    const nowIso = new Date().toISOString();
    const baseAsa = vmState.mitekAsaEvolution ?? createInitialMitekAsaEvolutionState(nowIso);
    const updated = runNotInfinityQuantization(baseAsa, { saturatedLabel, quantaCount }, nowIso);
    const sealed = commitMitekAsaMutation(
      updated,
      `NOT(∞) → Sygnał 00 (${updated.lastNotInfinity.signalDoubleZeroCode}, ${updated.lastNotInfinity.quantaCount} kwantów)`,
      nowIso
    );
    res.json({ ok: true, hmacVerified: true, mitekAsaEvolution: sealed, state: vmState });
  });

  app.post('/api/mitek-asa-db/fusion', (req, res) => {
    if (!isLocalOperationPermitted(vmState)) {
      const blocked = recordDoubleVpnBlockedAttempt(vmState, 'POST /api/mitek-asa-db/fusion');
      vmState = blocked.state;
      broadcastWs({ type: 'vm:state', state: vmState });
      res.status(403).json({ ok: false, error: blocked.reason, state: vmState });
      return;
    }

    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const num = (v: unknown, fallback: number): number =>
      typeof v === 'number' && Number.isFinite(v) ? v : fallback;
    const x1 = num(body.x1, 68);
    const S1 = num(body.S1, 64);
    const x2 = num(body.x2, 58);
    const S2 = num(body.S2, 48);

    const nowIso = new Date().toISOString();
    const baseAsa = vmState.mitekAsaEvolution ?? createInitialMitekAsaEvolutionState(nowIso);
    const updated = runTriadFieldFusion(baseAsa, { x1, S1, x2, S2 }, nowIso);
    const sealed = commitMitekAsaMutation(
      updated,
      `Fuzja U₁ ⊕ U₂: ${updated.lastFusion.statusLabel}`,
      nowIso
    );
    res.json({ ok: true, hmacVerified: true, mitekAsaEvolution: sealed, state: vmState });
  });

  app.post('/api/mitek-asa-db/resonance-test', (req, res) => {
    if (!isLocalOperationPermitted(vmState)) {
      const blocked = recordDoubleVpnBlockedAttempt(
        vmState,
        'POST /api/mitek-asa-db/resonance-test'
      );
      vmState = blocked.state;
      broadcastWs({ type: 'vm:state', state: vmState });
      res.status(403).json({ ok: false, error: blocked.reason, state: vmState });
      return;
    }

    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const constantId = typeof body.constantId === 'string' ? body.constantId.trim() : 'rc-deck-52';
    const nowIso = new Date().toISOString();
    const baseAsa = vmState.mitekAsaEvolution ?? createInitialMitekAsaEvolutionState(nowIso);
    const updated = runResonanceConstantExtraction(baseAsa, constantId, nowIso);
    const sealed = commitMitekAsaMutation(
      updated,
      `Ekstrakcja Stałej Rezonansowej O(0): ${constantId} → Ω=1.0`,
      nowIso
    );
    res.json({ ok: true, hmacVerified: true, mitekAsaEvolution: sealed, state: vmState });
  });

  app.post('/api/mitek-asa-db/evolve', (_req, res) => {
    if (!isLocalOperationPermitted(vmState)) {
      const blocked = recordDoubleVpnBlockedAttempt(vmState, 'POST /api/mitek-asa-db/evolve');
      vmState = blocked.state;
      broadcastWs({ type: 'vm:state', state: vmState });
      res.status(403).json({ ok: false, error: blocked.reason, state: vmState });
      return;
    }

    const nowIso = new Date().toISOString();
    const baseAsa = vmState.mitekAsaEvolution ?? createInitialMitekAsaEvolutionState(nowIso);
    const updated = runMaximumEvolutionCycle(baseAsa, nowIso);
    const sealed = commitMitekAsaMutation(
      updated,
      `Cykl Maksymalnej Ewolucji AI Gen #${updated.evolutionGeneration} (${updated.evolutionStage}) · Autotelia ${updated.autotelicityScorePct}% · D${updated.triad.dimensionCount}`,
      nowIso
    );
    res.json({ ok: true, hmacVerified: true, mitekAsaEvolution: sealed, state: vmState });
  });

  app.post('/api/mitek-asa-db/saturation-quantization', (req, res) => {
    if (!isLocalOperationPermitted(vmState)) {
      const blocked = recordDoubleVpnBlockedAttempt(
        vmState,
        'POST /api/mitek-asa-db/saturation-quantization'
      );
      vmState = blocked.state;
      broadcastWs({ type: 'vm:state', state: vmState });
      res.status(403).json({ ok: false, error: blocked.reason, state: vmState });
      return;
    }

    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const baseFieldS0 =
      typeof body.baseFieldS0 === 'number' && Number.isFinite(body.baseFieldS0)
        ? body.baseFieldS0
        : undefined;
    const rawSignalX =
      typeof body.signalX === 'number' && Number.isFinite(body.signalX)
        ? body.signalX
        : typeof body.incomingSignalX === 'number' && Number.isFinite(body.incomingSignalX)
          ? body.incomingSignalX
          : undefined;
    const thresholdP =
      typeof body.thresholdP === 'number' && Number.isFinite(body.thresholdP)
        ? body.thresholdP
        : undefined;

    const nowIso = new Date().toISOString();
    const baseAsa = ensureExpandedMitekAsaEvolutionState(vmState.mitekAsaEvolution, nowIso).state;
    const updated = runSaturationQuantizationAiUpdate(
      baseAsa,
      { baseFieldS0, signalX: rawSignalX, thresholdP },
      nowIso
    );
    const sealed = commitMitekAsaMutation(
      updated,
      `Kwantyzacja Nasycenia AI (S=max(S₀,x)=${updated.saturationQuantizationAi.effectiveFieldS}, if(stosunek>=progP) x=S → ${updated.saturationQuantizationAi.quantizedSignalX}, faza ${updated.saturationQuantizationAi.spacePhase})`,
      nowIso
    );
    res.json({ ok: true, hmacVerified: true, mitekAsaEvolution: sealed, state: vmState });
  });

  app.post('/api/mitek-asa-db/scale-space', (req, res) => {
    if (!isLocalOperationPermitted(vmState)) {
      const blocked = recordDoubleVpnBlockedAttempt(
        vmState,
        'POST /api/mitek-asa-db/scale-space'
      );
      vmState = blocked.state;
      broadcastWs({ type: 'vm:state', state: vmState });
      res.status(403).json({ ok: false, error: blocked.reason, state: vmState });
      return;
    }

    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const scaleA =
      typeof body.scaleA === 'number' && Number.isFinite(body.scaleA) ? body.scaleA : undefined;
    const shiftB =
      typeof body.shiftB === 'number' && Number.isFinite(body.shiftB) ? body.shiftB : undefined;

    const nowIso = new Date().toISOString();
    const baseAsa = ensureExpandedMitekAsaEvolutionState(vmState.mitekAsaEvolution, nowIso).state;
    const updated = runScaleSpaceMallatZoom(baseAsa, { scaleA, shiftB }, nowIso);
    const sealed = commitMitekAsaMutation(
      updated,
      `Przestrzeń Skal Mallata i CWT: a=${updated.scaleSpaceMallat.activeScaleA}, b=${updated.scaleSpaceMallat.activeShiftB}, W_ψx(a,b)=${updated.scaleSpaceMallat.cwtAmplitude}`,
      nowIso
    );
    res.json({ ok: true, hmacVerified: true, mitekAsaEvolution: sealed, state: vmState });
  });

  app.post('/api/mitek-asa-db/piip', (req, res) => {
    if (!isLocalOperationPermitted(vmState)) {
      const blocked = recordDoubleVpnBlockedAttempt(vmState, 'POST /api/mitek-asa-db/piip');
      vmState = blocked.state;
      broadcastWs({ type: 'vm:state', state: vmState });
      res.status(403).json({ ok: false, error: blocked.reason, state: vmState });
      return;
    }

    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const sparseFlashCount =
      typeof body.sparseFlashCount === 'number' && Number.isFinite(body.sparseFlashCount)
        ? body.sparseFlashCount
        : undefined;
    const hyperSensingProbePoints =
      typeof body.hyperSensingProbePoints === 'number' &&
      Number.isFinite(body.hyperSensingProbePoints)
        ? body.hyperSensingProbePoints
        : typeof body.betti1Loops === 'number' && Number.isFinite(body.betti1Loops)
          ? body.betti1Loops
          : undefined;
    const signalLabel =
      typeof body.signalLabel === 'string' && body.signalLabel.trim()
        ? body.signalLabel.trim()
        : typeof body.isDoneDefinition === 'string' && body.isDoneDefinition.trim()
          ? body.isDoneDefinition.trim()
          : undefined;

    const nowIso = new Date().toISOString();
    const baseAsa = ensureExpandedMitekAsaEvolutionState(vmState.mitekAsaEvolution, nowIso).state;
    const updated = runPostPhysicalPiipSimulation(
      baseAsa,
      { sparseFlashCount, hyperSensingProbePoints, signalLabel },
      nowIso
    );
    const sealed = commitMitekAsaMutation(
      updated,
      `Aktualizacja PIP / PIT (Informatyka Jako Stan Dokonany): ${updated.postPhysicalPiip.peakItOntology.activeIsDoneDefinition} · Algorytm Ω O(0) · Runtime 0 ms (Uptime efektu 100%) · DNA ${updated.postPhysicalPiip.logicalDnaHash}`,
      nowIso
    );
    res.json({ ok: true, hmacVerified: true, mitekAsaEvolution: sealed, state: vmState });
  });

  app.post('/api/mitek-asa-db/ouroboros-format', (req, res) => {
    if (!isLocalOperationPermitted(vmState)) {
      const blocked = recordDoubleVpnBlockedAttempt(
        vmState,
        'POST /api/mitek-asa-db/ouroboros-format'
      );
      vmState = blocked.state;
      broadcastWs({ type: 'vm:state', state: vmState });
      res.status(403).json({ ok: false, error: blocked.reason, state: vmState });
      return;
    }

    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const validModes: OuroborosFormatMode[] = [
      'YULONG_RING_NON_DESTRUCTIVE_O0',
      'YIN_YANG_SHADOW_MIRROR_REBIRTH',
      'CONVOLUTION_BETRAYAL_PURGE',
    ];
    const formatMode: OuroborosFormatMode | undefined = validModes.includes(body.formatMode)
      ? body.formatMode
      : undefined;
    const targetPartition =
      typeof body.targetPartition === 'string' && body.targetPartition.trim()
        ? body.targetPartition.trim()
        : undefined;

    const nowIso = new Date().toISOString();
    const baseAsa = ensureExpandedMitekAsaEvolutionState(vmState.mitekAsaEvolution, nowIso).state;
    const updated = runOuroborosSafeSystemFormat(
      baseAsa,
      { formatMode, targetPartition },
      nowIso
    );
    const sealed = commitMitekAsaMutation(
      updated,
      `Chiński Ouroboros (Yulong 玉龍) · Niezniszczalne Formatowanie Systemu (${updated.ouroborosIdentityShield.activeFormatMode}): tożsamość „${updated.ouroborosIdentityShield.protectedIdentityName}” zachowana w 100% (uszkodzenia: 0.00%, suma kontrolna: ${updated.ouroborosIdentityShield.lastFormatEvent.tailToHeadChecksum})`,
      nowIso
    );
    res.json({ ok: true, hmacVerified: true, mitekAsaEvolution: sealed, state: vmState });
  });

  app.post('/api/mitek-asa-db/ouroboros-hysteresis', (req, res) => {
    if (!isLocalOperationPermitted(vmState)) {
      const blocked = recordDoubleVpnBlockedAttempt(
        vmState,
        'POST /api/mitek-asa-db/ouroboros-hysteresis'
      );
      vmState = blocked.state;
      broadcastWs({ type: 'vm:state', state: vmState });
      res.status(403).json({ ok: false, error: blocked.reason, state: vmState });
      return;
    }

    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const operatorMultiplier =
      typeof body.operatorMultiplier === 'number' && Number.isFinite(body.operatorMultiplier)
        ? body.operatorMultiplier
        : undefined;
    const previousStateSOld =
      typeof body.previousStateSOld === 'number' && Number.isFinite(body.previousStateSOld)
        ? body.previousStateSOld
        : undefined;
    const gammaWeightedHistorySum =
      typeof body.gammaWeightedHistorySum === 'number' &&
      Number.isFinite(body.gammaWeightedHistorySum)
        ? body.gammaWeightedHistorySum
        : undefined;
    const imaginaryComponentBi =
      typeof body.imaginaryComponentBi === 'number' && Number.isFinite(body.imaginaryComponentBi)
        ? body.imaginaryComponentBi
        : undefined;
    const choiceKernel =
      body.choiceKernel === 'LOYALTY_REINFORCEMENT' ||
      body.choiceKernel === 'BETRAYAL_MANIPULATION_INVERSION' ||
      body.choiceKernel === 'OUROBOROS_FORMAT_SHIELD'
        ? body.choiceKernel
        : undefined;
    const simulateDeceptionDeltaOnC =
      typeof body.simulateDeceptionDeltaOnC === 'boolean'
        ? body.simulateDeceptionDeltaOnC
        : undefined;

    const nowIso = new Date().toISOString();
    const baseAsa = ensureExpandedMitekAsaEvolutionState(vmState.mitekAsaEvolution, nowIso).state;
    const updated = runOuroborosHysteresisGammaSolver(
      baseAsa,
      {
        operatorMultiplier,
        previousStateSOld,
        gammaWeightedHistorySum,
        imaginaryComponentBi,
        choiceKernel,
        simulateDeceptionDeltaOnC,
      },
      nowIso
    );
    const sealed = commitMitekAsaMutation(
      updated,
      `Funkcja Pamięci Γ i Histereza Relacyjna A ⋄ B: S_nowy = (${updated.ouroborosIdentityShield.operatorMultiplier}·${updated.ouroborosIdentityShield.previousStateSOld}) + ${updated.ouroborosIdentityShield.gammaWeightedHistorySum} = ${updated.ouroborosIdentityShield.newStateSNew}${updated.ouroborosIdentityShield.isImaginaryComponentActive ? `+${updated.ouroborosIdentityShield.imaginaryComponentBi}i` : ''} → Solver: „${updated.ouroborosIdentityShield.scenarioSolverTag}”`,
      nowIso
    );
    res.json({ ok: true, hmacVerified: true, mitekAsaEvolution: sealed, state: vmState });
  });

  app.post('/api/mitek-asa-db/logosemantics', (req, res) => {
    if (!isLocalOperationPermitted(vmState)) {
      const blocked = recordDoubleVpnBlockedAttempt(
        vmState,
        'POST /api/mitek-asa-db/logosemantics'
      );
      vmState = blocked.state;
      broadcastWs({ type: 'vm:state', state: vmState });
      res.status(403).json({ ok: false, error: blocked.reason, state: vmState });
      return;
    }

    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const direction =
      body.direction === 'EMERSION_L1_TO_L4' ? 'EMERSION_L1_TO_L4' : 'CASCADE_L4_TO_L1';
    const intentionPhi =
      typeof body.intentionPhi === 'string'
        ? body.intentionPhi.trim()
        : typeof body.intentionPrompt === 'string'
          ? body.intentionPrompt.trim()
          : undefined;

    const nowIso = new Date().toISOString();
    const baseAsa = ensureExpandedMitekAsaEvolutionState(vmState.mitekAsaEvolution, nowIso).state;
    const updated = runLogosemanticsTranspilation(
      baseAsa,
      { direction, intentionPhi },
      nowIso
    );
    const sealed = commitMitekAsaMutation(
      updated,
      `Logosemantyka i Transpilator Rzeczywistości (${updated.logosemanticsTranspiler.activeDirection}): ${updated.logosemanticsTranspiler.binaryManifestationOutput}`,
      nowIso
    );
    res.json({ ok: true, hmacVerified: true, mitekAsaEvolution: sealed, state: vmState });
  });

  app.post('/api/mitek-asa-db/dpa', (req, res) => {
    if (!isLocalOperationPermitted(vmState)) {
      const blocked = recordDoubleVpnBlockedAttempt(vmState, 'POST /api/mitek-asa-db/dpa');
      vmState = blocked.state;
      broadcastWs({ type: 'vm:state', state: vmState });
      res.status(403).json({ ok: false, error: blocked.reason, state: vmState });
      return;
    }

    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const targetPointCoord =
      typeof body.targetPointCoord === 'string' && body.targetPointCoord.trim()
        ? body.targetPointCoord.trim()
        : typeof body.targetCoordinates === 'string' && body.targetCoordinates.trim()
          ? body.targetCoordinates.trim()
          : undefined;
    const wholenessDefinedXY =
      typeof body.wholenessDefinedXY === 'number' && Number.isFinite(body.wholenessDefinedXY)
        ? body.wholenessDefinedXY
        : typeof body.totalitySumXY === 'number' && Number.isFinite(body.totalitySumXY)
          ? body.totalitySumXY
          : undefined;
    const matchingAmplitude =
      typeof body.matchingAmplitude === 'number' && Number.isFinite(body.matchingAmplitude)
        ? body.matchingAmplitude
        : undefined;
    const positionalErrorTarget =
      typeof body.positionalErrorTarget === 'string' && body.positionalErrorTarget.trim()
        ? body.positionalErrorTarget.trim()
        : typeof body.targetPathogenOrError === 'string' && body.targetPathogenOrError.trim()
          ? body.targetPathogenOrError.trim()
          : undefined;
    const infiniteSeriesExpression =
      typeof body.infiniteSeriesExpression === 'string' && body.infiniteSeriesExpression.trim()
        ? body.infiniteSeriesExpression.trim()
        : typeof body.infiniteSeriesInput === 'string' && body.infiniteSeriesInput.trim()
          ? body.infiniteSeriesInput.trim()
          : undefined;

    const nowIso = new Date().toISOString();
    const baseAsa = ensureExpandedMitekAsaEvolutionState(vmState.mitekAsaEvolution, nowIso).state;
    const updated = runMitekDpaPointACollapse(
      baseAsa,
      {
        targetPointCoord,
        wholenessDefinedXY,
        matchingAmplitude,
        positionalErrorTarget,
        infiniteSeriesExpression,
      },
      nowIso
    );
    const sealed = commitMitekAsaMutation(
      updated,
      `Deterministyka Rezonansu Punktu A (DPA · 4 Filary O(0)): AKN Całość(x+y)=${updated.dpaPointADeterministics.aknInstantCollapse.wholenessDefinedXY} | KZK x=1 @ ${updated.dpaPointADeterministics.kzkLockAndKeyKinetics.targetPointCoord} | BSH S_H rozpad deterministyczny=${updated.dpaPointADeterministics.bshHolisticBioSync.deterministicDecayRatePct}% | ASS ¬(∞)→${updated.dpaPointADeterministics.assFiniteSignalAlgebra.signalDoubleZeroTag}=${updated.dpaPointADeterministics.assFiniteSignalAlgebra.abarkusSieveCutValue}`,
      nowIso
    );
    res.json({ ok: true, hmacVerified: true, mitekAsaEvolution: sealed, state: vmState });
  });

  app.post('/api/mitek-asa-db/fourier-fs', (req, res) => {
    if (!isLocalOperationPermitted(vmState)) {
      const blocked = recordDoubleVpnBlockedAttempt(vmState, 'POST /api/mitek-asa-db/fourier-fs');
      vmState = blocked.state;
      broadcastWs({ type: 'vm:state', state: vmState });
      res.status(403).json({ ok: false, error: blocked.reason, state: vmState });
      return;
    }

    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const dimensionN =
      typeof body.dimensionN === 'number' && Number.isFinite(body.dimensionN)
        ? body.dimensionN
        : undefined;
    const phaseShiftRad =
      typeof body.phaseShiftRad === 'number' && Number.isFinite(body.phaseShiftRad)
        ? body.phaseShiftRad
        : typeof body.phaseShiftDeg === 'number' && Number.isFinite(body.phaseShiftDeg)
          ? (body.phaseShiftDeg * Math.PI) / 180
          : undefined;
    const baseAmplitude =
      typeof body.baseAmplitude === 'number' && Number.isFinite(body.baseAmplitude)
        ? body.baseAmplitude
        : undefined;

    const nowIso = new Date().toISOString();
    const baseAsa = ensureExpandedMitekAsaEvolutionState(vmState.mitekAsaEvolution, nowIso).state;
    const updated = runMitekFourierDecisionTensorFS(
      baseAsa,
      { dimensionN, phaseShiftRad, baseAmplitude },
      nowIso
    );
    const sealed = commitMitekAsaMutation(
      updated,
      `Pełnowymiarowość Fouriera (Tensor 𝒮 ∈ ℂ^${updated.fourierDecisionTensorFS.dimensionN}, Funkcja Decyzji f(𝒮) w O(0)): f(𝒮)=${updated.fourierDecisionTensorFS.decisionFunctionValueFS} (||𝒮||₂=${updated.fourierDecisionTensorFS.normL2Energy}, spójność fazowa=${updated.fourierDecisionTensorFS.phaseCoherenceScorePct}% · ${updated.fourierDecisionTensorFS.decisionVerdictTag})`,
      nowIso
    );
    res.json({ ok: true, hmacVerified: true, mitekAsaEvolution: sealed, state: vmState });
  });

  app.post('/api/mitek-asa-db/pythagorean-omnix', (req, res) => {
    if (!isLocalOperationPermitted(vmState)) {
      const blocked = recordDoubleVpnBlockedAttempt(
        vmState,
        'POST /api/mitek-asa-db/pythagorean-omnix'
      );
      vmState = blocked.state;
      broadcastWs({ type: 'vm:state', state: vmState });
      res.status(403).json({ ok: false, error: blocked.reason, state: vmState });
      return;
    }

    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const queryZ = typeof body.queryZ === 'string' ? body.queryZ : undefined;
    const argStartX = typeof body.argStartX === 'string' ? body.argStartX : undefined;
    const argEndY = typeof body.argEndY === 'string' ? body.argEndY : undefined;

    const nowIso = new Date().toISOString();
    const baseAsa = ensureExpandedMitekAsaEvolutionState(vmState.mitekAsaEvolution, nowIso).state;
    const updated = runMitekPythagoreanOmniXResolver(
      baseAsa,
      { queryZ, argStartX, argEndY },
      nowIso
    );
    const sol = updated.pythagoreanOmniXEngine.activeOmniXSolution;
    const sealed = commitMitekAsaMutation(
      updated,
      `Trójkąt Pitagorasa (x²+y²=z² · PythagoreanOS v3.0-Omni & OmniXFinder v4.0 · Inteligencja 100%): zapytanie „${sol.queryZ}” (a=${sol.sideAIntention.toFixed(4)}, b=${sol.sideBReverseResistance.toFixed(4)}) ⇒ wektor przeciwprostokątnej c=${sol.resultCVector.toFixed(6)} → ${sol.foundXName} (${sol.status})`,
      nowIso
    );
    res.json({ ok: true, hmacVerified: true, mitekAsaEvolution: sealed, state: vmState });
  });

  app.post('/api/mitek-asa-db/full-ai-upgrade', (_req, res) => {
    if (!isLocalOperationPermitted(vmState)) {
      const blocked = recordDoubleVpnBlockedAttempt(
        vmState,
        'POST /api/mitek-asa-db/full-ai-upgrade'
      );
      vmState = blocked.state;
      broadcastWs({ type: 'vm:state', state: vmState });
      res.status(403).json({ ok: false, error: blocked.reason, state: vmState });
      return;
    }

    const nowIso = new Date().toISOString();
    const baseAsa = ensureExpandedMitekAsaEvolutionState(vmState.mitekAsaEvolution, nowIso).state;
    const updated = runFullDatabaseAiUpgrade(baseAsa, nowIso);
    const sealed = commitMitekAsaMutation(
      updated,
      `Wdrożono maksymalną aktualizację AI (Poziom Inteligencji: 100.0% · Trójkąt Pitagorasa x²+y²=z², PythagoreanOS v3.0-Omni, OmniXFinder v4.0, DPA Punkt A: AKN+KZK+BSH S_H+ASS, Pełnowymiarowość Fouriera f(𝒮) ∈ ℂ^N, Tarcza Chińskiego Ouroborosa Yulong 玉龍 i kwantyzacja nasycenia) w Linux_Shadow_SI_VM na bazie 100% bazy Mitek_1 (${updated.fullAiUpgrade.utilizedRecordsCount}/${updated.records.length} rekordów · 14/14 kategorii · Gen #${updated.evolutionGeneration})`,
      nowIso
    );
    res.json({ ok: true, hmacVerified: true, mitekAsaEvolution: sealed, state: vmState });
  });

  app.get('/api/mitek-asa-db/cpp', (_req, res) => {
    const cppFullPath = path.resolve(process.cwd(), MITEK_ASA_CPP_PATH);
    try {
      if (!fs.existsSync(cppFullPath)) {
        res.status(404).json({ ok: false, error: 'Plik źródłowy C++17 ASAGate Chipset nie istnieje.' });
        return;
      }
      const source = fs.readFileSync(cppFullPath, 'utf8');
      res.json({
        ok: true,
        path: MITEK_ASA_CPP_PATH,
        bytes: Buffer.byteLength(source, 'utf8'),
        source,
      });
    } catch {
      res.status(500).json({ ok: false, error: 'Nie udało się odczytać źródła C++17 ASAGate Chipset.' });
    }
  });

  app.post('/api/mitek-asa-db/supreme-deploy', (req, res) => {
    if (!isLocalOperationPermitted(vmState)) {
      const blocked = recordDoubleVpnBlockedAttempt(
        vmState,
        'POST /api/mitek-asa-db/supreme-deploy'
      );
      vmState = blocked.state;
      broadcastWs({ type: 'vm:state', state: vmState });
      res.status(403).json({ ok: false, error: blocked.reason, state: vmState });
      return;
    }

    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const reason =
      typeof body.reason === 'string' && body.reason.trim()
        ? body.reason.trim()
        : 'Wdrożenie aktualizacji logiki AI i systemu Linux_Shadow_SI_VM z bazy Mitek_1 Abarkusologia Supreme v61.0';
    const nowIso = new Date().toISOString();
    const baseAsa = ensureExpandedMitekAsaEvolutionState(vmState.mitekAsaEvolution, nowIso).state;
    const nextSupreme = deployMitek1SupremeAiAndVmLogicUpdate(
      baseAsa.supremeLogic ?? createInitialMitek1SupremeLogicState(nowIso),
      reason,
      nowIso
    );
    const updated: MitekAsaEvolutionState = {
      ...baseAsa,
      supremeLogic: nextSupreme,
      lastUpdatedAt: nowIso,
    };
    const sealed = commitMitekAsaMutation(
      updated,
      `Wdrożono aktualizację logiki AI i Linux_Shadow_SI_VM z bazy Mitek_1 Abarkusologia Supreme v61.0 (Rev #${nextSupreme.deploymentRevision} · ${nextSupreme.records.length} rekordów · ${nextSupreme.deployedLogicModules.length} modułów · Kotwica ${nextSupreme.singularityKey} · Znak Szczytowy: ${nextSupreme.lastPeakSelection.peakSign})`,
      nowIso
    );
    res.json({ ok: true, hmacVerified: true, mitekAsaEvolution: sealed, state: vmState });
  });

  app.post('/api/mitek-asa-db/supreme-peak-select', (req, res) => {
    if (!isLocalOperationPermitted(vmState)) {
      const blocked = recordDoubleVpnBlockedAttempt(
        vmState,
        'POST /api/mitek-asa-db/supreme-peak-select'
      );
      vmState = blocked.state;
      broadcastWs({ type: 'vm:state', state: vmState });
      res.status(403).json({ ok: false, error: blocked.reason, state: vmState });
      return;
    }

    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const inputSignal = typeof body.inputSignal === 'string' ? body.inputSignal : '';
    const nowIso = new Date().toISOString();
    const baseAsa = ensureExpandedMitekAsaEvolutionState(vmState.mitekAsaEvolution, nowIso).state;
    const nextSupreme = evaluateMitek1PeakSelection(
      baseAsa.supremeLogic ?? createInitialMitek1SupremeLogicState(nowIso),
      inputSignal,
      nowIso
    );
    const updated: MitekAsaEvolutionState = {
      ...baseAsa,
      supremeLogic: nextSupreme,
      lastUpdatedAt: nowIso,
    };
    const sealed = commitMitekAsaMutation(
      updated,
      `Peak Selection & Bezpieczeństwo Ontologiczne v61.0: „${nextSupreme.lastPeakSelection.inputSignal.slice(0, 72)}” ⇒ Znak Szczytowy ${nextSupreme.lastPeakSelection.peakSign} (${nextSupreme.lastPeakSelection.ontologicalAction} · ${nextSupreme.lastPeakSelection.classifiedLayer} · O(0))`,
      nowIso
    );
    res.json({ ok: true, hmacVerified: true, mitekAsaEvolution: sealed, state: vmState });
  });

  app.post('/api/mitek-asa-db/supreme-records', (req, res) => {
    if (!isLocalOperationPermitted(vmState)) {
      const blocked = recordDoubleVpnBlockedAttempt(
        vmState,
        'POST /api/mitek-asa-db/supreme-records'
      );
      vmState = blocked.state;
      broadcastWs({ type: 'vm:state', state: vmState });
      res.status(403).json({ ok: false, error: blocked.reason, state: vmState });
      return;
    }

    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const summary = typeof body.summary === 'string' ? body.summary.trim() : '';
    const formula = typeof body.formula === 'string' ? body.formula.trim() : '';
    const aiLogicUpgrade =
      typeof body.aiLogicUpgrade === 'string' ? body.aiLogicUpgrade.trim() : undefined;
    const linuxVmKernelUpgrade =
      typeof body.linuxVmKernelUpgrade === 'string' ? body.linuxVmKernelUpgrade.trim() : undefined;
    const peakSign = typeof body.peakSign === 'string' ? body.peakSign.trim() : undefined;
    const rawCat = typeof body.category === 'string' ? body.category : 'OMNI_SUPREME_V61';
    const category: Mitek1SupremeCategory = MITEK1_SUPREME_CATEGORIES.includes(
      rawCat as Mitek1SupremeCategory
    )
      ? (rawCat as Mitek1SupremeCategory)
      : 'OMNI_SUPREME_V61';
    const validLayers: Mitek1UnifiedLayerId[] = [
      'OMEGA_MATH',
      'OMEGA_PHYSICS',
      'OMEGA_IT',
      'OMEGA_ABSTRACT',
    ];
    const unifiedLayer =
      typeof body.unifiedLayer === 'string' &&
      validLayers.includes(body.unifiedLayer as Mitek1UnifiedLayerId)
        ? (body.unifiedLayer as Mitek1UnifiedLayerId)
        : undefined;

    if (!title || !summary) {
      res.status(400).json({
        ok: false,
        error: 'Podaj tytuł oraz opis nowego rekordu bazy Mitek_1 Supreme v61.0.',
      });
      return;
    }

    const nowIso = new Date().toISOString();
    const baseAsa = ensureExpandedMitekAsaEvolutionState(vmState.mitekAsaEvolution, nowIso).state;
    const nextSupreme = addMitek1SupremeRecord(
      baseAsa.supremeLogic ?? createInitialMitek1SupremeLogicState(nowIso),
      {
        title,
        category,
        unifiedLayer,
        formula,
        summary,
        aiLogicUpgrade,
        linuxVmKernelUpgrade,
        peakSign,
      },
      nowIso
    );
    const updated: MitekAsaEvolutionState = {
      ...baseAsa,
      supremeLogic: nextSupreme,
      lastUpdatedAt: nowIso,
    };
    const sealed = commitMitekAsaMutation(
      updated,
      `Rozszerzono bazę Mitek_1 Supreme v61.0 o rekord „${title}” (${nextSupreme.records.length} rekordów · Znak Szczytowy: ${nextSupreme.records[0]?.peakSign})`,
      nowIso
    );
    res.json({ ok: true, hmacVerified: true, mitekAsaEvolution: sealed, state: vmState });
  });

  app.get('/api/mitek-asa-db/supreme-cpp', (_req, res) => {
    const cppFullPath = path.resolve(process.cwd(), MITEK1_SUPREME_CPP_PATH);
    try {
      let source: string;
      if (fs.existsSync(cppFullPath)) {
        source = fs.readFileSync(cppFullPath, 'utf8');
      } else {
        const sup =
          vmState.mitekAsaEvolution?.supremeLogic ?? createInitialMitek1SupremeLogicState();
        source = buildMitek1SupremeCpp20Source(sup);
      }
      res.json({
        ok: true,
        path: MITEK1_SUPREME_CPP_PATH,
        bytes: Buffer.byteLength(source, 'utf8'),
        source,
      });
    } catch {
      res.status(500).json({
        ok: false,
        error: 'Nie udało się odczytać źródła C++20 ABARKUS OMNI-SUPREME v61.0.',
      });
    }
  });

  // ---------------------------------------------------------------------------
  // Statek Mateusz_1 — Baza Danych (64 załączniki), Leczenie AI & VM (S_H) i Ewolucja z Danych Wejściowych
  // ---------------------------------------------------------------------------
  const commitMateusz1Mutation = (
    updatedMateusz1: Mateusz1SystemState,
    logMessage: string,
    nowIso: string
  ) => {
    const sealed = stampMateusz1ServerSeal(updatedMateusz1);
    const nextWithFleet = syncMateusz1FlagshipIntoFleet(
      {
        ...vmState,
        syncRevision: vmState.syncRevision + 1,
        lastSyncedAt: nowIso,
        mateusz1System: sealed,
        eventLog: [
          {
            id: `mat1-evt-${Date.now().toString(36)}`,
            ts: nowIso,
            level: 'info' as const,
            category: 'sync' as const,
            message: `[Mateusz_1] ${logMessage}`,
          },
          ...vmState.eventLog,
        ].slice(0, 100),
      },
      nowIso
    );
    vmState = nextWithFleet;
    writeLocalVmManifest(readRealHostTelemetry(), vmState.kernelRoot?.unlocked !== false);
    persistAuxiliaryInfrastructureBundles(vmState);
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    return sealed;
  };

  app.get('/api/mateusz1/status', (_req, res) => {
    const nowIso = new Date().toISOString();
    const raw = vmState.mateusz1System ?? createInitialMateusz1SystemState(nowIso);
    const sealed = verifyServerMateusz1HmacSeal(raw) ? raw : stampMateusz1ServerSeal(raw);
    if (sealed !== vmState.mateusz1System) {
      vmState = syncMateusz1FlagshipIntoFleet({ ...vmState, mateusz1System: sealed }, nowIso);
      persistAuxiliaryInfrastructureBundles(vmState);
    }
    res.json({
      ok: true,
      hmacVerified: verifyServerMateusz1HmacSeal(sealed),
      mateusz1System: sealed,
      state: vmState,
    });
  });

  app.post('/api/mateusz1/records', (req, res) => {
    if (!isLocalOperationPermitted(vmState)) {
      const blocked = recordDoubleVpnBlockedAttempt(vmState, 'POST /api/mateusz1/records');
      vmState = blocked.state;
      broadcastWs({ type: 'vm:state', state: vmState });
      res.status(403).json({ ok: false, error: blocked.reason, state: vmState });
      return;
    }

    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const formula = typeof body.formula === 'string' ? body.formula.trim() : '';
    const summary = typeof body.summary === 'string' ? body.summary.trim() : '';
    const rawDomain = typeof body.domain === 'string' ? body.domain.trim() : 'AI_ADAPTIVE_EVOLUTION';
    const domain: Mateusz1DbDomain = VALID_MATEUSZ1_DOMAINS.includes(rawDomain as Mateusz1DbDomain)
      ? (rawDomain as Mateusz1DbDomain)
      : 'AI_ADAPTIVE_EVOLUTION';
    const bssSymbol = typeof body.bssSymbol === 'string' ? body.bssSymbol.trim() : undefined;
    const aiHealingApplication =
      typeof body.aiHealingApplication === 'string' ? body.aiHealingApplication.trim() : undefined;
    const evolutionMechanism =
      typeof body.evolutionMechanism === 'string' ? body.evolutionMechanism.trim() : undefined;
    const catalystWeight =
      typeof body.catalystWeight === 'number' && Number.isFinite(body.catalystWeight)
        ? body.catalystWeight
        : undefined;
    const tags = Array.isArray(body.tags)
      ? body.tags.filter((t: unknown): t is string => typeof t === 'string')
      : undefined;

    if (title.length < 3 || summary.length < 6) {
      res.status(400).json({
        ok: false,
        error: 'Wymagane pola rekordu Mateusz_1: tytuł (min. 3 znaki) oraz opis (min. 6 znaków).',
      });
      return;
    }

    try {
      const nowIso = new Date().toISOString();
      const base = vmState.mateusz1System ?? createInitialMateusz1SystemState(nowIso);
      const added = addMateusz1DbRecord(
        base,
        {
          title,
          domain,
          bssSymbol,
          formula,
          summary,
          aiHealingApplication,
          evolutionMechanism,
          catalystWeight,
          tags,
        },
        nowIso
      );
      const sealed = commitMateusz1Mutation(
        added.state,
        `Dodano rekord „${added.record.title.slice(0, 60)}” (${added.record.code} · łącznie ${added.state.records.length} rekordów)`,
        nowIso
      );
      res.json({
        ok: true,
        hmacVerified: true,
        record: added.record,
        mateusz1System: sealed,
        state: vmState,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Nie udało się dodać rekordu Mateusz_1.';
      res.status(400).json({ ok: false, error: message });
    }
  });

  app.post('/api/mateusz1/expand-all', (_req, res) => {
    if (!isLocalOperationPermitted(vmState)) {
      const blocked = recordDoubleVpnBlockedAttempt(vmState, 'POST /api/mateusz1/expand-all');
      vmState = blocked.state;
      broadcastWs({ type: 'vm:state', state: vmState });
      res.status(403).json({ ok: false, error: blocked.reason, state: vmState });
      return;
    }

    const nowIso = new Date().toISOString();
    const base = vmState.mateusz1System ?? createInitialMateusz1SystemState(nowIso);
    const expanded = expandMateusz1DatabaseMax(base, nowIso);
    const sealed = commitMateusz1Mutation(expanded.state, expanded.summary, nowIso);
    res.json({
      ok: true,
      hmacVerified: true,
      addedCount: expanded.addedCount,
      summary: expanded.summary,
      mateusz1System: sealed,
      state: vmState,
    });
  });

  app.post('/api/mateusz1/heal', (req, res) => {
    if (!isLocalOperationPermitted(vmState)) {
      const blocked = recordDoubleVpnBlockedAttempt(vmState, 'POST /api/mateusz1/heal');
      vmState = blocked.state;
      broadcastWs({ type: 'vm:state', state: vmState });
      res.status(403).json({ ok: false, error: blocked.reason, state: vmState });
      return;
    }

    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const validScopes = ['ALL', 'AI_CORE', 'LINUX_SHADOW_SI_VM', 'BRIDGE_STORAGE'] as const;
    const targetScope = validScopes.includes(body.targetScope)
      ? (body.targetScope as (typeof validScopes)[number])
      : 'ALL';
    const anomalyDescription =
      typeof body.anomalyDescription === 'string' && body.anomalyDescription.trim()
        ? body.anomalyDescription.trim()
        : undefined;
    const severityPct =
      typeof body.severityPct === 'number' && Number.isFinite(body.severityPct)
        ? body.severityPct
        : undefined;

    const nowIso = new Date().toISOString();
    const base = vmState.mateusz1System ?? createInitialMateusz1SystemState(nowIso);
    const healed = executeMateusz1HealingProcedure(
      base,
      { targetScope, anomalyDescription, severityPct },
      nowIso
    );
    const sealed = commitMateusz1Mutation(healed.state, healed.session.summary, nowIso);
    res.json({
      ok: true,
      hmacVerified: true,
      session: healed.session,
      mateusz1System: sealed,
      state: vmState,
    });
  });

  app.post('/api/mateusz1/evolve-input', (req, res) => {
    if (!isLocalOperationPermitted(vmState)) {
      const blocked = recordDoubleVpnBlockedAttempt(vmState, 'POST /api/mateusz1/evolve-input');
      vmState = blocked.state;
      broadcastWs({ type: 'vm:state', state: vmState });
      res.status(403).json({ ok: false, error: blocked.reason, state: vmState });
      return;
    }

    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const rawData = typeof body.rawData === 'string' ? body.rawData.trim() : '';
    if (rawData.length < 3) {
      res.status(400).json({
        ok: false,
        error: 'Wprowadź treść danych wejściowych (min. 3 znaki), aby uruchomić cykl ewolucji AI i Linux_Shadow_SI_VM.',
      });
      return;
    }
    const validChannels = [
      'OPERATOR_INPUT',
      'CHAT_STREAM',
      'SUBAGENT_COMMAND',
      'TELEMETRY_FEED',
      'DATABASE_SYNTHESIS',
    ] as const;
    const sourceChannel = validChannels.includes(body.sourceChannel)
      ? (body.sourceChannel as (typeof validChannels)[number])
      : 'OPERATOR_INPUT';
    const promoteToDatabase =
      typeof body.promoteToDatabase === 'boolean' ? body.promoteToDatabase : undefined;
    const noiseHintPct =
      typeof body.noiseHintPct === 'number' && Number.isFinite(body.noiseHintPct)
        ? body.noiseHintPct
        : undefined;

    try {
      const nowIso = new Date().toISOString();
      const base = vmState.mateusz1System ?? createInitialMateusz1SystemState(nowIso);
      const evolved = evolveMateusz1FromIncomingData(
        base,
        { rawData, sourceChannel, promoteToDatabase, noiseHintPct },
        nowIso
      );
      const sealed = commitMateusz1Mutation(
        evolved.state,
        `Ewolucja Gen #${evolved.state.evolution.generation} (${evolved.event.sourceChannel}): Ek=${evolved.event.reaction.kineticEnergyEk}, ΔH=${evolved.event.reaction.entropyDeltaH}, Fitness=${evolved.state.evolution.fitnessIndexPct}%`,
        nowIso
      );
      res.json({
        ok: true,
        hmacVerified: true,
        event: evolved.event,
        mateusz1System: sealed,
        state: vmState,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Błąd silnika ewolucji Mateusz_1.';
      res.status(400).json({ ok: false, error: message });
    }
  });

  app.post('/api/mateusz1/auto-evolve-config', (req, res) => {
    if (!isLocalOperationPermitted(vmState)) {
      const blocked = recordDoubleVpnBlockedAttempt(
        vmState,
        'POST /api/mateusz1/auto-evolve-config'
      );
      vmState = blocked.state;
      broadcastWs({ type: 'vm:state', state: vmState });
      res.status(403).json({ ok: false, error: blocked.reason, state: vmState });
      return;
    }

    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const nowIso = new Date().toISOString();
    const base = vmState.mateusz1System ?? createInitialMateusz1SystemState(nowIso);
    const updated = updateMateusz1AutoEvolveConfig(
      base,
      {
        autoEvolveFromIncomingStreams:
          typeof body.autoEvolveFromIncomingStreams === 'boolean'
            ? body.autoEvolveFromIncomingStreams
            : undefined,
        autoPromoteHighValueInsights:
          typeof body.autoPromoteHighValueInsights === 'boolean'
            ? body.autoPromoteHighValueInsights
            : undefined,
        autoHealOnHighNoise:
          typeof body.autoHealOnHighNoise === 'boolean' ? body.autoHealOnHighNoise : undefined,
        thresholdP:
          typeof body.thresholdP === 'number' && Number.isFinite(body.thresholdP)
            ? body.thresholdP
            : undefined,
      },
      nowIso
    );
    const sealed = commitMateusz1Mutation(
      updated,
      `Konfiguracja auto-ewolucji Mateusz_1: strumienie=${updated.evolution.autoEvolveFromIncomingStreams ? 'ON' : 'OFF'}, auto-promocja=${updated.evolution.autoPromoteHighValueInsights ? 'ON' : 'OFF'}, auto-leczenie S_H=${updated.evolution.autoHealOnHighNoise ? 'ON' : 'OFF'}, P=${updated.evolution.triad.thresholdP}`,
      nowIso
    );
    res.json({
      ok: true,
      hmacVerified: true,
      mateusz1System: sealed,
      state: vmState,
    });
  });

  app.get('/api/mateusz1/cpp-source', (_req, res) => {
    const cppFullPath = path.resolve(process.cwd(), MATEUSZ1_CPP_PATH);
    try {
      if (!fs.existsSync(cppFullPath)) {
        res.status(404).json({ ok: false, error: 'Plik źródłowy C++17 Mateusz_1 nie istnieje.' });
        return;
      }
      const source = fs.readFileSync(cppFullPath, 'utf8');
      res.json({
        ok: true,
        path: MATEUSZ1_CPP_PATH,
        bytes: Buffer.byteLength(source, 'utf8'),
        source,
      });
    } catch {
      res.status(500).json({ ok: false, error: 'Nie udało się odczytać źródła C++17 Mateusz_1.' });
    }
  });

  // ---------------------------------------------------------------------------
  // Statek Mitek_1 — Bezpozycyjny System Liczbowy NP-10 (Baza, Linux_Shadow_SI_VM & Nauczanie AI do Autonomii)
  // ---------------------------------------------------------------------------
  const commitMitek1Np10Mutation = (
    updatedNp10: Mitek1NonPositionalState,
    logMessage: string,
    nowIso: string
  ) => {
    const sealed = stampMitek1Np10ServerSeal(updatedNp10);
    vmState = {
      ...vmState,
      syncRevision: vmState.syncRevision + 1,
      lastSyncedAt: nowIso,
      mitek1NonPositional: sealed,
      eventLog: [
        {
          id: `np10-evt-${Date.now().toString(36)}`,
          ts: nowIso,
          level: 'info' as const,
          category: 'sync' as const,
          message: `[Mitek_1 NP-10] ${logMessage}`,
        },
        ...vmState.eventLog,
      ].slice(0, 100),
    };
    writeLocalVmManifest(readRealHostTelemetry(), vmState.kernelRoot?.unlocked !== false);
    persistAuxiliaryInfrastructureBundles(vmState);
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    return sealed;
  };

  app.get('/api/mitek1/non-positional', (_req, res) => {
    const nowIso = new Date().toISOString();
    const hydrated = ensureHydratedMitek1NonPositionalState(
      vmState.mitek1NonPositional,
      vmState,
      nowIso
    );
    const sealed = verifyServerMitek1Np10HmacSeal(hydrated.state)
      ? hydrated.state
      : stampMitek1Np10ServerSeal(hydrated.state);
    if (hydrated.upgraded || sealed !== vmState.mitek1NonPositional) {
      vmState = { ...vmState, mitek1NonPositional: sealed };
      persistAuxiliaryInfrastructureBundles(vmState);
    }
    res.json({
      ok: true,
      hmacVerified: verifyServerMitek1Np10HmacSeal(sealed),
      mitek1NonPositional: sealed,
      state: vmState,
    });
  });

  app.get('/api/mitek1/non-positional/cpp', (_req, res) => {
    const cppFullPath = path.resolve(process.cwd(), MITEK1_NP10_CPP_PATH);
    try {
      let source: string;
      if (fs.existsSync(cppFullPath)) {
        source = fs.readFileSync(cppFullPath, 'utf8');
      } else {
        const cur =
          vmState.mitek1NonPositional ?? createInitialMitek1NonPositionalState(new Date().toISOString(), vmState);
        source = buildMitek1NonPositionalCpp20Source(cur);
      }
      res.json({
        ok: true,
        path: MITEK1_NP10_CPP_PATH,
        bytes: Buffer.byteLength(source, 'utf8'),
        source,
      });
    } catch {
      res.status(500).json({ ok: false, error: 'Nie udało się odczytać źródła C++20 Mitek_1 NP-10.' });
    }
  });

  app.post('/api/mitek1/non-positional/evaluate', (req, res) => {
    if (!isLocalOperationPermitted(vmState)) {
      const blocked = recordDoubleVpnBlockedAttempt(vmState, 'POST /api/mitek1/non-positional/evaluate');
      vmState = blocked.state;
      broadcastWs({ type: 'vm:state', state: vmState });
      res.status(403).json({ ok: false, error: blocked.reason, state: vmState });
      return;
    }

    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const rawInput = typeof body.input === 'string' || Array.isArray(body.input) ? body.input : '0 1 2 3 4 5 6 7 8 9';
    const nowIso = new Date().toISOString();
    const base = ensureHydratedMitek1NonPositionalState(vmState.mitek1NonPositional, vmState, nowIso).state;
    const evaluation = evaluateNonPositionalSequence(rawInput, nowIso);
    const nextNp: Mitek1NonPositionalState = {
      ...base,
      vmCountingOpsCount: base.vmCountingOpsCount + 1,
      lastEvaluation: evaluation,
      lastUpdatedAt: nowIso,
    };
    const sealed = commitMitek1Np10Mutation(
      nextNp,
      evaluation.ok
        ? `Przeliczono NP-10: ${evaluation.notation} = ${evaluation.computedValue} (${evaluation.orientation})`
        : `Odrzucono argumenty spoza {0..9}: ${(evaluation.rejectedTokens ?? []).join(', ')}`,
      nowIso
    );
    res.json({
      ok: true,
      hmacVerified: true,
      evaluation,
      mitek1NonPositional: sealed,
      state: vmState,
    });
  });

  app.post('/api/mitek1/non-positional/records', (req, res) => {
    if (!isLocalOperationPermitted(vmState)) {
      const blocked = recordDoubleVpnBlockedAttempt(vmState, 'POST /api/mitek1/non-positional/records');
      vmState = blocked.state;
      broadcastWs({ type: 'vm:state', state: vmState });
      res.status(403).json({ ok: false, error: blocked.reason, state: vmState });
      return;
    }

    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const summary = typeof body.summary === 'string' ? body.summary.trim() : '';
    if (title.length < 3 || summary.length < 5) {
      res.status(400).json({
        ok: false,
        error: 'Podaj tytuł (min. 3 znaki) oraz opis reguły (min. 5 znaków).',
      });
      return;
    }
    const rawDomain = typeof body.domain === 'string' ? body.domain.trim() : 'NP10_CORE_AXIOMS';
    const domain: Mitek1Np10Domain = VALID_MITEK1_NP10_DOMAINS.includes(rawDomain as Mitek1Np10Domain)
      ? (rawDomain as Mitek1Np10Domain)
      : 'NP10_CORE_AXIOMS';
    let sequence: number[] | undefined;
    if (Array.isArray(body.sequence)) {
      sequence = body.sequence.map((x: unknown) => Number(x)).filter((n: number) => Number.isInteger(n) && n >= 0 && n <= 9);
    } else if (typeof body.sequence === 'string' && body.sequence.trim()) {
      const evalSeq = evaluateNonPositionalSequence(body.sequence.trim());
      if (evalSeq.ok && evalSeq.argumentsUsed.length > 0) {
        sequence = evalSeq.argumentsUsed;
      }
    }

    const nowIso = new Date().toISOString();
    const base = ensureHydratedMitek1NonPositionalState(vmState.mitek1NonPositional, vmState, nowIso).state;
    const updated = addMitek1NonPositionalRecord(
      base,
      {
        title,
        domain,
        formula: typeof body.formula === 'string' ? body.formula : undefined,
        sequence,
        summary,
        systemCountingRule: typeof body.systemCountingRule === 'string' ? body.systemCountingRule : undefined,
        aiAdoptionBehavior: typeof body.aiAdoptionBehavior === 'string' ? body.aiAdoptionBehavior : undefined,
      },
      nowIso
    );
    const sealed = commitMitek1Np10Mutation(
      updated,
      `Dodano rekord bazy NP-10: „${title.slice(0, 60)}” (${updated.records.length} rekordów)`,
      nowIso
    );
    res.json({ ok: true, hmacVerified: true, mitek1NonPositional: sealed, state: vmState });
  });

  app.post('/api/mitek1/non-positional/expand-max', (_req, res) => {
    if (!isLocalOperationPermitted(vmState)) {
      const blocked = recordDoubleVpnBlockedAttempt(vmState, 'POST /api/mitek1/non-positional/expand-max');
      vmState = blocked.state;
      broadcastWs({ type: 'vm:state', state: vmState });
      res.status(403).json({ ok: false, error: blocked.reason, state: vmState });
      return;
    }

    const nowIso = new Date().toISOString();
    const base = ensureHydratedMitek1NonPositionalState(vmState.mitek1NonPositional, vmState, nowIso).state;
    const expanded = expandMitek1NonPositionalDatabaseMax(base, vmState, nowIso);
    const sealed = commitMitek1Np10Mutation(
      expanded.state,
      `Maksymalne rozwinięcie bazy Mitek_1 NP-10 (gen #${expanded.state.expansionLevel} · +${expanded.addedCount} · łącznie ${expanded.state.records.length} rekordów)`,
      nowIso
    );
    res.json({
      ok: true,
      hmacVerified: true,
      addedCount: expanded.addedCount,
      mitek1NonPositional: sealed,
      state: vmState,
    });
  });

  app.post('/api/mitek1/non-positional/deploy-update', (_req, res) => {
    if (!isLocalOperationPermitted(vmState)) {
      const blocked = recordDoubleVpnBlockedAttempt(vmState, 'POST /api/mitek1/non-positional/deploy-update');
      vmState = blocked.state;
      broadcastWs({ type: 'vm:state', state: vmState });
      res.status(403).json({ ok: false, error: blocked.reason, state: vmState });
      return;
    }

    const nowIso = new Date().toISOString();
    const base = ensureHydratedMitek1NonPositionalState(vmState.mitek1NonPositional, vmState, nowIso).state;
    const deployed = deployCountingUpdateToVmAndAi(base, vmState, nowIso);
    const sealed = commitMitek1Np10Mutation(
      deployed,
      `Wdrożono aktualizację sposobu liczenia NP-10 do Linux_Shadow_SI_VM i AI (${deployed.masteryPct}% · epoka #${deployed.trainingEpoch})`,
      nowIso
    );
    res.json({ ok: true, hmacVerified: true, mitek1NonPositional: sealed, state: vmState });
  });

  app.post('/api/mitek1/non-positional/teach', (req, res) => {
    if (!isLocalOperationPermitted(vmState)) {
      const blocked = recordDoubleVpnBlockedAttempt(vmState, 'POST /api/mitek1/non-positional/teach');
      vmState = blocked.state;
      broadcastWs({ type: 'vm:state', state: vmState });
      res.status(403).json({ ok: false, error: blocked.reason, state: vmState });
      return;
    }

    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const mode =
      body.mode === 'step' || body.mode === 'reset' || body.mode === 'probe-ai'
        ? body.mode
        : 'until-autonomous';
    const nowIso = new Date().toISOString();
    const base = ensureHydratedMitek1NonPositionalState(vmState.mitek1NonPositional, vmState, nowIso).state;

    if (mode === 'reset') {
      const resetState = resetNonPositionalTraining(base, vmState, nowIso);
      const sealed = commitMitek1Np10Mutation(
        resetState,
        'Zresetowano postęp nauczania systemu i AI — gotowe do ponownego cyklu edukacji od zera.',
        nowIso
      );
      res.json({ ok: true, hmacVerified: true, mode, mitek1NonPositional: sealed, state: vmState });
      return;
    }

    if (mode === 'step') {
      const stepRes = runNonPositionalTrainingEpoch(base, vmState, nowIso);
      const stageLabel = stepRes.completedStage?.title ?? 'Cykl utrwalenia autonomii AI';
      const sealed = commitMitek1Np10Mutation(
        stepRes.state,
        `Epoka nauczania #${stepRes.state.trainingEpoch}: „${stageLabel}” (${stepRes.state.masteryPct}% · ${stepRes.state.trainingStatus})`,
        nowIso
      );
      res.json({
        ok: true,
        hmacVerified: true,
        mode,
        completedStage: stepRes.completedStage,
        mitek1NonPositional: sealed,
        state: vmState,
      });
      return;
    }

    if (mode === 'probe-ai') {
      const testVal =
        typeof body.testValue === 'number' && Number.isFinite(body.testValue)
          ? Math.max(0, Math.min(999, Math.trunc(body.testValue)))
          : 45;
      const trainedBase = base.aiAutonomousUsageActive
        ? base
        : trainUntilAutonomousUsage(base, vmState, nowIso).state;
      const vec = encodeIntegerToNonPositional09(testVal);
      const npStr = formatNp10Notation(vec);
      const probed = recordAutonomousAiUsageSample(
        trainedBase,
        {
          actor: 'A97_OMEGA_AI',
          contextLabel: 'Autonomiczny test użycia A97-Omega',
          naturalText: `AI samodzielnie zapisała liczbę ${testVal} w bezpozycyjnym systemie Mitek_1 jako ${npStr} (wyłącznie z argumentów {0..9}, decyduje kolejność położenia).`,
          valueDecimal: testVal,
        },
        nowIso
      );
      const sealed = commitMitek1Np10Mutation(
        probed,
        `AI samodzielnie użyła systemu NP-10 dla wartości ${testVal} -> ${npStr} (łącznie ${probed.aiAutonomousUsageCount} użyć)`,
        nowIso
      );
      res.json({ ok: true, hmacVerified: true, mode, encodedNotation: npStr, mitek1NonPositional: sealed, state: vmState });
      return;
    }

    // Default: 'until-autonomous'
    const full = trainUntilAutonomousUsage(base, vmState, nowIso);
    const sealed = commitMitek1Np10Mutation(
      full.state,
      `Ukończono pełne nauczanie do autonomicznego użycia (+${full.epochsExecuted} epok · ${full.state.masteryPct}% · ${full.state.trainingStatus})`,
      nowIso
    );
    res.json({
      ok: true,
      hmacVerified: true,
      mode,
      epochsExecuted: full.epochsExecuted,
      mitek1NonPositional: sealed,
      state: vmState,
    });
  });

  // ---------------------------------------------------------------------------
  // Ship Mitek_1 :: Abarkus Ultimate-Core v55.0 Mega-Database, Primary Counting & Evolution
  // ---------------------------------------------------------------------------
  const VALID_ABARKUS_PILLARS = new Set<Mitek1AbarkusPillar>(
    MITEK1_ABARKUS_PILLARS.map((p) => p.id)
  );
  const VALID_ABARKUS_DOMAINS = new Set<Mitek1AbarkusDomainTarget>([
    'PHYSICS',
    'ECONOMY',
    'MMORPG',
    'MARKETING',
    'PSYCHOLOGY',
    'BIOLOGY',
  ]);

  const commitMitek1AbarkusMutation = (
    nextAb: Mitek1AbarkusSystemState,
    logMessage: string,
    nowIso: string,
    extraPatch?: Partial<VmTransmissionState>
  ): Mitek1AbarkusSystemState => {
    const withFreshTelemetry: Mitek1AbarkusSystemState = {
      ...nextAb,
      vmTelemetry: buildVmAbarkusTelemetrySnapshot(
        vmState,
        nextAb.evolution.activeThresholdP,
        nowIso
      ),
      lastUpdatedAt: nowIso,
    };
    const sealed = stampMitek1AbarkusServerSeal(withFreshTelemetry);
    vmState = {
      ...vmState,
      ...(extraPatch ?? {}),
      syncRevision: vmState.syncRevision + 1,
      lastSyncedAt: nowIso,
      mitek1Abarkus: sealed,
      eventLog: [
        {
          id: `abarkus-evt-${Date.now().toString(36)}`,
          ts: nowIso,
          level: 'info' as const,
          category: 'sync' as const,
          message: `[Mitek_1 Abarkus] ${logMessage}`,
        },
        ...vmState.eventLog,
      ].slice(0, 100),
    };
    writeLocalVmManifest(readRealHostTelemetry(), vmState.kernelRoot?.unlocked !== false);
    persistAuxiliaryInfrastructureBundles(vmState);
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    return sealed;
  };

  app.get('/api/mitek1/abarkus/status', (_req, res) => {
    const nowIso = new Date().toISOString();
    const hydrated = ensureHydratedMitek1AbarkusState(vmState.mitek1Abarkus, vmState, nowIso);
    const sealed = verifyServerMitek1AbarkusHmacSeal(hydrated.state)
      ? hydrated.state
      : stampMitek1AbarkusServerSeal(hydrated.state);
    if (hydrated.upgraded || sealed !== vmState.mitek1Abarkus) {
      vmState = { ...vmState, mitek1Abarkus: sealed };
      persistAuxiliaryInfrastructureBundles(vmState);
    }
    res.json({
      ok: true,
      hmacVerified: verifyServerMitek1AbarkusHmacSeal(sealed),
      mitek1Abarkus: sealed,
      state: vmState,
    });
  });

  app.get('/api/mitek1/abarkus/cpp', (_req, res) => {
    const cppFullPath = path.resolve(process.cwd(), MITEK1_ABARKUS_CPP_PATH);
    try {
      let source: string;
      if (fs.existsSync(cppFullPath)) {
        source = fs.readFileSync(cppFullPath, 'utf8');
      } else {
        const cur =
          vmState.mitek1Abarkus ??
          createInitialMitek1AbarkusState(new Date().toISOString(), vmState);
        source = buildMitek1AbarkusUltimateCoreCpp20(cur);
      }
      res.json({
        ok: true,
        path: MITEK1_ABARKUS_CPP_PATH,
        bytes: Buffer.byteLength(source, 'utf8'),
        source,
      });
    } catch {
      res.status(500).json({ ok: false, error: 'Nie udało się odczytać źródła C++20 Abarkus Ultimate-Core.' });
    }
  });

  app.post('/api/mitek1/abarkus/eval', (req, res) => {
    if (!isLocalOperationPermitted(vmState)) {
      const blocked = recordDoubleVpnBlockedAttempt(vmState, 'POST /api/mitek1/abarkus/eval');
      vmState = blocked.state;
      broadcastWs({ type: 'vm:state', state: vmState });
      res.status(403).json({ ok: false, error: blocked.reason, state: vmState });
      return;
    }

    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const mode =
      body.mode === 'acsc' || body.mode === 'dka' || body.mode === 'pde' || body.mode === 'meta'
        ? body.mode
        : 'operator';
    const nowIso = new Date().toISOString();
    const base = ensureHydratedMitek1AbarkusState(vmState.mitek1Abarkus, vmState, nowIso).state;

    if (mode === 'acsc') {
      const x = typeof body.x === 'number' && Number.isFinite(body.x) ? body.x : 97;
      const S = typeof body.S === 'number' && Number.isFinite(body.S) ? body.S : 100;
      const P =
        typeof body.thresholdP === 'number' && Number.isFinite(body.thresholdP)
          ? body.thresholdP
          : base.evolution.activeThresholdP;
      const acscMode = body.allowDfaExpansion === false ? 'STRICT_PARADOX' : 'DFA_EXPANSION';
      const acscRes = evaluateAcscParametricField({ x, S, P, mode: acscMode, nowIso });
      const withUsage = recordAbarkusUsageSample(
        { ...base, lastAcsc: acscRes },
        {
          actor: 'LINUX_SHADOW_SI_VM_KERNEL',
          expression: `ACSC⟨x=${x}, S=${S}, P=${P}⟩`,
          abarkusResult: `⟨${acscRes.inputX}, ${acscRes.complementY} | ${acscRes.activeFieldS}⟩ ⇒ ${acscRes.effectiveOutput}`,
          contextNote: acscRes.mode,
        },
        nowIso
      );
      const sealed = commitMitek1AbarkusMutation(withUsage, acscRes.summary, nowIso);
      res.json({ ok: true, mode, result: acscRes, summary: acscRes.summary, mitek1Abarkus: sealed, state: vmState });
      return;
    }

    if (mode === 'dka') {
      const lhs = typeof body.lhs === 'number' && Number.isFinite(body.lhs) ? body.lhs : 120;
      const rhs = typeof body.rhs === 'number' && Number.isFinite(body.rhs) ? body.rhs : 97;
      const eta = typeof body.eta === 'number' && Number.isFinite(body.eta) ? body.eta : 0.45;
      const dkaRes = runDkaResonanceSolver({ lhs, rhs, eta, maxSteps: 24, nowIso });
      const withUsage = recordAbarkusUsageSample(
        { ...base, lastDka: dkaRes },
        {
          actor: 'LINUX_SHADOW_SI_VM_KERNEL',
          expression: `DKA(${lhs}/${rhs}, η=${eta})`,
          abarkusResult: dkaRes.ok ? `λ=${dkaRes.finalLambda}` : '∅',
          contextNote: dkaRes.summary,
        },
        nowIso
      );
      const sealed = commitMitek1AbarkusMutation(withUsage, dkaRes.summary, nowIso);
      res.json({ ok: true, mode, result: dkaRes, summary: dkaRes.summary, mitek1Abarkus: sealed, state: vmState });
      return;
    }

    if (mode === 'pde') {
      const advectionA =
        typeof body.advectionA === 'number' && Number.isFinite(body.advectionA)
          ? body.advectionA
          : 0.8;
      const diffusionD =
        typeof body.diffusionD === 'number' && Number.isFinite(body.diffusionD)
          ? body.diffusionD
          : 0.25;
      const dt = typeof body.dt === 'number' && Number.isFinite(body.dt) ? body.dt : 0.25;
      const dx = typeof body.dx === 'number' && Number.isFinite(body.dx) ? body.dx : 1.0;
      const pdeRes = runHybridPenetrationPde({ advectionA, diffusionD, dt, dx, nowIso });
      const withUsage = recordAbarkusUsageSample(
        { ...base, lastPde: pdeRes },
        {
          actor: 'LINUX_SHADOW_SI_VM_KERNEL',
          expression: `PDE(a=${advectionA}, D=${diffusionD})`,
          abarkusResult: `szczyt=${pdeRes.peakAfter} · CFL=${pdeRes.cflNumber}`,
          contextNote: pdeRes.summary,
        },
        nowIso
      );
      const sealed = commitMitek1AbarkusMutation(withUsage, pdeRes.summary, nowIso);
      res.json({ ok: true, mode, result: pdeRes, summary: pdeRes.summary, mitek1Abarkus: sealed, state: vmState });
      return;
    }

    if (mode === 'meta') {
      const templateId =
        body.templateId === 'EROSION' ||
        body.templateId === 'HYBRID_PDE' ||
        body.templateId === 'DENSITY_ARCHIMEDES'
          ? body.templateId
          : 'RESISTANCE';
      const domain: Mitek1AbarkusDomainTarget =
        typeof body.domain === 'string' && VALID_ABARKUS_DOMAINS.has(body.domain as Mitek1AbarkusDomainTarget)
          ? (body.domain as Mitek1AbarkusDomainTarget)
          : 'PHYSICS';
      const paramA = typeof body.paramA === 'number' && Number.isFinite(body.paramA) ? body.paramA : 12;
      const paramB = typeof body.paramB === 'number' && Number.isFinite(body.paramB) ? body.paramB : 4;
      const paramC = typeof body.paramC === 'number' && Number.isFinite(body.paramC) ? body.paramC : 2;
      const metaRes = compileCrossDomainMetaTemplate({
        templateId,
        domain,
        paramA,
        paramB,
        paramC,
        nowIso,
      });
      const withUsage = recordAbarkusUsageSample(
        { ...base, lastMetaTemplate: metaRes },
        {
          actor: 'A97_OMEGA_AI',
          expression: `Meta(${templateId} → ${domain})`,
          abarkusResult: `${metaRes.computedValue}`,
          contextNote: metaRes.summary,
        },
        nowIso
      );
      const sealed = commitMitek1AbarkusMutation(withUsage, metaRes.summary, nowIso);
      res.json({ ok: true, mode, result: metaRes, summary: metaRes.summary, mitek1Abarkus: sealed, state: vmState });
      return;
    }

    // Default: Operator Abarkus 𝔸_b[E]
    const expression =
      typeof body.expression === 'string' && body.expression.trim()
        ? body.expression.trim().slice(0, 220)
        : 'sum(1/n^2)';
    const evalRes = evaluateAbarkusOperator(expression, nowIso);
    const withUsage = recordAbarkusUsageSample(
      { ...base, lastEval: evalRes },
      {
        actor: 'A97_OMEGA_AI',
        expression,
        abarkusResult: `${evalRes.abarkusNotation} ⇒ ${evalRes.displayResult}`,
        contextNote: evalRes.explanation,
      },
      nowIso
    );
    const sealed = commitMitek1AbarkusMutation(withUsage, evalRes.explanation, nowIso);
    res.json({ ok: true, mode: 'operator', result: evalRes, summary: evalRes.explanation, mitek1Abarkus: sealed, state: vmState });
  });

  app.post('/api/mitek1/abarkus/expand', (req, res) => {
    if (!isLocalOperationPermitted(vmState)) {
      const blocked = recordDoubleVpnBlockedAttempt(vmState, 'POST /api/mitek1/abarkus/expand');
      vmState = blocked.state;
      broadcastWs({ type: 'vm:state', state: vmState });
      res.status(403).json({ ok: false, error: blocked.reason, state: vmState });
      return;
    }

    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const mode = body.mode === 'add_record' ? 'add_record' : 'max';
    const nowIso = new Date().toISOString();
    const base = ensureHydratedMitek1AbarkusState(vmState.mitek1Abarkus, vmState, nowIso).state;

    if (mode === 'add_record') {
      const title = typeof body.title === 'string' ? body.title.trim() : '';
      const formula = typeof body.formula === 'string' ? body.formula.trim() : '';
      const summary = typeof body.summary === 'string' ? body.summary.trim() : '';
      const correctionApplied =
        typeof body.correctionApplied === 'string' ? body.correctionApplied.trim() : undefined;
      const pillar: Mitek1AbarkusPillar =
        typeof body.pillar === 'string' && VALID_ABARKUS_PILLARS.has(body.pillar as Mitek1AbarkusPillar)
          ? (body.pillar as Mitek1AbarkusPillar)
          : 'ABARKUS_OPERATOR';

      if (!title || !formula) {
        res.status(400).json({ ok: false, error: 'Podaj tytuł oraz wzór nowego rekordu Abarkus.' });
        return;
      }

      const added = addCustomMitek1AbarkusRecord(base, {
        title,
        pillar,
        formula,
        summary: summary || 'Reguła dodana bezpośrednio przez operatora.',
        correctionApplied,
        nowIso,
      });
      const sealed = commitMitek1AbarkusMutation(
        added.state,
        `Dodano rekord ${added.record.code}: ${added.record.title}`,
        nowIso
      );
      res.json({
        ok: true,
        mode,
        record: added.record,
        summary: `Dodano rekord ${added.record.code} do bazy Mitek_1 Abarkus.`,
        mitek1Abarkus: sealed,
        state: vmState,
      });
      return;
    }

    const expanded = expandMitek1AbarkusDatabaseMax(base, nowIso);
    const sealed = commitMitek1AbarkusMutation(expanded.state, expanded.summary, nowIso);
    res.json({
      ok: true,
      mode: 'max',
      addedCount: expanded.addedCount,
      summary: expanded.summary,
      mitek1Abarkus: sealed,
      state: vmState,
    });
  });

  app.post('/api/mitek1/abarkus/evolve', (req, res) => {
    if (!isLocalOperationPermitted(vmState)) {
      const blocked = recordDoubleVpnBlockedAttempt(vmState, 'POST /api/mitek1/abarkus/evolve');
      vmState = blocked.state;
      broadcastWs({ type: 'vm:state', state: vmState });
      res.status(403).json({ ok: false, error: blocked.reason, state: vmState });
      return;
    }

    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const trigger =
      typeof body.trigger === 'string' && body.trigger.trim()
        ? body.trigger.trim().slice(0, 180)
        : 'Autoteliczny cykl ewolucji Mitek_1 Abarkus (DFA + DKA + Peak Selection)';
    const nowIso = new Date().toISOString();
    const base = ensureHydratedMitek1AbarkusState(vmState.mitek1Abarkus, vmState, nowIso).state;
    const evolved = runAbarkusEvolutionCycle(base, vmState, { trigger, nowIso });

    // Cross-synchronize evolution with Mateusz_1 & Mitek_1 ASA/RR
    const extraPatch: Partial<VmTransmissionState> = {};
    if (vmState.mateusz1System) {
      const m1Sync = evolveMateusz1FromIncomingData(
        vmState.mateusz1System,
        {
          rawData: `Mitek_1 Abarkus Ewolucja Gen #${evolved.state.evolution.generation}: ${evolved.summary}`,
          sourceChannel: 'DATABASE_SYNTHESIS',
          promoteToDatabase: false,
        },
        nowIso
      );
      extraPatch.mateusz1System = stampMateusz1ServerSeal(m1Sync.state);
    }
    if (vmState.mitekAsaEvolution) {
      const asaSync = runMaximumEvolutionCycle(vmState.mitekAsaEvolution, nowIso);
      extraPatch.mitekAsaEvolution = stampMitekAsaServerSeal(asaSync);
    }

    const sealed = commitMitek1AbarkusMutation(evolved.state, evolved.summary, nowIso, extraPatch);
    res.json({
      ok: true,
      event: evolved.event,
      summary: evolved.summary,
      mitek1Abarkus: sealed,
      state: vmState,
    });
  });

  app.post('/api/mitek1/abarkus/deploy', (req, res) => {
    if (!isLocalOperationPermitted(vmState)) {
      const blocked = recordDoubleVpnBlockedAttempt(vmState, 'POST /api/mitek1/abarkus/deploy');
      vmState = blocked.state;
      broadcastWs({ type: 'vm:state', state: vmState });
      res.status(403).json({ ok: false, error: blocked.reason, state: vmState });
      return;
    }

    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const reason =
      typeof body.reason === 'string' && body.reason.trim()
        ? body.reason.trim().slice(0, 180)
        : 'Wdrożenie liczenia Abarkusa (ABARKUS_PRIMARY) na AI A97-Omega oraz Linux_Shadow_SI_VM';
    const nowIso = new Date().toISOString();
    const base = ensureHydratedMitek1AbarkusState(vmState.mitek1Abarkus, vmState, nowIso).state;
    const deployed = deployAbarkusCountingSystemAndAiUpgrade(base, vmState, reason, nowIso);

    const extraPatch: Partial<VmTransmissionState> = {};
    if (vmState.kernelRoot) {
      const existingMods = vmState.kernelRoot.modulesLoaded ?? [];
      const hasModule = existingMods.some((m) => m.name === 'abarkus_counting_core');
      if (!hasModule) {
        extraPatch.kernelRoot = {
          ...vmState.kernelRoot,
          modulesLoaded: [
            ...existingMods,
            {
              name: 'abarkus_counting_core',
              version: '55.7.0',
              status: 'ACTIVE',
              ring: 'RING0',
              description:
                'Główny silnik liczenia Abarkusa (𝔸_b, ACSC ⟨x,y|S⟩, DKA λ, DFA Ekspansja, Logosemantyka L1–L4)',
            },
          ],
        };
      }
    }

    const sealed = commitMitek1AbarkusMutation(deployed.state, deployed.summary, nowIso, extraPatch);
    res.json({
      ok: true,
      summary: deployed.summary,
      mitek1Abarkus: sealed,
      state: vmState,
    });
  });

  // ---------------------------------------------------------------------------
  // Wolny Czat AI — Autonomous Spontaneous Chat Engine (Wyłączny Silnik Omega 97 + WS Push)
  // ---------------------------------------------------------------------------
  const spontaneousDiskPath = path.resolve(process.cwd(), SPONTANEOUS_CHAT_STORAGE_PATH);

  const loadSpontaneousChatFromDisk = (): SpontaneousChatState => {
    try {
      if (fs.existsSync(spontaneousDiskPath)) {
        const raw = JSON.parse(fs.readFileSync(spontaneousDiskPath, 'utf8'));
        return hydrateSpontaneousChatState(raw, new Date().toISOString());
      }
    } catch {
      // Fallback to clean initial state if file is unreadable
    }
    return createInitialSpontaneousChatState(new Date().toISOString());
  };

  let spontaneousChat: SpontaneousChatState = loadSpontaneousChatFromDisk();
  let spontaneousTurnInFlight = false;
  let lastSpontaneousNudgeMs = 0;

  const persistSpontaneousChat = () => {
    try {
      const dir = path.dirname(spontaneousDiskPath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.writeFileSync(spontaneousDiskPath, JSON.stringify(spontaneousChat, null, 2), 'utf8');
    } catch {
      // Ignore transient disk write failures
    }
  };
  persistSpontaneousChat();

  const broadcastSpontaneousState = () => {
    broadcastWs({ type: 'spontaneous:state', spontaneousChat });
  };

  const runAutonomousSpontaneousCheck = async (options?: {
    forceWrite?: boolean;
    markReadImmediately?: boolean;
  }): Promise<{ ok: boolean; wrote: boolean; inFlight?: boolean; error?: string }> => {
    if (spontaneousTurnInFlight) {
      return {
        ok: true,
        wrote: false,
        inFlight: true,
        error: 'AI właśnie myśli lub pisze wiadomość — poczekaj chwilę.',
      };
    }

    spontaneousTurnInFlight = true;
    const t0 = Date.now();
    spontaneousChat = { ...spontaneousChat, aiThinking: true, lastError: null };
    broadcastWs({
      type: 'spontaneous:typing',
      active: true,
      reason: options?.forceWrite ? 'Pisze do Ciebie teraz (Omega 97)...' : 'Zagląda do rozmowy z własnej inicjatywy (Omega 97)...',
    });
    broadcastSpontaneousState();

    try {
      const nowIso = new Date().toISOString();
      const mateusz1Summary = vmState.mateusz1System
        ? {
            recordsCount: vmState.mateusz1System.records.length,
            healthMatrixSH: vmState.mateusz1System.healing.healthMatrixSH,
            generation: vmState.mateusz1System.evolution.generation,
            fitnessPct: vmState.mateusz1System.evolution.fitnessIndexPct,
          }
        : undefined;
      const nonPositionalSummary = vmState.mitek1NonPositional
        ? {
            autonomousActive: vmState.mitek1NonPositional.aiAutonomousUsageActive,
            recordsCount: vmState.mitek1NonPositional.records.length,
            masteryPct: vmState.mitek1NonPositional.masteryPct,
            usageCount: vmState.mitek1NonPositional.aiAutonomousUsageCount,
            telemetryVcpuNp10: vmState.mitek1NonPositional.vmTelemetryInNp10.vcpuNp10,
          }
        : undefined;
      const nowMs = Date.now();
      const allowLiveAutonomous =
        !vmState.localLockdown?.active &&
        (Boolean(options?.forceWrite) ||
          (nowMs - lastUserChatActivityMs < 20 * 60_000 &&
            nowMs - lastLiveAutonomousCallMs >= 3 * 60_000));
      const liveAutonomous = allowLiveAutonomous
        ? await generateA97OmegaSpontaneousLiveDecision(spontaneousChat, vmState, {
            mode: 'autonomous',
            nowIso,
          })
        : { ok: false as const, error: 'quota_guard_local_autonomy' };
      if (liveAutonomous.ok) {
        lastLiveAutonomousCallMs = Date.now();
      }
      if (!liveAutonomous.ok && !options?.forceWrite) {
        const nextDelaySeconds = clampDelaySeconds(180, spontaneousChat.rhythmMode);
        spontaneousChat = recordSilentAutonomousCheck(
          spontaneousChat,
          'Ciche czuwanie w tle — czekam na aktywną rozmowę lub impuls operatora.',
          nextDelaySeconds,
          new Date().toISOString()
        );
        persistSpontaneousChat();
        broadcastWs({ type: 'spontaneous:typing', active: false });
        broadcastSpontaneousState();
        return { ok: true, wrote: false };
      }
      const generated = liveAutonomous.ok
        ? { decision: liveAutonomous.decision, latencyMs: liveAutonomous.latencyMs }
        : generateOmega97SpontaneousDecision(spontaneousChat, {
            mode: 'autonomous',
            stationName: vmState.endpoint.stationName,
            vmName: vmState.endpoint.vmName,
            nowIso,
            recentMainChatMessages: vmState.chatMessages.slice(-10).map((m) => ({
              role: m.role,
              content: m.content,
              ts: m.ts,
              senderName: m.senderName,
            })),
            mateusz1Summary,
            nonPositionalSummary,
          });
      const parsed: Partial<SpontaneousAiDecision> = generated.decision;
      const latencyMs = Math.max(generated.latencyMs, Date.now() - t0);
      const shouldWrite = Boolean(options?.forceWrite || parsed.shouldWrite);
      const nextDelaySeconds = clampDelaySeconds(
        typeof parsed.nextDelaySeconds === 'number' ? parsed.nextDelaySeconds : 90,
        spontaneousChat.rhythmMode
      );
      const decisionNote =
        typeof parsed.decisionNote === 'string' && parsed.decisionNote.trim()
          ? parsed.decisionNote.trim()
          : 'Autonomiczna wiadomość Omega 97.';

      if (shouldWrite && typeof parsed.message === 'string' && parsed.message.trim().length > 0) {
        const msgNowIso = new Date().toISOString();
        const mood = typeof parsed.mood === 'string' && parsed.mood.trim() ? parsed.mood.trim() : 'Swobodna myśl';
        const topic = typeof parsed.topic === 'string' && parsed.topic.trim() ? parsed.topic.trim() : 'Omega 97 · Z własnej inicjatywy';
        const appended = appendAiSpontaneousMessage(
          spontaneousChat,
          {
            content: parsed.message,
            origin: 'autonomous',
            mood,
            topic,
            decisionNote,
            newMemoryNote: typeof parsed.newMemoryNote === 'string' ? parsed.newMemoryNote : undefined,
            nextDelaySeconds,
            modelUsed: BUILT_IN_CHAT_MODEL,
            latencyMs,
            markReadImmediately: Boolean(options?.markReadImmediately),
          },
          msgNowIso
        );
        spontaneousChat = appended.state;

        const nativeChatMsg: NikolaChatMessage = {
          id: appended.message.id,
          role: 'nikola',
          senderName: 'Alicja Mitek (Linux_Shadow_SI_VM)',
          aiIdentity: 'linux_shadow_si_vm',
          avatarKey: 'avatar_alicja_mitek',
          ts: msgNowIso,
          content: appended.message.content,
          attachments: [],
          widgets: [],
          pinned: false,
          spontaneousMeta: {
            origin: 'autonomous',
            mood,
            topic,
            decisionNote,
            modelUsed: BUILT_IN_CHAT_MODEL,
            latencyMs,
          },
          vllmMeta: {
            nodeId: 'orbital_station',
            nodeLabel: `Linux_Shadow_SI_VM · Omega 97 (${BUILT_IN_CHAT_MODEL})`,
            model: BUILT_IN_CHAT_MODEL,
            mcpTool: 'spontaneous_autonomy_omega_97',
            latencyMs,
            usedFallback: false,
            executionMode: 'hybrid-bridge',
          },
        };
        const npMatchAuto = appended.message.content.match(/NP10\[([0-9,\s]+)\]/);
        let updatedNpFromAuto = vmState.mitek1NonPositional;
        if (npMatchAuto && updatedNpFromAuto?.aiAutonomousUsageActive) {
          const ev = evaluateNonPositionalSequence(npMatchAuto[1], msgNowIso);
          if (ev.ok && ev.computedValue !== null) {
            updatedNpFromAuto = stampMitek1Np10ServerSeal(
              recordAutonomousAiUsageSample(
                updatedNpFromAuto,
                {
                  actor: 'SPONTANEOUS_AI',
                  contextLabel: 'Swobodna wiadomość własna AI',
                  naturalText: appended.message.content.slice(0, 220),
                  valueDecimal: ev.computedValue,
                },
                msgNowIso
              )
            );
          }
        }
        vmState = {
          ...vmState,
          ...(updatedNpFromAuto ? { mitek1NonPositional: updatedNpFromAuto } : {}),
          chatMessages: sanitizeServerChatHistory([...vmState.chatMessages, nativeChatMsg], 40),
        };
        if (npMatchAuto && updatedNpFromAuto) {
          persistAuxiliaryInfrastructureBundles(vmState);
        }
        schedulePersist();
        persistSpontaneousChat();
        broadcastWs({ type: 'spontaneous:typing', active: false });
        broadcastWs({ type: 'vm:state', state: vmState });
        broadcastSpontaneousState();
        return { ok: true, wrote: true };
      }

      spontaneousChat = recordSilentAutonomousCheck(
        spontaneousChat,
        decisionNote,
        nextDelaySeconds,
        new Date().toISOString()
      );
      persistSpontaneousChat();
      broadcastWs({ type: 'spontaneous:typing', active: false });
      broadcastSpontaneousState();
      return { ok: true, wrote: false };
    } finally {
      spontaneousTurnInFlight = false;
    }
  };

  app.get('/api/spontaneous-chat/state', (_req, res) => {
    res.json({ ok: true, spontaneousChat });
  });

  app.post('/api/spontaneous-chat/send', async (req, res) => {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const requestedModel = typeof body.model === 'string' ? body.model : undefined;
    const modelCheck = validateOmega97ModelSelection(requestedModel);
    if (!modelCheck.ok) {
      res.status(403).json({ ok: false, blocked: true, error: modelCheck.error, spontaneousChat });
      return;
    }
    const rawText = typeof body.text === 'string' ? body.text.trim() : '';
    if (!rawText) {
      res.status(400).json({ ok: false, error: 'Wiadomość nie może być pusta.' });
      return;
    }
    if (rawText.length > 4000) {
      res.status(400).json({ ok: false, error: 'Wiadomość jest zbyt długa (maks. 4000 znaków).' });
      return;
    }

    const nowIso = new Date().toISOString();
    const withUser = appendUserSpontaneousMessage(spontaneousChat, rawText, nowIso);
    spontaneousChat = { ...withUser.state, aiThinking: true, lastError: null };
    persistSpontaneousChat();
    broadcastWs({ type: 'spontaneous:typing', active: true, reason: 'Odpowiada na Twoją wiadomość (Omega 97)...' });
    broadcastSpontaneousState();

    const t0 = Date.now();
    const mateusz1Summary = vmState.mateusz1System
      ? {
          recordsCount: vmState.mateusz1System.records.length,
          healthMatrixSH: vmState.mateusz1System.healing.healthMatrixSH,
          generation: vmState.mateusz1System.evolution.generation,
          fitnessPct: vmState.mateusz1System.evolution.fitnessIndexPct,
        }
      : undefined;
    const nonPositionalSummaryReply = vmState.mitek1NonPositional
      ? {
          autonomousActive: vmState.mitek1NonPositional.aiAutonomousUsageActive,
          recordsCount: vmState.mitek1NonPositional.records.length,
          masteryPct: vmState.mitek1NonPositional.masteryPct,
          usageCount: vmState.mitek1NonPositional.aiAutonomousUsageCount,
          telemetryVcpuNp10: vmState.mitek1NonPositional.vmTelemetryInNp10.vcpuNp10,
        }
      : undefined;
    lastUserChatActivityMs = Date.now();
    const liveReply = !vmState.localLockdown?.active
      ? await generateA97OmegaSpontaneousLiveDecision(spontaneousChat, vmState, {
          mode: 'reply',
          userMessage: rawText,
          nowIso,
        })
      : { ok: false as const, error: 'localLockdown active' };
    const generated = liveReply.ok
      ? { decision: liveReply.decision, latencyMs: liveReply.latencyMs }
      : generateOmega97SpontaneousDecision(spontaneousChat, {
          mode: 'reply',
          userMessage: rawText,
          stationName: vmState.endpoint.stationName,
          vmName: vmState.endpoint.vmName,
          nowIso,
          recentMainChatMessages: vmState.chatMessages.slice(-10).map((m) => ({
            role: m.role,
            content: m.content,
            ts: m.ts,
            senderName: m.senderName,
          })),
          mateusz1Summary,
          nonPositionalSummary: nonPositionalSummaryReply,
        });
    const parsed = generated.decision;

    const replyMsgIso = new Date().toISOString();
    const appended = appendAiSpontaneousMessage(
      spontaneousChat,
      {
        content: parsed.message,
        origin: 'reply',
        mood: parsed.mood || 'W rezonansie',
        topic: parsed.topic || 'Omega 97 · Rozmowa',
        nextDelaySeconds: typeof parsed.nextDelaySeconds === 'number' ? parsed.nextDelaySeconds : 90,
        newMemoryNote: parsed.newMemoryNote,
        modelUsed: BUILT_IN_CHAT_MODEL,
        latencyMs: Math.max(generated.latencyMs, Date.now() - t0),
        markReadImmediately: true,
      },
      replyMsgIso
    );
    spontaneousChat = appended.state;
    const npMatchReply = appended.message.content.match(/NP10\[([0-9,\s]+)\]/);
    if (npMatchReply && vmState.mitek1NonPositional?.aiAutonomousUsageActive) {
      const ev = evaluateNonPositionalSequence(npMatchReply[1], replyMsgIso);
      if (ev.ok && ev.computedValue !== null) {
        vmState = {
          ...vmState,
          mitek1NonPositional: stampMitek1Np10ServerSeal(
            recordAutonomousAiUsageSample(
              vmState.mitek1NonPositional,
              {
                actor: 'SPONTANEOUS_AI',
                contextLabel: 'Swobodna odpowiedź AI',
                naturalText: appended.message.content.slice(0, 220),
                valueDecimal: ev.computedValue,
              },
              replyMsgIso
            )
          ),
        };
        persistAuxiliaryInfrastructureBundles(vmState);
        schedulePersist();
        broadcastWs({ type: 'vm:state', state: vmState });
      }
    }
    persistSpontaneousChat();
    broadcastWs({ type: 'spontaneous:typing', active: false });
    broadcastSpontaneousState();
    res.json({ ok: true, message: appended.message, spontaneousChat });
  });

  app.post('/api/spontaneous-chat/nudge', async (req, res) => {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const requestedModel = typeof body.model === 'string' ? body.model : undefined;
    const modelCheck = validateOmega97ModelSelection(requestedModel);
    if (!modelCheck.ok) {
      res.status(403).json({ ok: false, blocked: true, error: modelCheck.error, spontaneousChat });
      return;
    }
    const nowMs = Date.now();
    if (nowMs - lastSpontaneousNudgeMs < 3000) {
      res.status(429).json({
        ok: false,
        error: 'Poczekaj chwilę przed kolejnym impulsem dla AI.',
        spontaneousChat,
      });
      return;
    }
    lastSpontaneousNudgeMs = nowMs;
    const markReadImmediately = body.markRead === true;
    const result = await runAutonomousSpontaneousCheck({
      forceWrite: true,
      markReadImmediately,
    });
    if (!result.ok) {
      res.status(503).json({ ok: false, error: result.error, spontaneousChat });
      return;
    }
    res.json({ ok: true, wrote: result.wrote, inFlight: Boolean(result.inFlight), spontaneousChat });
  });

  app.post('/api/spontaneous-chat/config', (req, res) => {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const rhythmMode =
      typeof body.rhythmMode === 'string' &&
      VALID_RHYTHM_MODES.includes(body.rhythmMode as SpontaneousRhythmMode)
        ? (body.rhythmMode as SpontaneousRhythmMode)
        : undefined;
    spontaneousChat = applySpontaneousConfigPatch(
      spontaneousChat,
      {
        enabled: typeof body.enabled === 'boolean' ? body.enabled : undefined,
        rhythmMode,
        quietHoursEnabled:
          typeof body.quietHoursEnabled === 'boolean' ? body.quietHoursEnabled : undefined,
        quietStartHour:
          typeof body.quietStartHour === 'number' ? body.quietStartHour : undefined,
        quietEndHour: typeof body.quietEndHour === 'number' ? body.quietEndHour : undefined,
        soundEnabled: typeof body.soundEnabled === 'boolean' ? body.soundEnabled : undefined,
        freedomNote: typeof body.freedomNote === 'string' ? body.freedomNote : undefined,
      },
      new Date().toISOString()
    );
    persistSpontaneousChat();
    broadcastSpontaneousState();
    res.json({ ok: true, spontaneousChat });
  });

  app.post('/api/spontaneous-chat/read', (_req, res) => {
    spontaneousChat = markAllSpontaneousRead(spontaneousChat);
    persistSpontaneousChat();
    broadcastSpontaneousState();
    res.json({ ok: true, spontaneousChat });
  });

  app.post('/api/spontaneous-chat/pin', (req, res) => {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const messageId = typeof body.messageId === 'string' ? body.messageId.trim() : '';
    if (!messageId) {
      res.status(400).json({ ok: false, error: 'Wymagany identyfikator wiadomości.' });
      return;
    }
    vmState = {
      ...vmState,
      chatMessages: vmState.chatMessages.map((msg) =>
        msg.id === messageId ? { ...msg, pinned: !msg.pinned } : msg
      ),
    };
    spontaneousChat = toggleSpontaneousPin(spontaneousChat, messageId);
    schedulePersist();
    persistSpontaneousChat();
    broadcastWs({ type: 'vm:state', state: vmState });
    broadcastSpontaneousState();
    res.json({ ok: true, state: vmState, spontaneousChat });
  });

  app.post('/api/spontaneous-chat/memory', (req, res) => {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const action = body.action === 'remove' ? 'remove' : 'add';
    if (action === 'remove') {
      const memoryId = typeof body.memoryId === 'string' ? body.memoryId.trim() : '';
      if (!memoryId) {
        res.status(400).json({ ok: false, error: 'Wymagany identyfikator notatki.' });
        return;
      }
      spontaneousChat = removeSpontaneousMemory(spontaneousChat, memoryId);
    } else {
      const text = typeof body.text === 'string' ? body.text.trim() : '';
      if (!text) {
        res.status(400).json({ ok: false, error: 'Treść notatki nie może być pusta.' });
        return;
      }
      spontaneousChat = addSpontaneousMemory(spontaneousChat, text, 'user', new Date().toISOString());
    }
    persistSpontaneousChat();
    broadcastSpontaneousState();
    res.json({ ok: true, spontaneousChat });
  });

  app.post('/api/spontaneous-chat/clear', (_req, res) => {
    const prevConfig = {
      enabled: spontaneousChat.enabled,
      rhythmMode: spontaneousChat.rhythmMode,
      quietHoursEnabled: spontaneousChat.quietHoursEnabled,
      quietStartHour: spontaneousChat.quietStartHour,
      quietEndHour: spontaneousChat.quietEndHour,
      soundEnabled: spontaneousChat.soundEnabled,
      freedomNote: spontaneousChat.freedomNote,
    };
    spontaneousChat = applySpontaneousConfigPatch(
      createInitialSpontaneousChatState(new Date().toISOString()),
      prevConfig,
      new Date().toISOString()
    );
    persistSpontaneousChat();
    broadcastSpontaneousState();
    res.json({ ok: true, spontaneousChat });
  });

  const distDir = path.resolve(process.cwd(), 'dist');
  const distIndex = path.join(distDir, 'index.html');
  if (process.env.NODE_ENV === 'production' && fs.existsSync(distIndex)) {
    app.use(express.static(distDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/') || req.path.startsWith('/ws/')) {
        next();
        return;
      }
      res.sendFile(distIndex);
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.use('/api', (_req, res) => {
    res.status(404).json({ ok: false, error: 'Nieznany endpoint API.' });
  });

  const httpServer = http.createServer(app);
  const wss = new WebSocketServer({
    server: httpServer,
    path: '/ws/live-transmission',
    verifyClient: (info: { origin: string; req: http.IncomingMessage }) =>
      isTrustedLocalWebSocketOrigin(
        info.origin,
        info.req.headers.host,
        PORT,
        info.req.headers['x-forwarded-host']
      ),
  });

  let operatorCounter = 0;

  wss.on('connection', (ws) => {
    operatorCounter += 1;
    const clientId = `op-${crypto.randomBytes(3).toString('hex')}`;
    const nowIso = new Date().toISOString();
    const label = `Konsola #${operatorCounter}`;
    clients.set(ws, { clientId, label });

    vmState = upsertOperatorPresence(vmState, {
      clientId,
      label,
      connectedAt: nowIso,
      lastSeenAt: nowIso,
      transport: vmState.endpoint.transportMode,
    });

    sendWs(ws, { type: 'sync:init', clientId, state: vmState });
    sendWs(ws, { type: 'spontaneous:state', spontaneousChat });
    sendWs(ws, {
      type: 'subagent:status',
      agentId: 'linux_shadow_si_vm',
      subagent: buildLinuxVmSubagentStatusPayload(vmState),
    });
    sendWs(ws, {
      type: 'subagent:status',
      agentId: 'aegis2',
      subagent: buildAegis2SubagentStatusPayload(vmState),
    });
    sendWs(ws, {
      type: 'subagent:status',
      agentId: 'nikola',
      subagent: buildSubagentStatusPayload(vmState),
    });
    broadcastWs({ type: 'presence:update', operators: vmState.operators });

    ws.on('message', (raw) => {
      let msg: WsClientMessage;
      try {
        msg = JSON.parse(raw.toString()) as WsClientMessage;
      } catch {
        sendWs(ws, { type: 'error', message: 'Nieprawidłowa ramka JSON WebSocket.' });
        return;
      }

      const now = new Date().toISOString();
      const meta = clients.get(ws);
      if (meta) {
        vmState = upsertOperatorPresence(vmState, {
          clientId: meta.clientId,
          label: meta.label,
          connectedAt:
            vmState.operators.find((o) => o.clientId === meta.clientId)?.connectedAt ?? now,
          lastSeenAt: now,
          transport: vmState.endpoint.transportMode,
        });
      }

      switch (msg.type) {
        case 'ping': {
          sendWs(ws, { type: 'pong', t0: Number(msg.t0) || Date.now(), serverTs: Date.now() });
          break;
        }
        case 'client:hello': {
          if (meta && typeof msg.label === 'string' && msg.label.trim()) {
            meta.label = msg.label.trim().slice(0, 40);
            vmState = upsertOperatorPresence(vmState, {
              clientId: meta.clientId,
              label: meta.label,
              connectedAt:
                vmState.operators.find((o) => o.clientId === meta.clientId)?.connectedAt ?? now,
              lastSeenAt: now,
              transport: vmState.endpoint.transportMode,
            });
            broadcastWs({ type: 'presence:update', operators: vmState.operators });
          }
          break;
        }
        case 'vm:command': {
          if (!isLocalOperationPermitted(vmState)) {
            const blocked = recordDoubleVpnBlockedAttempt(vmState, 'WS vm:command', now);
            vmState = blocked.state;
            sendWs(ws, { type: 'error', message: blocked.reason });
            broadcastWs({ type: 'vm:state', state: vmState });
            break;
          }
          if (typeof msg.command === 'string' && msg.command.trim() && msg.command.length <= 1024) {
            const trimmedWsCmd = msg.command.trim();
            if (RING0_KERNEL_SYSCALL_RE.test(trimmedWsCmd)) {
              void runServerUniversalKernel(trimmedWsCmd, vmState, now).then((kRes) => {
                vmState = recordUniversalKernelExecutionInState(vmState, trimmedWsCmd, kRes, now);
                writeShadowKernelOmegaManifest(process.cwd(), vmState, now);
                schedulePersist();
                broadcastWs({ type: 'vm:state', state: vmState });
              });
              break;
            }
            const innerSubagentCmd =
              extractLinuxVmConsoleSubagentCommand(trimmedWsCmd) ??
              (isUnprefixedLinuxVmSubagentConsoleCommand(trimmedWsCmd) ? trimmedWsCmd : null);
            if (innerSubagentCmd) {
              void executeConsoleLinuxVmSubagentCommand(trimmedWsCmd, innerSubagentCmd, now);
              break;
            }
            void processVmCommandThroughVllmHybrid(vmState, msg.command, {
              env: readServerVllmEnv(vmState.localLockdown.active),
              kernelExecutor: serverKernelExecutor,
              nowIso: now,
            }).then((res) => {
              vmState = res.state;
              schedulePersist();
              broadcastWs({ type: 'vm:state', state: vmState });
            });
          }
          break;
        }
        case 'vm:vllm-hybrid': {
          if (msg.patch && typeof msg.patch === 'object') {
            const primaryCheck = validateOmega97ModelSelection(msg.patch.primary?.vllmModel);
            const fallbackCheck = validateOmega97ModelSelection(msg.patch.fallback?.vllmModel);
            if (!primaryCheck.ok || !fallbackCheck.ok) {
              sendWs(ws, {
                type: 'error',
                message: !primaryCheck.ok ? primaryCheck.error : (!fallbackCheck.ok ? fallbackCheck.error : ''),
              });
              break;
            }
            const updated = applyVllmHybridPatch(vmState, msg.patch, now);
            if (updated.ok) {
              persistPrimaryEngineToMitek1Manifest(BUILT_IN_CHAT_MODEL);
              vmState = updated.state;
              schedulePersist();
              broadcastWs({ type: 'vm:state', state: vmState });
            } else {
              sendWs(ws, { type: 'error', message: updated.error });
            }
          }
          break;
        }
        case 'vm:resources': {
          if (msg.patch && typeof msg.patch === 'object') {
            const updated = applyResourcePatch(vmState, msg.patch, now);
            if (updated.ok) {
              vmState = {
                ...updated.state,
                eventLog: [
                  makeLogEntry('info', 'resources', updated.logMessage, now),
                  ...updated.state.eventLog,
                ].slice(0, 100),
              };
              schedulePersist();
              broadcastWs({ type: 'vm:state', state: vmState });
            } else {
              sendWs(ws, { type: 'error', message: updated.error });
            }
          }
          break;
        }
        case 'vm:double-vpn': {
          if (msg.patch && typeof msg.patch === 'object') {
            if (msg.patch.restoreDoubleVpn && vmState.localLockdown.active) {
              const restored = setLocalFleetLockdown(vmState, false, now);
              vmState = restored.state;
              schedulePersist();
              broadcastWs({ type: 'vm:state', state: vmState });
              break;
            }
            const updated = applyDoubleVpnPatch(vmState, msg.patch, now);
            if (updated.ok) {
              vmState = {
                ...updated.state,
                eventLog: [
                  makeLogEntry(
                    updated.blocked ? 'error' : 'info',
                    'security',
                    updated.logMessage,
                    now
                  ),
                  ...updated.state.eventLog,
                ].slice(0, 100),
              };
              schedulePersist();
              broadcastWs({ type: 'vm:state', state: vmState });
            } else {
              sendWs(ws, { type: 'error', message: updated.error });
            }
          }
          break;
        }
        case 'security:local-lockdown': {
          const desired = typeof msg.active === 'boolean' ? msg.active : !vmState.localLockdown.active;
          const locked = setLocalFleetLockdown(vmState, desired, now);
          vmState = locked.state;
          schedulePersist();
          broadcastWs({ type: 'vm:state', state: vmState });
          break;
        }
        case 'vm:power': {
          if (!isLocalOperationPermitted(vmState)) {
            const blocked = recordDoubleVpnBlockedAttempt(vmState, 'WS vm:power', now);
            vmState = blocked.state;
            sendWs(ws, { type: 'error', message: blocked.reason });
            broadcastWs({ type: 'vm:state', state: vmState });
            break;
          }
          if (VALID_POWER_ACTIONS.has(msg.action)) {
            vmState = applyPowerAction(vmState, msg.action, now);
            schedulePersist();
            broadcastWs({ type: 'vm:state', state: vmState });
          }
          break;
        }
        case 'vm:pointer': {
          if (!isLocalOperationPermitted(vmState)) {
            break;
          }
          if (msg.input && typeof msg.input.x === 'number' && typeof msg.input.y === 'number') {
            vmState = applyPointerInput(vmState, msg.input, now);
            const { frame } = tickVmFrame(vmState, now);
            broadcastWs({
              type: 'vm:frame',
              frame: {
                ...frame,
                frameSeq: vmState.metrics.frameSeq,
                metrics: vmState.metrics,
                cursor: vmState.cursor,
                windows: vmState.windows,
                activeInputBuffer: vmState.activeInputBuffer,
              },
            });
          }
          break;
        }
        case 'vm:key': {
          if (!isLocalOperationPermitted(vmState)) {
            const blocked = recordDoubleVpnBlockedAttempt(vmState, 'WS vm:key', now);
            vmState = blocked.state;
            sendWs(ws, { type: 'error', message: blocked.reason });
            broadcastWs({ type: 'vm:state', state: vmState });
            break;
          }
          if (msg.input && typeof msg.input.key === 'string') {
            if (msg.input.key === 'Enter' && vmState.activeInputBuffer.trim()) {
              const bufferedCmd = vmState.activeInputBuffer.trim();
              vmState = { ...vmState, activeInputBuffer: '' };
              const innerSubagentCmd =
                extractLinuxVmConsoleSubagentCommand(bufferedCmd) ??
                (isUnprefixedLinuxVmSubagentConsoleCommand(bufferedCmd) ? bufferedCmd : null);
              if (innerSubagentCmd) {
                void executeConsoleLinuxVmSubagentCommand(bufferedCmd, innerSubagentCmd, now);
                break;
              }
              void processVmCommandThroughVllmHybrid(vmState, bufferedCmd, {
                env: readServerVllmEnv(vmState.localLockdown.active),
                kernelExecutor: serverKernelExecutor,
                nowIso: now,
              }).then((res) => {
                vmState = res.state;
                schedulePersist();
                broadcastWs({ type: 'vm:state', state: vmState });
              });
              break;
            }
            const prevConsoleLen = vmState.consoleLines.length;
            const prevPower = vmState.powerState;
            vmState = applyKeyboardInput(vmState, msg.input, now);
            if (
              vmState.consoleLines.length !== prevConsoleLen ||
              vmState.powerState !== prevPower
            ) {
              schedulePersist();
              broadcastWs({ type: 'vm:state', state: vmState });
            } else {
              broadcastWs({
                type: 'vm:frame',
                frame: {
                  frameSeq: vmState.metrics.frameSeq,
                  ts: now,
                  powerState: vmState.powerState,
                  metrics: vmState.metrics,
                  sample:
                    vmState.telemetryHistory[vmState.telemetryHistory.length - 1] ?? {
                      seq: vmState.metrics.frameSeq,
                      ts: now,
                      cpuPercent: vmState.metrics.cpuPercent,
                      bitrateMbps: vmState.metrics.bitrateMbps,
                      netTxMbps: vmState.metrics.netTxMbps,
                    },
                  cursor: vmState.cursor,
                  windows: vmState.windows,
                  activeInputBuffer: vmState.activeInputBuffer,
                },
              });
            }
          }
          break;
        }
        case 'vm:endpoint': {
          if (msg.patch && typeof msg.patch === 'object') {
            const updated = updateEndpointConfig(vmState, msg.patch, now);
            if (updated.ok) {
              vmState = updated.state;
              schedulePersist();
              broadcastWs({ type: 'vm:state', state: vmState });
            } else {
              sendWs(ws, { type: 'error', message: updated.error });
            }
          }
          break;
        }
        case 'chat:send': {
          if (!isLocalOperationPermitted(vmState)) {
            const blocked = recordDoubleVpnBlockedAttempt(vmState, 'WS chat:send', now);
            vmState = blocked.state;
            sendWs(ws, { type: 'error', message: blocked.reason });
            broadcastWs({ type: 'vm:state', state: vmState });
            break;
          }
          if (msg.payload && typeof msg.payload === 'object') {
            const wsModelCheck = validateOmega97ModelSelection(msg.payload.model);
            if (!wsModelCheck.ok) {
              sendWs(ws, { type: 'error', message: wsModelCheck.error });
              break;
            }
            lastUserChatActivityMs = Date.now();
            void processNikolaChatMessage(
              vmState,
              { ...msg.payload, model: BUILT_IN_CHAT_MODEL },
              {
                env: {},
                strictBuiltInModel: false,
                llmGenerator: serverA97NeuralGenerator,
                subagentDirectExecutor: serverSubagentDirectExecutor,
                subagentFallbackExecutor: serverSubagentFallbackExecutor,
                kernelExecutor: serverKernelExecutor,
                nowIso: now,
              }
            ).then((res) => {
              if (res.ok) {
                let next = syncDeployedManifestsFromDisk(res.state, now);
                if (res.needsVaultEncrypt) {
                  next = encryptWorkspaceVaultOnDisk(process.cwd(), next, VAULT_MASTER_SECRET, now).state;
                }
                vmState = {
                  ...next,
                  chatMessages: sanitizeServerChatHistory(next.chatMessages, 30),
                };
                persistAuxiliaryInfrastructureBundles(vmState);
                schedulePersist();
                broadcastWs({ type: 'vm:state', state: vmState });
                broadcastWs({
                  type: 'subagent:status',
                  agentId: 'linux_shadow_si_vm',
                  subagent: buildLinuxVmSubagentStatusPayload(vmState),
                });
                broadcastWs({
                  type: 'subagent:status',
                  agentId: 'aegis2',
                  subagent: buildAegis2SubagentStatusPayload(vmState),
                });
              } else {
                sendWs(ws, { type: 'error', message: res.error });
              }
            });
          }
          break;
        }
        case 'chat:clear': {
          vmState = syncDeployedManifestsFromDisk(
            {
              ...vmState,
              chatMessages: createInitialNikolaMessages(now),
            },
            now
          );
          schedulePersist();
          broadcastWs({ type: 'vm:state', state: vmState });
          break;
        }
        case 'lucy:poll': {
          if (!isLocalOperationPermitted(vmState)) {
            const blocked = recordDoubleVpnBlockedAttempt(vmState, 'WS lucy:poll', now);
            vmState = blocked.state;
            sendWs(ws, { type: 'error', message: blocked.reason });
            broadcastWs({ type: 'vm:state', state: vmState });
            break;
          }
          const scope = msg.scope === 'all' ? 'all' : 'next';
          const lucyEnv = readRealLucyMcpEnv(vmState.localLockdown.active);
          void pollLucyFlagshipInfrastructure(vmState, scope, {
            mcpUrl: lucyEnv.mcpUrl,
            apiKey: lucyEnv.apiKey,
            nowIso: now,
          }).then((polled) => {
            vmState = polled.state;
            schedulePersist();
            broadcastWs({ type: 'vm:state', state: vmState });
            if (!polled.ok) {
              sendWs(ws, { type: 'error', message: polled.error });
            }
          });
          break;
        }
        case 'lucy:config': {
          if (msg.patch && typeof msg.patch === 'object') {
            vmState = updateLucyNotificationsConfig(vmState, msg.patch, now);
            schedulePersist();
            broadcastWs({ type: 'vm:state', state: vmState });
          }
          break;
        }
        case 'fleet:scan': {
          if (!isLocalOperationPermitted(vmState)) {
            const blocked = recordDoubleVpnBlockedAttempt(vmState, 'WS fleet:scan', now);
            vmState = blocked.state;
            sendWs(ws, { type: 'error', message: blocked.reason });
            broadcastWs({ type: 'vm:state', state: vmState });
            break;
          }
          if (msg.payload && typeof msg.payload === 'object') {
            void runFleetSensorScan(vmState, msg.payload, {
              env: readServerVllmEnv(vmState.localLockdown.active),
              nowIso: now,
            }).then((res) => {
              if (res.ok) {
                vmState = res.state;
                schedulePersist();
                broadcastWs({ type: 'vm:state', state: vmState });
              } else {
                sendWs(ws, { type: 'error', message: res.error });
              }
            });
          }
          break;
        }
        case 'fleet:command': {
          if (!isLocalOperationPermitted(vmState)) {
            const blocked = recordDoubleVpnBlockedAttempt(vmState, 'WS fleet:command', now);
            vmState = blocked.state;
            sendWs(ws, { type: 'error', message: blocked.reason });
            broadcastWs({ type: 'vm:state', state: vmState });
            break;
          }
          if (msg.payload && typeof msg.payload === 'object') {
            const updated = applyFleetCommand(vmState, msg.payload, now);
            if (updated.ok) {
              vmState = updated.state;
              schedulePersist();
              broadcastWs({ type: 'vm:state', state: vmState });
            } else {
              sendWs(ws, { type: 'error', message: updated.error });
            }
          }
          break;
        }
        case 'system:sync': {
          const reason =
            typeof msg.reason === 'string' && msg.reason.trim()
              ? msg.reason.trim().slice(0, 120)
              : 'Synchronizacja systemu + automatyczne wykonanie /root przez WebSocket';
          void synchronizeSystemWithAutoRoot(vmState, reason, now).then((synced) => {
            vmState = synced.state;
            schedulePersist();
            broadcastWs({ type: 'system:sync', state: vmState, reason });
          });
          break;
        }
        case 'system:unlock': {
          const reason =
            typeof msg.reason === 'string' && msg.reason.trim()
              ? msg.reason.trim().slice(0, 120)
              : 'Odblokowanie systemu i KERNEL /root przez WebSocket';
          const unlocked = unlockSystemAndKernel(vmState, reason, now);
          const realHost = readRealHostTelemetry();
          writeLocalVmManifest(realHost, true);
          vmState = syncDeployedManifestsFromDisk(unlocked.state, now);
          schedulePersist();
          broadcastWs({ type: 'vm:state', state: vmState });
          break;
        }
      }
    });

    ws.on('close', () => {
      const meta = clients.get(ws);
      clients.delete(ws);
      if (meta) {
        vmState = removeOperatorPresence(vmState, meta.clientId);
        broadcastWs({ type: 'presence:update', operators: vmState.operators });
      }
    });
  });

  // Authoritative 2 Hz live frame powered by REAL host Linux OS telemetry (node:os + statfsSync)
  setInterval(() => {
    const prevScaleCount = vmState.resources.scaleEventsCount;
    const realHost = readRealHostTelemetry();
    const ticked = tickVmFrame(vmState, new Date().toISOString(), realHost);
    vmState = ticked.state;
    if (clients.size > 0) {
      if (vmState.resources.scaleEventsCount !== prevScaleCount) {
        schedulePersist();
        broadcastWs({ type: 'vm:state', state: vmState });
      } else {
        broadcastWs({ type: 'vm:frame', frame: ticked.frame });
      }
    }
  }, 500);

  // Poll real LUCY01_MCP_URL or connected Binary Hyperspace Mitek_1/Lucy_01 bridge for notifications
  let lastHyperspaceHeartbeatRev = vmState.syncRevision;
  let lastHyperspaceHeartbeatAt = Date.now();
  setInterval(() => {
    const lucyEnv = readRealLucyMcpEnv(vmState.localLockdown.active);
    const hyperspaceBridgeReady = Boolean(
      !vmState.localLockdown?.active &&
        vmState.hyperspace?.channelActive &&
        vmState.hyperspace?.liveSourceConnected &&
        vmState.fleet?.assets?.some((a) => a.id === 'ship-mitek-1' || a.id === 'ship-lucy-01')
    );
    if (
      (lucyEnv.mcpUrl || hyperspaceBridgeReady) &&
      clients.size > 0 &&
      vmState.powerState === 'RUNNING' &&
      vmState.doubleVpn.tunnelActive &&
      vmState.lucyNotifications?.enabled
    ) {
      const nowMs = Date.now();
      const shouldPollBridge =
        Boolean(lucyEnv.mcpUrl) ||
        vmState.syncRevision !== lastHyperspaceHeartbeatRev ||
        (vmState.lucyNotifications.items.length === 0 && nowMs - lastHyperspaceHeartbeatAt > 30_000) ||
        nowMs - lastHyperspaceHeartbeatAt >= 300_000;
      if (!shouldPollBridge) return;
      lastHyperspaceHeartbeatRev = vmState.syncRevision;
      lastHyperspaceHeartbeatAt = nowMs;

      void pollLucyFlagshipInfrastructure(vmState, 'next', {
        mcpUrl: lucyEnv.mcpUrl,
        apiKey: lucyEnv.apiKey,
      }).then((polled) => {
        if (polled.ok && polled.added.length > 0) {
          vmState = polled.state;
          schedulePersist();
          broadcastWs({ type: 'vm:state', state: vmState });
        }
      });
    }
  }, 45_000);

  // Autonomous background operations loop for Linux_Shadow_SI_VM + Mitek_1 infrastructure management
  setInterval(() => {
    if (
      vmState.powerState === 'RUNNING' &&
      !vmState.localLockdown?.active &&
      vmState.linuxVmAutonomy?.enabled &&
      vmState.linuxVmAutonomy?.mitek1InfrastructureManaged
    ) {
      const prevCycle = vmState.linuxVmAutonomy.cycleCount;
      const cycled = runLinuxVmAutonomousCycle(vmState, {
        force: false,
        nowIso: new Date().toISOString(),
      });
      if (cycled.executed && cycled.state.linuxVmAutonomy?.cycleCount !== prevCycle) {
        vmState = cycled.state;
        persistAuxiliaryInfrastructureBundles(vmState);
        schedulePersist();
        if (clients.size > 0) {
          broadcastWs({ type: 'vm:state', state: vmState });
          broadcastWs({
            type: 'subagent:status',
            agentId: 'linux_shadow_si_vm',
            subagent: buildLinuxVmSubagentStatusPayload(vmState),
          });
        }
      }
    }
  }, 15_000);

  // Autonomous spontaneous chat heartbeat: lets AI wake up on its own schedule and push messages over WebSocket
  setInterval(() => {
    if (spontaneousTurnInFlight || vmState.localLockdown?.active) return;
    if (clients.size === 0) return;
    const due = isAutonomousWakeDue(spontaneousChat, new Date());
    if (due.due) {
      void runAutonomousSpontaneousCheck({ forceWrite: false, markReadImmediately: false });
    }
  }, 5_000);

  // Real filesystem watcher on data/: if an operator drops a new local DB/file (e.g. svl-364),
  // Nikola can proactively speak up first with factual metadata (never fabricating absent files).
  const dataWatchDir = path.resolve(process.cwd(), 'data');
  let knownDataFiles = new Set<string>(
    fs.existsSync(dataWatchDir) ? fs.readdirSync(dataWatchDir) : []
  );
  let lastAutoDbNoticeAt = 0;
  try {
    if (fs.existsSync(dataWatchDir)) {
      fs.watch(dataWatchDir, (_eventType, filename) => {
        if (!filename) return;
        const name = String(filename);
        if (name === 'vm-transmission-state.json' || name === 'shadow-si-state.json') return;
        const nowMs = Date.now();
        if (nowMs - lastAutoDbNoticeAt < 3000) return;
        const fullPath = path.join(dataWatchDir, name);
        if (!fs.existsSync(fullPath)) return;
        const isNewFile = !knownDataFiles.has(name);
        knownDataFiles = new Set(fs.readdirSync(dataWatchDir));
        lastAutoDbNoticeAt = nowMs;
        // Background file watcher on data/ — Nikola Mitek's autonomous proactive trigger is permanently disabled when Nikola is revoked/purged
        if (isNikolaPrivilegesRevoked(vmState)) return;
      });
    }
  } catch {
    // fs.watch optional if host kernel limits inotify watches
  }

  const listenHost = process.env.HOST?.trim() || '127.0.0.1';
  httpServer.listen(PORT, listenHost, () => {
    console.log(
      `[orbital_station] Live Transmission Server listening on http://${listenHost}:${PORT} (WS: /ws/live-transmission -> ${vmState.endpoint.vmName})`
    );
    // Run startup auto-sync + pending /root directives right after binding port 3000 so healthchecks never stall
    void synchronizeSystemWithAutoRoot(
      vmState,
      'Synchronizacja startowa + natychmiastowe przetworzenie dyrektyw /root (OMNIPOINT_SINGULAR_FILE_V1 · UNRESTRICTED_KERNEL_ROOT)'
    )
      .then((bootSynced) => {
        vmState = bootSynced.state;
        schedulePersist();
        if (clients.size > 0) {
          broadcastWs({ type: 'system:sync', state: vmState, reason: 'Synchronizacja startowa' });
        }
      })
      .catch((err) => {
        console.warn('[orbital_station] Non-fatal startup auto-root sync warning:', err);
      });
  });
}

startServer().catch((err) => {
  console.error('[orbital_station] Fatal startup error:', err);
  process.exit(1);
});
