import { Award, Flame, Wallet as WalletIcon } from 'lucide-react';
import { ACHIEVEMENTS } from '../engine/missionEngine';
import { xpRequiredForLevel } from '../engine/toolUtils';
import { useGameStore } from '../store/useGameStore';

export function Wallet() {
  const player = useGameStore((s) => s.player);
  const walletHistory = useGameStore((s) => s.walletHistory);

  const nextXp = xpRequiredForLevel(player.level);
  const xpPct = Math.min(100, Math.round((player.xp / nextXp) * 100));

  return (
    <div className="flex h-full flex-col space-y-4 overflow-y-auto bg-black/60 p-4 text-xs">
      {/* Top balance & stats */}
      <div className="grid grid-cols-3 gap-2">
        <div className="border border-[var(--os-border)] bg-[var(--os-panel)] p-3">
          <div className="flex items-center gap-1.5 text-[10px] opacity-70">
            <WalletIcon className="h-3.5 w-3.5 text-[var(--os-accent)]" /> BALANCE
          </div>
          <div className="mt-1 text-lg font-bold text-emerald-300">₵{player.credits}</div>
        </div>

        <div className="border border-[var(--os-border)] bg-[var(--os-panel)] p-3">
          <div className="text-[10px] opacity-70">OPERATOR RANK</div>
          <div className="mt-1 text-lg font-bold text-[var(--os-accent)]">LVL {player.level}</div>
          <div className="mt-1 h-1.5 w-full bg-black/70">
            <div className="h-full bg-[var(--os-accent)]" style={{ width: `${xpPct}%` }} />
          </div>
        </div>

        <div className="border border-[var(--os-border)] bg-[var(--os-panel)] p-3">
          <div className="flex items-center gap-1.5 text-[10px] opacity-70">
            <Flame className="h-3.5 w-3.5 text-rose-400" /> PROFILE HEAT
          </div>
          <div className="mt-1 text-lg font-bold text-rose-300">{player.heat}</div>
        </div>
      </div>

      {/* Achievements */}
      <section className="border border-[var(--os-border)] bg-[var(--os-surface)]/85 p-3">
        <div className="mb-2 flex items-center gap-1.5 font-bold tracking-wider text-[var(--os-accent)]">
          <Award className="h-4 w-4" />
          MILESTONES ({player.unlockedAchievementIds.length}/{ACHIEVEMENTS.length})
        </div>
        <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
          {ACHIEVEMENTS.map((ach) => {
            const unlocked = player.unlockedAchievementIds.includes(ach.id);
            return (
              <div
                key={ach.id}
                className={`border px-2.5 py-2 text-[10px] ${
                  unlocked
                    ? 'border-[var(--os-accent)]/70 bg-[var(--os-accent)]/12 text-[var(--os-text)]'
                    : 'border-white/10 bg-black/40 opacity-50'
                }`}
              >
                <div className="font-bold text-[var(--os-accent)]">{ach.title}</div>
                <div className="mt-0.5 opacity-80">{ach.description}</div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Transaction Ledger */}
      <section className="border border-[var(--os-border)] bg-[var(--os-surface)]/85 p-3">
        <div className="mb-2 font-bold tracking-wider text-[var(--os-accent)]">
          CRYPTO LEDGER
        </div>
        <div className="max-h-36 space-y-1 overflow-y-auto text-[11px]">
          {walletHistory.map((tx) => (
            <div
              key={tx.id}
              className="flex items-center justify-between border-b border-white/5 py-1"
            >
              <span className="truncate opacity-85">{tx.label}</span>
              <span
                className={`shrink-0 font-bold ${
                  tx.amount >= 0 ? 'text-emerald-300' : 'text-rose-400'
                }`}
              >
                {tx.amount >= 0 ? `+₵${tx.amount}` : `-₵${Math.abs(tx.amount)}`}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
