export type OSPhase = 'boot' | 'login' | 'desktop';

export type ThemeAccent = 'green' | 'magenta' | 'cyan';

export type FontSizeSetting = 'sm' | 'md' | 'lg';

export type AppId =
  | 'terminal'
  | 'netmap'
  | 'missions'
  | 'mailbox'
  | 'files'
  | 'shop'
  | 'wallet'
  | 'settings';

export interface WindowState {
  id: AppId;
  title: string;
  x: number;
  y: number;
  width: number;
  height: number;
  minWidth: number;
  minHeight: number;
  isOpen: boolean;
  isMinimized: boolean;
  isMaximized: boolean;
  zIndex: number;
}

export interface EquippedHardware {
  cpu: string;
  ram: string;
  nic: string;
  proxy: string;
}

export interface PlayerProfile {
  handle: string;
  level: number;
  xp: number;
  credits: number;
  heat: number;
  spoofedIp: string;
  cpuUsage: number;
  ramUsage: number;
  cyberdeckTier: number;
  equippedHardware: EquippedHardware;
  ownedItemIds: string[];
  completedMissionIds: string[];
  unlockedAchievementIds: string[];
  endingReached: string | null;
  createdAt: string;
}

export interface WalletTransaction {
  id: string;
  label: string;
  amount: number; // positive = income, negative = spend/penalty
  timestamp: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  level: 'info' | 'success' | 'warning' | 'danger';
  timestamp: string;
  read: boolean;
  appTarget?: AppId;
}

export interface SettingsState {
  theme: ThemeAccent;
  crtEnabled: boolean;
  flickerEnabled: boolean;
  reducedMotion: boolean;
  fontSize: FontSizeSetting;
  masterVolume: number;
  sfxVolume: number;
  ambientVolume: number;
}

export interface MailMessage {
  id: string;
  chapter: 1 | 2 | 3;
  sender: string;
  senderTag: string;
  subject: string;
  body: string;
  timestamp: string;
  read: boolean;
  encrypted?: boolean;
  isBroadcast?: boolean;
  broadcastLines?: string[];
  tags: string[];
}

/* ---------- Campaign & Hacking Engine Schemas ---------- */

export type MissionDifficulty = 'TRIVIAL' | 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export type ObjectiveType =
  | 'CONNECT_NODE'
  | 'SCAN_SUBNET'
  | 'COMPROMISE_NODE'
  | 'DOWNLOAD_FILE'
  | 'DECRYPT_FILE'
  | 'CLEAN_LOGS'
  | 'UPLOAD_PAYLOAD';

export interface MissionObjective {
  id: string;
  description: string;
  type: ObjectiveType;
  targetNodeId?: string;
  targetFileId?: string;
  required: boolean;
  completed: boolean;
}

export interface MissionDefinition {
  id: string;
  chapter: 1 | 2 | 3;
  title: string;
  client: string;
  difficulty: MissionDifficulty;
  riskRating: number;
  briefing: string;
  networkId: string;
  timeLimitSeconds: number | null;
  requiredLevel: number;
  requiredToolIds: string[];
  prerequisites: string[];
  objectives: MissionObjective[];
  rewards: {
    credits: number;
    xp: number;
    unlockItemIds?: string[];
    storyFileIds?: string[];
  };
  storyTriggerOnComplete?: string;
  endingId?: 'SUNLIGHT' | 'ECLIPSE';
}

export type NodeType =
  | 'router'
  | 'server'
  | 'database'
  | 'camera'
  | 'workstation'
  | 'firewall';

export type NodeStatus = 'unknown' | 'scanned' | 'compromised' | 'locked';

export interface NetworkNodeDefinition {
  id: string;
  name: string;
  ip: string;
  subnet: string;
  type: NodeType;
  securityLevel: number;
  openPorts: number[];
  hasFirewall: boolean;
  hasPassword: boolean;
  traceMultiplier: number;
  fileIds: string[];
  logsPresent: boolean;
  linksTo: string[];
  position: { x: number; y: number };
  entryPoint?: boolean;
}

export interface NetworkSubnet {
  id: string;
  label: string;
  bounds: { x: number; y: number; width: number; height: number };
}

export interface NetworkDefinition {
  id: string;
  name: string;
  organization: string;
  baseTraceRate: number;
  subnets: NetworkSubnet[];
  nodes: NetworkNodeDefinition[];
}

export interface RuntimeNode extends NetworkNodeDefinition {
  status: NodeStatus;
  firewallBypassed: boolean;
  passwordCracked: boolean;
  probed: boolean;
  logsCleaned: boolean;
  downloadedFileIds: string[];
}

export interface RuntimeNetwork {
  definition: NetworkDefinition;
  nodes: Record<string, RuntimeNode>;
  connectedNodeId: string | null;
  selectedNodeId: string | null;
  scannedAtLeastOnce: boolean;
}

export type ItemCategory = 'hardware' | 'software';
export type HardwareSlot = 'cpu' | 'ram' | 'nic' | 'proxy';

export interface ItemModifiers {
  crackTimeBonusSec?: number;
  crackHintCount?: number;
  scanSpeedMultiplier?: number;
  traceRateMultiplier?: number;
  traceFlatReduction?: number;
  maxSecurityAccess?: number;
}

export interface ShopItemDefinition {
  id: string;
  name: string;
  category: ItemCategory;
  slot?: HardwareSlot;
  tier: number;
  cost: number;
  requiredLevel: number;
  description: string;
  commandUnlock?: string;
  modifiers: ItemModifiers;
}

export interface VirtualFileDefinition {
  id: string;
  filename: string;
  sizeKb: number;
  encrypted: boolean;
  cipherType?: 'caesar' | 'substitution';
  cipherShift?: number;
  encryptedContent?: string;
  content: string;
  isStoryLore: boolean;
}

export interface StoryMessageDefinition {
  id: string;
  chapter: 1 | 2 | 3;
  sender: string;
  senderTag: string;
  subject: string;
  body: string;
  isBroadcast?: boolean;
  broadcastLines?: string[];
  tags: string[];
  triggerCondition: 'ON_FIRST_LOGIN' | 'ON_MISSION_COMPLETE' | 'ON_LEVEL_UP';
  triggerRefId?: string;
  unlockMissionIds?: string[];
}

export type TerminalTone = 'default' | 'accent' | 'info' | 'success' | 'warn' | 'error' | 'dim';

export interface TerminalLine {
  id: string;
  text: string;
  tone: TerminalTone;
}

export type PuzzleSession =
  | {
      kind: 'crack';
      nodeId: string;
      nodeName: string;
      securityLevel: number;
    }
  | {
      kind: 'bypass';
      nodeId: string;
      nodeName: string;
      securityLevel: number;
    }
  | {
      kind: 'decrypt';
      fileId: string;
      filename: string;
      cipherType: 'caesar' | 'substitution';
      cipherShift: number;
      encryptedContent: string;
      plainContent: string;
    };

export interface AchievementDefinition {
  id: string;
  title: string;
  description: string;
}
