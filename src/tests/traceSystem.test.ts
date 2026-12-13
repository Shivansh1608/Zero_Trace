import { describe, expect, it } from 'vitest';
import {
  applyNoisyActionSpike,
  applyStealthReduction,
  computeTraceTickDelta,
  computeTracedPenalty,
  getCleanerReductionBonus,
  getProxyTraceMultiplier,
  getTraceAlertState,
} from '../engine/traceSystem';

describe('traceSystem', () => {
  it('computes passive trace tick delta scaled by proxy upgrades', () => {
    const baseMult = getProxyTraceMultiplier(['hw-proxy-1']);
    const upgradedMult = getProxyTraceMultiplier(['hw-proxy-2', 'tool-ghost-proxy']);

    expect(baseMult).toBe(1);
    expect(upgradedMult).toBeLessThan(0.6);

    const baseDelta = computeTraceTickDelta(2, 1.5, baseMult, 1);
    const reducedDelta = computeTraceTickDelta(2, 1.5, upgradedMult, 1);
    expect(baseDelta).toBeCloseTo(3);
    expect(reducedDelta).toBeLessThan(baseDelta);
  });

  it('applies noisy spikes and stealth reductions within 0..100 bounds', () => {
    const spiked = applyNoisyActionSpike(94, 10, 1);
    expect(spiked).toBe(100);

    const cleanerDrop = getCleanerReductionBonus(['tool-log-cleaner', 'tool-ghost-proxy']);
    expect(cleanerDrop).toBe(28);
    expect(applyStealthReduction(20, cleanerDrop)).toBe(0);
  });

  it('maps trace percentages to accurate alert tiers and penalties', () => {
    expect(getTraceAlertState(15)).toBe('SAFE');
    expect(getTraceAlertState(45)).toBe('ELEVATED');
    expect(getTraceAlertState(80)).toBe('CRITICAL');
    expect(getTraceAlertState(100)).toBe('TRACED');

    const penalty = computeTracedPenalty(500);
    expect(penalty.creditPenalty).toBe(100);
    expect(penalty.newCredits).toBe(400);
    expect(penalty.heatAdded).toBe(1);
  });
});
