import itemsData from '../data/items.json';
import type { ShopItemDefinition } from '../types/game';

export interface EffectiveDeckStats {
  scanTier: number;
  crackTier: number;
  bypassTier: number;
  decryptTier: number;
  hasLogCleaner: boolean;
  hasGhostProxy: boolean;
  crackTimeBonusSec: number;
  crackHintCount: number;
  scanSpeedMultiplier: number;
  traceFlatReduction: number;
}

export function getAllShopItems(): ShopItemDefinition[] {
  return itemsData as ShopItemDefinition[];
}

export function getShopItemById(id: string): ShopItemDefinition | undefined {
  return (itemsData as ShopItemDefinition[]).find((i) => i.id === id);
}

export function computeEffectiveDeckStats(ownedItemIds: string[]): EffectiveDeckStats {
  const items = getAllShopItems().filter((i) => ownedItemIds.includes(i.id));

  let scanTier = 0;
  let crackTier = 0;
  let bypassTier = 0;
  let decryptTier = 0;
  let crackTimeBonusSec = 0;
  let crackHintCount = 0;
  let scanSpeedMultiplier = 1;
  let traceFlatReduction = 0;

  for (const item of items) {
    const mod = item.modifiers;
    if (item.commandUnlock === 'scan') {
      scanTier = Math.max(scanTier, mod.maxSecurityAccess ?? 3);
    }
    if (item.commandUnlock === 'crack') {
      crackTier = Math.max(crackTier, mod.maxSecurityAccess ?? 3);
    }
    if (item.commandUnlock === 'bypass') {
      bypassTier = Math.max(bypassTier, mod.maxSecurityAccess ?? 3);
    }
    if (item.commandUnlock === 'decrypt') {
      decryptTier = Math.max(decryptTier, mod.maxSecurityAccess ?? 10);
    }
    if (typeof mod.crackTimeBonusSec === 'number') {
      crackTimeBonusSec += mod.crackTimeBonusSec;
    }
    if (typeof mod.crackHintCount === 'number') {
      crackHintCount += mod.crackHintCount;
    }
    if (typeof mod.scanSpeedMultiplier === 'number') {
      scanSpeedMultiplier = Math.max(scanSpeedMultiplier, mod.scanSpeedMultiplier);
    }
    if (typeof mod.traceFlatReduction === 'number') {
      traceFlatReduction += mod.traceFlatReduction;
    }
  }

  return {
    scanTier,
    crackTier,
    bypassTier,
    decryptTier,
    hasLogCleaner: ownedItemIds.includes('tool-log-cleaner'),
    hasGhostProxy: ownedItemIds.includes('tool-ghost-proxy'),
    crackTimeBonusSec,
    crackHintCount,
    scanSpeedMultiplier,
    traceFlatReduction,
  };
}

export function xpRequiredForLevel(level: number): number {
  return Math.max(1, level) * 250;
}
