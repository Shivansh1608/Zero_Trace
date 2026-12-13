import { create } from 'zustand';
import storyData from '../data/story.json';
import { soundManager } from '../audio/soundManager';
import {
  clearGameSnapshot,
  loadGameSnapshot,
  saveGameSnapshot,
} from '../core/saveSystem';
import { executeTerminalCommand, formatLine } from '../engine/commands/executeCommand';
import {
  areAllRequiredObjectivesDone,
  getMissionById,
  isMissionUnlocked,
  updateObjectivesForEvent,
} from '../engine/missionEngine';
import { buildRuntimeNetwork, isNodeAccessible } from '../engine/networkGenerator';
import { getShopItemById, xpRequiredForLevel } from '../engine/toolUtils';
import {
  applyNoisyActionSpike,
  applyStealthReduction,
  computeTraceTickDelta,
  computeTracedPenalty,
  getProxyTraceMultiplier,
} from '../engine/traceSystem';
import type {
  AppId,
  MailMessage,
  MissionDefinition,
  MissionObjective,
  NotificationItem,
  ObjectiveType,
  OSPhase,
  PlayerProfile,
  PuzzleSession,
  RuntimeNetwork,
  SettingsState,
  StoryMessageDefinition,
  TerminalLine,
  TerminalTone,
  WalletTransaction,
  WindowState,
} from '../types/game';
import { createInitialWindows } from './appRegistry';

const DEFAULT_SETTINGS: SettingsState = {
  theme: 'green',
  crtEnabled: true,
  flickerEnabled: false,
  reducedMotion: false,
  fontSize: 'md',
  masterVolume: 0.7,
  sfxVolume: 0.8,
  ambientVolume: 0.35,
};

const STARTER_OWNED_ITEMS = [
  'hw-cpu-1',
  'hw-ram-1',
  'hw-nic-1',
  'hw-proxy-1',
  'tool-scanner-v1',
  'tool-cracker-v1',
  'tool-bypass-v1',
  'tool-decrypt-v1',
];

function createDefaultPlayer(handle = 'PHANTOM'): PlayerProfile {
  return {
    handle,
    level: 1,
    xp: 0,
    credits: 250,
    heat: 0,
    spoofedIp: '10.44.8.19',
    cpuUsage: 14,
    ramUsage: 38,
    cyberdeckTier: 1,
    equippedHardware: {
      cpu: 'hw-cpu-1',
      ram: 'hw-ram-1',
      nic: 'hw-nic-1',
      proxy: 'hw-proxy-1',
    },
    ownedItemIds: [...STARTER_OWNED_ITEMS],
    completedMissionIds: [],
    unlockedAchievementIds: [],
    endingReached: null,
    createdAt: new Date().toISOString(),
  };
}

function hydratePlayer(raw?: Partial<PlayerProfile>): PlayerProfile {
  const base = createDefaultPlayer(raw?.handle ?? 'PHANTOM');
  return {
    ...base,
    ...raw,
    equippedHardware: { ...base.equippedHardware, ...raw?.equippedHardware },
    ownedItemIds: raw?.ownedItemIds?.length ? raw.ownedItemIds : [...STARTER_OWNED_ITEMS],
    completedMissionIds: raw?.completedMissionIds ?? [],
    unlockedAchievementIds: raw?.unlockedAchievementIds ?? [],
    endingReached: raw?.endingReached ?? null,
  };
}

function toMailMessage(entry: StoryMessageDefinition, offsetMs = 0): MailMessage {
  return {
    id: entry.id,
    chapter: entry.chapter,
    sender: entry.sender,
    senderTag: entry.senderTag,
    subject: entry.subject,
    body: entry.body,
    timestamp: new Date(Date.now() - offsetMs).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    }),
    read: false,
    encrypted: entry.senderTag === 'ENCRYPTED',
    isBroadcast: entry.isBroadcast,
    broadcastLines: entry.broadcastLines,
    tags: entry.tags,
  };
}

function buildInitialMailbox(): MailMessage[] {
  const entries = (storyData as StoryMessageDefinition[]).filter(
    (s) => s.triggerCondition === 'ON_FIRST_LOGIN'
  );
  return entries.map((entry, idx) => toMailMessage(entry, (entries.length - idx) * 60_000));
}

function createInitialTerminalLines(handle: string): TerminalLine[] {
  return [
    formatLine(`ZERO_OS SHELL v1.0 // OPERATOR: ${handle}`, 'accent'),
    formatLine("Type 'help' for commands. Accept a contract in [CONTRACTS], then run 'scan'.", 'dim'),
  ];
}

export interface BroadcastState {
  id: string;
  sender: string;
  lines: string[];
}

export interface GameStore {
  osPhase: OSPhase;
  hasExistingSave: boolean;
  player: PlayerProfile;
  settings: SettingsState;
  windows: Record<AppId, WindowState>;
  topZIndex: number;
  activeWindowId: AppId | null;

  // Mailbox & Story
  mailbox: MailMessage[];
  activeBroadcast: BroadcastState | null;
  tutorialSeenBroadcast: boolean;
  tutorialCompleted: boolean;
  helpOverlayOpen: boolean;
  activeEnding: 'SUNLIGHT' | 'ECLIPSE' | null;

  // Notifications
  notifications: NotificationItem[];
  activeToasts: NotificationItem[];
  notificationDrawerOpen: boolean;

  // Hacking Engine & Terminal
  terminalLines: TerminalLine[];
  terminalHistory: string[];
  terminalCwd: '~' | 'downloads' | 'remote';
  runtimeNetwork: RuntimeNetwork | null;
  activePuzzle: PuzzleSession | null;
  downloadedFileIds: string[];
  decryptedFileIds: string[];

  // Missions & Trace
  activeMission: MissionDefinition | null;
  activeObjectives: MissionObjective[];
  missionTimeRemaining: number | null;
  traceLevel: number;
  tracedReason: string | null;
  walletHistory: WalletTransaction[];

  // OS Lifecycle
  completeBoot: () => void;
  loginWithHandle: (handle: string, resumeSaved?: boolean) => void;
  logoutToLogin: () => void;

  // Window Manager
  openWindow: (id: AppId) => void;
  closeWindow: (id: AppId) => void;
  minimizeWindow: (id: AppId) => void;
  toggleMaximizeWindow: (id: AppId) => void;
  focusWindow: (id: AppId) => void;
  updateWindowBounds: (
    id: AppId,
    bounds: Partial<Pick<WindowState, 'x' | 'y' | 'width' | 'height'>>
  ) => void;

  // Mailbox, Broadcast, Overlays
  markMailRead: (id: string) => void;
  triggerBroadcast: (broadcast: BroadcastState) => void;
  dismissBroadcast: () => void;
  completeTutorial: () => void;
  setHelpOverlayOpen: (open: boolean) => void;
  dismissEndingModal: () => void;

  // Notifications
  pushNotification: (item: Omit<NotificationItem, 'id' | 'timestamp' | 'read'>) => void;
  dismissToast: (id: string) => void;
  markAllNotificationsRead: () => void;
  clearNotifications: () => void;
  toggleNotificationDrawer: (open?: boolean) => void;

  // Terminal & Network
  runCommand: (rawInput: string) => void;
  appendTerminalLines: (lines: Array<{ text: string; tone?: TerminalTone }>) => void;
  clearTerminal: () => void;
  selectNetworkNode: (nodeId: string) => void;

  // Puzzles
  openPuzzle: (puzzle: PuzzleSession) => void;
  closePuzzle: () => void;
  completePuzzle: () => void;
  failPuzzleAttempt: () => void;

  // Missions & Trace Loop
  acceptMission: (missionId: string) => { ok: boolean; error?: string };
  abandonMission: () => void;
  tickGameLoop: (dtSeconds: number) => void;
  dismissTracedAlert: () => void;

  // Shop & Progression
  purchaseItem: (itemId: string) => { ok: boolean; error?: string };
  unlockAchievement: (id: string) => void;

  // Settings & Persistence
  updateSettings: (partial: Partial<SettingsState>) => void;
  saveNow: () => boolean;
  exportSaveJson: () => string;
  importSaveJson: (raw: string) => boolean;
  resetAllProgress: () => void;
}

function finalizeActiveMission(
  get: () => GameStore,
  set: (partial: Partial<GameStore> | ((s: GameStore) => Partial<GameStore>)) => void
): void {
  const curr = get();
  const mission = curr.activeMission;
  if (!mission) return;
  const alreadyDone = curr.player.completedMissionIds.includes(mission.id);

  let nextXp =
    curr.player.xp +
    (alreadyDone ? Math.round(mission.rewards.xp * 0.25) : mission.rewards.xp);
  let nextLevel = curr.player.level;
  while (nextXp >= xpRequiredForLevel(nextLevel)) {
    nextXp -= xpRequiredForLevel(nextLevel);
    nextLevel += 1;
  }
  const creditAward = alreadyDone
    ? Math.round(mission.rewards.credits * 0.35)
    : mission.rewards.credits;

  const nextCompleted = alreadyDone
    ? curr.player.completedMissionIds
    : [...curr.player.completedMissionIds, mission.id];

  const tx: WalletTransaction = {
    id: `tx-${Date.now()}`,
    label: `Contract Payout: ${mission.title}`,
    amount: creditAward,
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  };

  const nextUnlockedAch = [...curr.player.unlockedAchievementIds];
  if (!nextUnlockedAch.includes('ach-first-breach')) nextUnlockedAch.push('ach-first-breach');
  if (mission.id === 'm04-proxy' && !nextUnlockedAch.includes('ach-ch2'))
    nextUnlockedAch.push('ach-ch2');
  if (mission.id === 'm08-coldstorage' && !nextUnlockedAch.includes('ach-ch3'))
    nextUnlockedAch.push('ach-ch3');
  if (mission.endingId && !nextUnlockedAch.includes('ach-legend'))
    nextUnlockedAch.push('ach-legend');

  let nextMailbox = curr.mailbox;
  let nextBroadcast = curr.activeBroadcast;
  if (mission.storyTriggerOnComplete) {
    const storyEntry = (storyData as StoryMessageDefinition[]).find(
      (s) => s.id === mission.storyTriggerOnComplete
    );
    if (storyEntry && !curr.mailbox.some((m) => m.id === storyEntry.id)) {
      nextMailbox = [toMailMessage(storyEntry), ...curr.mailbox];
      if (storyEntry.isBroadcast && storyEntry.broadcastLines) {
        nextBroadcast = {
          id: storyEntry.id,
          sender: storyEntry.sender,
          lines: storyEntry.broadcastLines,
        };
      }
    }
  }

  set({
    player: {
      ...curr.player,
      level: nextLevel,
      xp: nextXp,
      credits: curr.player.credits + creditAward,
      completedMissionIds: nextCompleted,
      unlockedAchievementIds: nextUnlockedAch,
      endingReached: mission.endingId ?? curr.player.endingReached,
    },
    walletHistory: [tx, ...curr.walletHistory].slice(0, 50),
    mailbox: nextMailbox,
    activeBroadcast: nextBroadcast,
    activeEnding: mission.endingId ?? null,
    activeMission: null,
    activeObjectives: [],
    missionTimeRemaining: null,
    traceLevel: 0,
  });

  curr.appendTerminalLines([
    {
      text: `[MISSION COMPLETE] "${mission.title}" — +₵${creditAward} credits, +${mission.rewards.xp} XP`,
      tone: 'accent',
    },
  ]);
  curr.pushNotification({
    title: 'CONTRACT COMPLETE',
    message: `${mission.title} cleared (+₵${creditAward}, +${mission.rewards.xp} XP).`,
    level: 'success',
    appTarget: 'missions',
  });
  soundManager.play('success');
  get().saveNow();
}

const existingSnapshot = loadGameSnapshot();

export const useGameStore = create<GameStore>((set, get) => ({
  osPhase: 'boot',
  hasExistingSave: existingSnapshot !== null,
  player: hydratePlayer(existingSnapshot?.player),
  settings: existingSnapshot?.settings ?? DEFAULT_SETTINGS,
  windows: createInitialWindows(),
  topZIndex: 30,
  activeWindowId: null,

  mailbox: existingSnapshot?.mailbox.length
    ? existingSnapshot.mailbox
    : buildInitialMailbox(),
  activeBroadcast: null,
  tutorialSeenBroadcast: existingSnapshot?.tutorialSeenBroadcast ?? false,
  tutorialCompleted: existingSnapshot?.tutorialCompleted ?? false,
  helpOverlayOpen: false,
  activeEnding: null,

  notifications: [],
  activeToasts: [],
  notificationDrawerOpen: false,

  terminalLines: createInitialTerminalLines(existingSnapshot?.player?.handle ?? 'PHANTOM'),
  terminalHistory: [],
  terminalCwd: 'downloads',
  runtimeNetwork: null,
  activePuzzle: null,
  downloadedFileIds: existingSnapshot?.downloadedFileIds ?? [],
  decryptedFileIds: existingSnapshot?.decryptedFileIds ?? [],

  activeMission: null,
  activeObjectives: [],
  missionTimeRemaining: null,
  traceLevel: 0,
  tracedReason: null,
  walletHistory: existingSnapshot?.walletHistory?.length
    ? existingSnapshot.walletHistory
    : [
        {
          id: 'tx-init',
          label: 'Initial Darknet Seed Balance',
          amount: 250,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ],

  completeBoot: () => set({ osPhase: 'login' }),

  loginWithHandle: (rawHandle, resumeSaved = false) => {
    const cleanHandle =
      rawHandle.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '') || 'PHANTOM';
    const { settings } = get();
    soundManager.setVolumes(settings.masterVolume, settings.sfxVolume, settings.ambientVolume);
    soundManager.startAmbient();

    const saved = resumeSaved ? loadGameSnapshot() : null;
    if (saved) {
      const hydrated = hydratePlayer({ ...saved.player, handle: cleanHandle });
      const firstBroadcast = saved.mailbox.find((m) => m.isBroadcast);
      set({
        osPhase: 'desktop',
        hasExistingSave: true,
        player: hydrated,
        settings: saved.settings ?? DEFAULT_SETTINGS,
        mailbox: saved.mailbox.length ? saved.mailbox : buildInitialMailbox(),
        downloadedFileIds: saved.downloadedFileIds,
        decryptedFileIds: saved.decryptedFileIds,
        walletHistory: saved.walletHistory.length
          ? saved.walletHistory
          : get().walletHistory,
        tutorialSeenBroadcast: saved.tutorialSeenBroadcast,
        tutorialCompleted: saved.tutorialCompleted,
        windows: createInitialWindows(),
        terminalLines: createInitialTerminalLines(cleanHandle),
        activeBroadcast:
          !saved.tutorialSeenBroadcast && firstBroadcast?.broadcastLines
            ? {
                id: firstBroadcast.id,
                sender: firstBroadcast.sender,
                lines: firstBroadcast.broadcastLines,
              }
            : null,
      });
      get().pushNotification({
        title: 'SESSION RESTORED',
        message: `Welcome back, ${cleanHandle}. Encrypted tunnel active.`,
        level: 'info',
      });
      return;
    }

    const freshPlayer = createDefaultPlayer(cleanHandle);
    const freshMail = buildInitialMailbox();
    const introBroadcast = freshMail.find((m) => m.isBroadcast);

    set({
      osPhase: 'desktop',
      hasExistingSave: true,
      player: freshPlayer,
      mailbox: freshMail,
      downloadedFileIds: [],
      decryptedFileIds: [],
      walletHistory: [
        {
          id: 'tx-init',
          label: 'Initial Darknet Seed Balance',
          amount: 250,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ],
      tutorialSeenBroadcast: false,
      tutorialCompleted: false,
      windows: createInitialWindows(),
      terminalLines: createInitialTerminalLines(cleanHandle),
      activeMission: null,
      activeObjectives: [],
      runtimeNetwork: null,
      traceLevel: 0,
      notifications: [],
      activeToasts: [],
      activeBroadcast: introBroadcast?.broadcastLines
        ? {
            id: introBroadcast.id,
            sender: introBroadcast.sender,
            lines: introBroadcast.broadcastLines,
          }
        : null,
    });

    get().saveNow();
    get().pushNotification({
      title: 'INCOMING TRANSMISSION',
      message: 'New encrypted message from [GHOST] in Mailbox.',
      level: 'warning',
      appTarget: 'mailbox',
    });
  },

  logoutToLogin: () => {
    get().saveNow();
    set({ osPhase: 'login', activeBroadcast: null });
  },

  openWindow: (id) => {
    const { windows, topZIndex } = get();
    const nextZ = topZIndex + 1;
    set({
      topZIndex: nextZ,
      activeWindowId: id,
      windows: {
        ...windows,
        [id]: { ...windows[id], isOpen: true, isMinimized: false, zIndex: nextZ },
      },
    });
  },

  closeWindow: (id) => {
    const { windows, activeWindowId } = get();
    set({
      activeWindowId: activeWindowId === id ? null : activeWindowId,
      windows: {
        ...windows,
        [id]: {
          ...windows[id],
          isOpen: false,
          isMinimized: false,
          isMaximized: false,
        },
      },
    });
  },

  minimizeWindow: (id) => {
    const { windows, activeWindowId } = get();
    set({
      activeWindowId: activeWindowId === id ? null : activeWindowId,
      windows: {
        ...windows,
        [id]: { ...windows[id], isMinimized: true },
      },
    });
  },

  toggleMaximizeWindow: (id) => {
    const { windows, topZIndex } = get();
    const nextZ = topZIndex + 1;
    const current = windows[id];
    set({
      topZIndex: nextZ,
      activeWindowId: id,
      windows: {
        ...windows,
        [id]: {
          ...current,
          isMaximized: !current.isMaximized,
          isMinimized: false,
          zIndex: nextZ,
        },
      },
    });
  },

  focusWindow: (id) => {
    const { windows, topZIndex, activeWindowId } = get();
    if (activeWindowId === id && !windows[id].isMinimized) return;
    const nextZ = topZIndex + 1;
    set({
      topZIndex: nextZ,
      activeWindowId: id,
      windows: {
        ...windows,
        [id]: { ...windows[id], isMinimized: false, zIndex: nextZ },
      },
    });
  },

  updateWindowBounds: (id, bounds) => {
    const { windows } = get();
    set({
      windows: {
        ...windows,
        [id]: { ...windows[id], ...bounds },
      },
    });
  },

  markMailRead: (id) => {
    set((state) => ({
      mailbox: state.mailbox.map((m) => (m.id === id ? { ...m, read: true } : m)),
    }));
    get().saveNow();
  },

  triggerBroadcast: (broadcast) => set({ activeBroadcast: broadcast }),

  dismissBroadcast: () => {
    set({ activeBroadcast: null, tutorialSeenBroadcast: true });
    get().saveNow();
    get().openWindow('mailbox');
  },

  completeTutorial: () => {
    set({ tutorialCompleted: true });
    get().saveNow();
  },

  setHelpOverlayOpen: (open) => set({ helpOverlayOpen: open }),

  dismissEndingModal: () => set({ activeEnding: null }),

  pushNotification: (item) => {
    soundManager.play(item.level === 'danger' ? 'alarm' : 'notify');
    const notif: NotificationItem = {
      ...item,
      id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      timestamp: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }),
      read: false,
    };

    set((state) => ({
      notifications: [notif, ...state.notifications].slice(0, 40),
      activeToasts: [...state.activeToasts, notif].slice(-4),
    }));

    window.setTimeout(() => {
      set((state) => ({
        activeToasts: state.activeToasts.filter((t) => t.id !== notif.id),
      }));
    }, 5500);
  },

  dismissToast: (id) =>
    set((state) => ({
      activeToasts: state.activeToasts.filter((t) => t.id !== id),
    })),

  markAllNotificationsRead: () =>
    set((state) => ({
      notifications: state.notifications.map((n) => ({ ...n, read: true })),
    })),

  clearNotifications: () => set({ notifications: [], activeToasts: [] }),

  toggleNotificationDrawer: (open) =>
    set((state) => ({
      notificationDrawerOpen: open ?? !state.notificationDrawerOpen,
    })),

  appendTerminalLines: (lines) => {
    set((state) => ({
      terminalLines: [
        ...state.terminalLines,
        ...lines.map((l) => formatLine(l.text, l.tone ?? 'default')),
      ].slice(-250),
    }));
  },

  clearTerminal: () => set({ terminalLines: [] }),

  selectNetworkNode: (nodeId) => {
    const net = get().runtimeNetwork;
    if (!net || !net.nodes[nodeId]) return;
    set({
      runtimeNetwork: {
        ...net,
        selectedNodeId: nodeId,
      },
    });
  },

  runCommand: (rawInput) => {
    const state = get();
    const trimmed = rawInput.trim();
    if (!trimmed) return;

    const promptPrefix = state.runtimeNetwork?.connectedNodeId
      ? `${state.player.handle.toLowerCase()}@${state.runtimeNetwork.nodes[state.runtimeNetwork.connectedNodeId]?.name ?? 'remote'}:~$ `
      : `${state.player.handle.toLowerCase()}@zero_os:${state.terminalCwd}$ `;

    set((s) => ({
      terminalLines: [...s.terminalLines, formatLine(`${promptPrefix}${trimmed}`, 'dim')].slice(
        -250
      ),
      terminalHistory: [trimmed, ...s.terminalHistory.filter((h) => h !== trimmed)].slice(0, 40),
    }));

    const recordObjective = (type: ObjectiveType, ref: { nodeId?: string; fileId?: string }) => {
      const curr = get();
      if (!curr.activeMission) return;
      const { updated, newlyCompletedIds } = updateObjectivesForEvent(
        curr.activeObjectives,
        type,
        ref
      );
      if (newlyCompletedIds.length === 0) return;

      set({ activeObjectives: updated });
      curr.appendTerminalLines([
        {
          text: `[OBJECTIVE COMPLETE] ${updated
            .filter((o) => newlyCompletedIds.includes(o.id))
            .map((o) => o.description)
            .join('; ')}`,
          tone: 'success',
        },
      ]);

      if (areAllRequiredObjectivesDone(updated)) {
        finalizeActiveMission(get, set);
      }
    };

    executeTerminalCommand(
      trimmed,
      {
        player: get().player,
        traceLevel: get().traceLevel,
        cwd: get().terminalCwd,
        activeMission: get().activeMission,
        network: get().runtimeNetwork,
        downloadedFileIds: get().downloadedFileIds,
        decryptedFileIds: get().decryptedFileIds,
      },
      {
        appendLines: get().appendTerminalLines,
        clearTerminal: get().clearTerminal,
        setTerminalCwd: (cwd) => set({ terminalCwd: cwd }),
        setNetworkState: (network) => set({ runtimeNetwork: network }),
        setTraceSpike: (baseSpike) => {
          const mult = getProxyTraceMultiplier(get().player.ownedItemIds);
          const next = applyNoisyActionSpike(get().traceLevel, baseSpike, mult);
          set({ traceLevel: next });
        },
        applyTraceDrop: (amount) => {
          set((s) => ({ traceLevel: applyStealthReduction(s.traceLevel, amount) }));
        },
        addDownloadedFile: (fileId) => {
          set((s) => ({
            downloadedFileIds: s.downloadedFileIds.includes(fileId)
              ? s.downloadedFileIds
              : [...s.downloadedFileIds, fileId],
          }));
          get().saveNow();
        },
        markFileDecrypted: (fileId) => {
          set((s) => ({
            decryptedFileIds: s.decryptedFileIds.includes(fileId)
              ? s.decryptedFileIds
              : [...s.decryptedFileIds, fileId],
          }));
          get().saveNow();
        },
        openPuzzle: (puzzle) => set({ activePuzzle: puzzle }),
        recordObjectiveEvent: recordObjective,
        unlockAchievement: get().unlockAchievement,
        playSound: (kind) => soundManager.play(kind),
      }
    );
  },

  openPuzzle: (puzzle) => set({ activePuzzle: puzzle }),
  closePuzzle: () => set({ activePuzzle: null }),

  completePuzzle: () => {
    const state = get();
    const puzzle = state.activePuzzle;
    if (!puzzle) return;

    if (puzzle.kind === 'decrypt') {
      const nextDecrypted = state.decryptedFileIds.includes(puzzle.fileId)
        ? state.decryptedFileIds
        : [...state.decryptedFileIds, puzzle.fileId];
      set({ decryptedFileIds: nextDecrypted, activePuzzle: null });
      state.unlockAchievement('ach-cipher-breaker');
      state.appendTerminalLines([
        { text: `[+] Decrypted ${puzzle.filename}. Plaintext unlocked:`, tone: 'success' },
        { text: `    ${puzzle.plainContent}`, tone: 'info' },
      ]);
      if (state.activeMission) {
        const { updated, newlyCompletedIds } = updateObjectivesForEvent(
          state.activeObjectives,
          'DECRYPT_FILE',
          { fileId: puzzle.fileId }
        );
        if (newlyCompletedIds.length > 0) {
          set({ activeObjectives: updated });
          state.appendTerminalLines([
            {
              text: `[OBJECTIVE COMPLETE] ${updated
                .filter((o) => newlyCompletedIds.includes(o.id))
                .map((o) => o.description)
                .join('; ')}`,
              tone: 'success',
            },
          ]);
          if (areAllRequiredObjectivesDone(updated)) {
            finalizeActiveMission(get, set);
            return;
          }
        }
      }
      soundManager.play('success');
      get().saveNow();
      return;
    }

    const net = state.runtimeNetwork;
    if (!net || !net.nodes[puzzle.nodeId]) {
      set({ activePuzzle: null });
      return;
    }

    const target = net.nodes[puzzle.nodeId]!;
    const updatedNode = {
      ...target,
      firewallBypassed: puzzle.kind === 'bypass' ? true : target.firewallBypassed,
      passwordCracked: puzzle.kind === 'crack' ? true : target.passwordCracked,
    };
    const accessible = isNodeAccessible(updatedNode);
    const finalizedNode = {
      ...updatedNode,
      status: accessible ? ('compromised' as const) : updatedNode.status,
    };

    set({
      runtimeNetwork: {
        ...net,
        selectedNodeId: target.id,
        nodes: { ...net.nodes, [target.id]: finalizedNode },
      },
      activePuzzle: null,
    });

    state.appendTerminalLines([
      {
        text: `[+] ${puzzle.kind === 'bypass' ? 'Firewall bypassed' : 'Passkey cracked'} on ${target.name}.${
          accessible ? ` Ready: run 'connect ${target.name}'.` : ''
        }`,
        tone: 'success',
      },
    ]);
    soundManager.play('success');
  },

  failPuzzleAttempt: () => {
    const mult = getProxyTraceMultiplier(get().player.ownedItemIds);
    const nextTrace = applyNoisyActionSpike(get().traceLevel, 10, mult);
    set({ traceLevel: nextTrace });
    soundManager.play('error');
    get().appendTerminalLines([
      {
        text: `[!] Security countermeasure triggered! Trace jumped to ${nextTrace.toFixed(0)}%.`,
        tone: 'error',
      },
    ]);
  },

  acceptMission: (missionId) => {
    const mission = getMissionById(missionId);
    if (!mission) return { ok: false, error: 'Contract not found.' };
    const gate = isMissionUnlocked(mission, get().player);
    if (!gate.unlocked) return { ok: false, error: gate.reason };

    const network = buildRuntimeNetwork(mission.networkId);
    if (!network) return { ok: false, error: 'Target network topology missing.' };

    set({
      activeMission: mission,
      activeObjectives: mission.objectives.map((o) => ({ ...o, completed: false })),
      missionTimeRemaining: mission.timeLimitSeconds,
      runtimeNetwork: network,
      traceLevel: 0,
      tracedReason: null,
      terminalCwd: 'downloads',
    });

    get().appendTerminalLines([
      { text: `=== CONTRACT ACCEPTED: ${mission.title} ===`, tone: 'accent' },
      { text: `Target: ${network.definition.name} | Run 'scan' or open [NETMAP].`, tone: 'info' },
    ]);
    get().pushNotification({
      title: 'CONTRACT ACTIVE',
      message: `${mission.title} — Open Terminal or NetMap to begin.`,
      level: 'info',
      appTarget: 'terminal',
    });
    return { ok: true };
  },

  abandonMission: () => {
    set({
      activeMission: null,
      activeObjectives: [],
      missionTimeRemaining: null,
      runtimeNetwork: null,
      traceLevel: 0,
      terminalCwd: 'downloads',
    });
    get().appendTerminalLines([{ text: '[*] Contract aborted. Tunnel closed.', tone: 'warn' }]);
  },

  tickGameLoop: (dtSeconds) => {
    const state = get();
    if (state.osPhase !== 'desktop' || !state.activeMission) return;

    // 1. Mission countdown timer
    if (state.missionTimeRemaining !== null) {
      const nextRemaining = Math.max(0, state.missionTimeRemaining - dtSeconds);
      if (nextRemaining <= 0) {
        const penalty = computeTracedPenalty(state.player.credits);
        set({
          player: {
            ...state.player,
            credits: penalty.newCredits,
            heat: state.player.heat + penalty.heatAdded,
          },
          activeMission: null,
          activeObjectives: [],
          missionTimeRemaining: null,
          runtimeNetwork: null,
          traceLevel: 0,
          activePuzzle: null,
          tracedReason: `CONTRACT WINDOW EXPIRED (-₵${penalty.creditPenalty}, +1 HEAT)`,
        });
        soundManager.play('alarm');
        return;
      }
      set({ missionTimeRemaining: nextRemaining });
    }

    // 2. Active trace tick while connected to a remote node
    const net = state.runtimeNetwork;
    if (!net || !net.connectedNodeId) return;
    const node = net.nodes[net.connectedNodeId];
    if (!node) return;

    const proxyMult = getProxyTraceMultiplier(state.player.ownedItemIds);
    const delta = computeTraceTickDelta(
      net.definition.baseTraceRate,
      node.traceMultiplier,
      proxyMult,
      dtSeconds
    );
    const nextTrace = Math.min(100, state.traceLevel + delta);

    // Update simulated CPU/RAM telemetry while breaching
    const nextCpu = Math.min(96, Math.round(28 + nextTrace * 0.55));
    set((s) => ({
      traceLevel: nextTrace,
      player: { ...s.player, cpuUsage: nextCpu, ramUsage: Math.min(92, 42 + Math.round(nextTrace * 0.35)) },
    }));

    if (nextTrace >= 100) {
      const penalty = computeTracedPenalty(get().player.credits);
      const tx: WalletTransaction = {
        id: `tx-fine-${Date.now()}`,
        label: `Trace Burn Penalty (${state.activeMission.title})`,
        amount: -penalty.creditPenalty,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      set((s) => ({
        player: {
          ...s.player,
          credits: penalty.newCredits,
          heat: s.player.heat + penalty.heatAdded,
          cpuUsage: 14,
          ramUsage: 38,
        },
        walletHistory: [tx, ...s.walletHistory].slice(0, 50),
        activeMission: null,
        activeObjectives: [],
        missionTimeRemaining: null,
        runtimeNetwork: null,
        traceLevel: 0,
        activePuzzle: null,
        tracedReason: `100% TRACE LOCKED BY ${net.definition.organization.toUpperCase()} (-₵${penalty.creditPenalty}, +1 HEAT)`,
      }));
      soundManager.play('alarm');
      get().saveNow();
    }
  },

  dismissTracedAlert: () => set({ tracedReason: null }),

  purchaseItem: (itemId) => {
    const item = getShopItemById(itemId);
    const { player } = get();
    if (!item) return { ok: false, error: 'Item not found.' };
    if (player.ownedItemIds.includes(item.id)) {
      return { ok: false, error: 'Already installed.' };
    }
    if (player.level < item.requiredLevel) {
      return { ok: false, error: `Requires Level ${item.requiredLevel}.` };
    }
    if (player.credits < item.cost) {
      return { ok: false, error: `Insufficient credits (need ₵${item.cost}).` };
    }

    const nextEquipped = { ...player.equippedHardware };
    if (item.category === 'hardware' && item.slot) {
      nextEquipped[item.slot] = item.id;
    }

    const nextOwned = [...player.ownedItemIds, item.id];
    const purchasedCount = nextOwned.filter((id) => !STARTER_OWNED_ITEMS.includes(id)).length;
    const nextTier = Math.max(player.cyberdeckTier, item.tier);

    const tx: WalletTransaction = {
      id: `tx-buy-${Date.now()}`,
      label: `Deck Shop: ${item.name}`,
      amount: -item.cost,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    set((s) => ({
      player: {
        ...s.player,
        credits: s.player.credits - item.cost,
        cyberdeckTier: nextTier,
        equippedHardware: nextEquipped,
        ownedItemIds: nextOwned,
      },
      walletHistory: [tx, ...s.walletHistory].slice(0, 50),
    }));

    if (purchasedCount >= 4) {
      get().unlockAchievement('ach-hardware');
    }

    soundManager.play('success');
    get().pushNotification({
      title: 'MODULE INSTALLED',
      message: `${item.name} is now active on your cyberdeck.`,
      level: 'success',
    });
    get().saveNow();
    return { ok: true };
  },

  unlockAchievement: (id) => {
    const { player } = get();
    if (player.unlockedAchievementIds.includes(id)) return;
    set({
      player: {
        ...player,
        unlockedAchievementIds: [...player.unlockedAchievementIds, id],
      },
    });
    get().saveNow();
  },

  updateSettings: (partial) => {
    set((state) => {
      const next = { ...state.settings, ...partial };
      soundManager.setVolumes(next.masterVolume, next.sfxVolume, next.ambientVolume);
      return { settings: next };
    });
    get().saveNow();
  },

  saveNow: () => {
    const state = get();
    const ok = saveGameSnapshot({
      version: 1,
      savedAt: new Date().toISOString(),
      player: state.player,
      settings: state.settings,
      mailbox: state.mailbox,
      downloadedFileIds: state.downloadedFileIds,
      decryptedFileIds: state.decryptedFileIds,
      walletHistory: state.walletHistory,
      tutorialSeenBroadcast: state.tutorialSeenBroadcast,
      tutorialCompleted: state.tutorialCompleted,
    });
    if (ok) {
      set({ hasExistingSave: true });
    }
    return ok;
  },

  exportSaveJson: () => {
    const state = get();
    return JSON.stringify(
      {
        version: 1,
        savedAt: new Date().toISOString(),
        player: state.player,
        settings: state.settings,
        mailbox: state.mailbox,
        downloadedFileIds: state.downloadedFileIds,
        decryptedFileIds: state.decryptedFileIds,
        walletHistory: state.walletHistory,
        tutorialSeenBroadcast: state.tutorialSeenBroadcast,
        tutorialCompleted: state.tutorialCompleted,
      },
      null,
      2
    );
  },

  importSaveJson: (raw) => {
    try {
      const parsed = JSON.parse(raw) as { version?: number; player?: PlayerProfile };
      if (parsed.version !== 1 || !parsed.player?.handle) return false;
      localStorage.setItem('zero_trace_save_v1', raw);
      get().loginWithHandle(parsed.player.handle, true);
      return true;
    } catch {
      return false;
    }
  },

  resetAllProgress: () => {
    clearGameSnapshot();
    set({
      osPhase: 'login',
      hasExistingSave: false,
      player: createDefaultPlayer(),
      settings: DEFAULT_SETTINGS,
      windows: createInitialWindows(),
      mailbox: buildInitialMailbox(),
      downloadedFileIds: [],
      decryptedFileIds: [],
      walletHistory: [],
      activeBroadcast: null,
      tutorialSeenBroadcast: false,
      tutorialCompleted: false,
      activeMission: null,
      activeObjectives: [],
      missionTimeRemaining: null,
      runtimeNetwork: null,
      traceLevel: 0,
      tracedReason: null,
      activeEnding: null,
      notifications: [],
      activeToasts: [],
      notificationDrawerOpen: false,
    });
  },
}));
