import { useState } from 'react';
import { Check, Cpu, Lock, ShoppingBag } from 'lucide-react';
import { computeEffectiveDeckStats, getAllShopItems } from '../engine/toolUtils';
import { useGameStore } from '../store/useGameStore';
import type { ItemCategory } from '../types/game';

export function UpgradeShop() {
  const player = useGameStore((s) => s.player);
  const purchaseItem = useGameStore((s) => s.purchaseItem);

  const [tab, setTab] = useState<ItemCategory>('software');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const items = getAllShopItems().filter((i) => i.category === tab && i.cost > 0);
  const stats = computeEffectiveDeckStats(player.ownedItemIds);

  return (
    <div className="flex h-full flex-col bg-black/60 text-xs">
      <div className="flex items-center justify-between border-b border-[var(--os-border)] bg-[var(--os-panel)] px-3 py-2">
        <div className="flex items-center gap-2 font-bold tracking-wider text-[var(--os-accent)]">
          <ShoppingBag className="h-4 w-4" />
          BLACKMARKET DECK SHOP
        </div>
        <div className="flex items-center gap-3 text-[11px]">
          <span>LVL {player.level}</span>
          <span className="font-bold text-emerald-300">₵{player.credits}</span>
        </div>
      </div>

      {/* Live Deck Summary */}
      <div className="flex flex-wrap items-center gap-3 border-b border-[var(--os-border)]/70 bg-black/50 px-3 py-1.5 text-[10px]">
        <span className="flex items-center gap-1 text-[var(--os-accent)]">
          <Cpu className="h-3 w-3" /> SCAN T{stats.scanTier}
        </span>
        <span>CRACK T{stats.crackTier}</span>
        <span>BYPASS T{stats.bypassTier}</span>
        <span>SCAN x{stats.scanSpeedMultiplier.toFixed(1)}</span>
        <span>+{stats.crackTimeBonusSec}s BYPASS</span>
      </div>

      {/* Category tabs */}
      <div className="flex border-b border-[var(--os-border)] text-[11px]">
        <button
          type="button"
          onClick={() => setTab('software')}
          className={`flex-1 py-2 font-bold tracking-wider transition ${
            tab === 'software'
              ? 'bg-[var(--os-accent)]/15 text-[var(--os-accent)]'
              : 'opacity-65 hover:opacity-100'
          }`}
        >
          SOFTWARE EXPLOITS &amp; TOOLS
        </button>
        <button
          type="button"
          onClick={() => setTab('hardware')}
          className={`flex-1 py-2 font-bold tracking-wider transition ${
            tab === 'hardware'
              ? 'bg-[var(--os-accent)]/15 text-[var(--os-accent)]'
              : 'opacity-65 hover:opacity-100'
          }`}
        >
          CYBERDECK HARDWARE
        </button>
      </div>

      {errorMsg && (
        <div className="border-b border-rose-500/60 bg-rose-500/15 px-3 py-1.5 text-[11px] text-rose-300">
          {errorMsg}
        </div>
      )}

      <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto p-3">
        {items.map((item) => {
          const owned = player.ownedItemIds.includes(item.id);
          const levelOk = player.level >= item.requiredLevel;
          const canAfford = player.credits >= item.cost;

          return (
            <div
              key={item.id}
              className={`border p-3 ${
                owned
                  ? 'border-[var(--os-accent)]/60 bg-[var(--os-accent)]/10'
                  : 'border-[var(--os-border)] bg-[var(--os-surface)]/85'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 text-[10px]">
                    <span className="border border-[var(--os-border)] px-1.5 py-0.5">
                      TIER {item.tier}
                    </span>
                    {item.slot && (
                      <span className="uppercase text-cyan-300">{item.slot}</span>
                    )}
                    <span className="opacity-70">REQ LVL {item.requiredLevel}</span>
                  </div>
                  <div className="mt-1 text-sm font-bold text-[var(--os-accent)]">
                    {item.name}
                  </div>
                </div>

                <div className="text-right font-bold text-emerald-300">₵{item.cost}</div>
              </div>

              <p className="mt-1.5 text-[11px] leading-relaxed opacity-85">{item.description}</p>

              <div className="mt-3 flex justify-end">
                {owned ? (
                  <span className="flex items-center gap-1 border border-emerald-400/60 px-2.5 py-1 text-[10px] font-bold text-emerald-300">
                    <Check className="h-3 w-3" /> INSTALLED
                  </span>
                ) : !levelOk ? (
                  <span className="flex items-center gap-1 text-[10px] text-amber-300">
                    <Lock className="h-3 w-3" /> LEVEL {item.requiredLevel} REQUIRED
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={() => {
                      const res = purchaseItem(item.id);
                      setErrorMsg(res.ok ? null : (res.error ?? 'Purchase failed'));
                    }}
                    className={`border px-3 py-1 text-[10px] font-bold tracking-wider transition ${
                      canAfford
                        ? 'border-[var(--os-accent)] bg-[var(--os-accent)]/15 text-[var(--os-accent)] hover:bg-[var(--os-accent)] hover:text-black'
                        : 'cursor-not-allowed border-white/15 opacity-45'
                    }`}
                  >
                    {canAfford ? 'PURCHASE & INSTALL' : 'INSUFFICIENT CREDITS'}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
