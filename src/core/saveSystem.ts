import type {
  MailMessage,
  PlayerProfile,
  SettingsState,
  WalletTransaction,
} from '../types/game';

const STORAGE_KEY = 'zero_trace_save_v1';

export interface SaveSnapshot {
  version: number;
  savedAt: string;
  player: PlayerProfile;
  settings: SettingsState;
  mailbox: MailMessage[];
  downloadedFileIds: string[];
  decryptedFileIds: string[];
  walletHistory: WalletTransaction[];
  tutorialSeenBroadcast: boolean;
  tutorialCompleted: boolean;
}

export function saveGameSnapshot(snapshot: SaveSnapshot): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
    return true;
  } catch {
    return false;
  }
}

export function loadGameSnapshot(): SaveSnapshot | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SaveSnapshot>;
    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      parsed.version !== 1 ||
      !parsed.player ||
      typeof parsed.player.handle !== 'string'
    ) {
      return null;
    }
    return {
      version: 1,
      savedAt: parsed.savedAt ?? new Date().toISOString(),
      player: parsed.player,
      settings: parsed.settings!,
      mailbox: Array.isArray(parsed.mailbox) ? parsed.mailbox : [],
      downloadedFileIds: Array.isArray(parsed.downloadedFileIds)
        ? parsed.downloadedFileIds
        : [],
      decryptedFileIds: Array.isArray(parsed.decryptedFileIds)
        ? parsed.decryptedFileIds
        : [],
      walletHistory: Array.isArray(parsed.walletHistory) ? parsed.walletHistory : [],
      tutorialSeenBroadcast: Boolean(parsed.tutorialSeenBroadcast),
      tutorialCompleted: Boolean(parsed.tutorialCompleted),
    };
  } catch {
    return null;
  }
}

export function clearGameSnapshot(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage unavailability
  }
}
