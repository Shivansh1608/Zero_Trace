import itemsData from '../data/items.json';
import type { ShopItemDefinition } from '../types/game';

export type TraceAlertLevel = 'SAFE' | 'ELEVATED' | 'CRITICAL' | 'TRACED';

export function clampTrace(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value * 100) / 100));
}

export function getProxyTraceMultiplier(ownedItemIds: string[]): number {
  const items = itemsData as ShopItemDefinition[];
  let bestHardwareMult = 1;
  let softwareMult = 1;

  for (const item of items) {
    if (!ownedItemIds.includes(item.id)) continue;
    const mult = item.modifiers.traceRateMultiplier;
    if (typeof mult !== 'number') continue;
    if (item.category === 'hardware' && item.slot === 'proxy') {
      bestHardwareMult = Math.min(bestHardwareMult, mult);
    } else if (item.category === 'software') {
      softwareMult *= mult;
    }
  }

  return Math.max(0.2, Math.round(bestHardwareMult * softwareMult * 1000) / 1000);
}

export function getCleanerReductionBonus(ownedItemIds: string[]): number {
  const items = itemsData as ShopItemDefinition[];
  let reduction = 0;
  for (const item of items) {
    if (!ownedItemIds.includes(item.id)) continue;
    if (typeof item.modifiers.traceFlatReduction === 'number') {
      reduction += item.modifiers.traceFlatReduction;
    }
  }
  return reduction;
}

export function computeTraceTickDelta(
  baseRate: number,
  nodeTraceMultiplier: number,
  proxyMultiplier: number,
  dtSeconds: number
): number {
  if (dtSeconds <= 0 || baseRate <= 0) return 0;
  return baseRate * Math.max(0.1, nodeTraceMultiplier) * proxyMultiplier * dtSeconds;
}

export function applyNoisyActionSpike(
  currentTrace: number,
  baseSpike: number,
  proxyMultiplier: number
): number {
  const spike = Math.max(1, baseSpike * proxyMultiplier);
  return clampTrace(currentTrace + spike);
}

export function applyStealthReduction(currentTrace: number, reduction: number): number {
  return clampTrace(currentTrace - Math.max(0, reduction));
}

export function getTraceAlertState(traceLevel: number): TraceAlertLevel {
  if (traceLevel >= 100) return 'TRACED';
  if (traceLevel >= 75) return 'CRITICAL';
  if (traceLevel >= 40) return 'ELEVATED';
  return 'SAFE';
}

export function computeTracedPenalty(currentCredits: number): {
  creditPenalty: number;
  newCredits: number;
  heatAdded: number;
} {
  const creditPenalty = Math.min(currentCredits, Math.max(50, Math.round(currentCredits * 0.2)));
  return {
    creditPenalty,
    newCredits: Math.max(0, currentCredits - creditPenalty),
    heatAdded: 1,
  };
}
