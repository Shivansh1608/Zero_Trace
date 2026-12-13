import { Award, ShieldCheck } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';

export function EndingModal() {
  const activeEnding = useGameStore((s) => s.activeEnding);
  const player = useGameStore((s) => s.player);
  const dismissEndingModal = useGameStore((s) => s.dismissEndingModal);

  if (!activeEnding) return null;

  const isSunlight = activeEnding === 'SUNLIGHT';

  return (
    <div className="fixed inset-0 z-[85] flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm">
      <div className="os-brackets w-full max-w-xl border-2 border-[var(--os-accent)] bg-[var(--os-surface)] p-6 text-xs shadow-neon-strong">
        <div className="flex items-center gap-3 border-b border-[var(--os-border)] pb-3">
          {isSunlight ? (
            <ShieldCheck className="h-7 w-7 text-[var(--os-accent)]" />
          ) : (
            <Award className="h-7 w-7 text-fuchsia-400" />
          )}
          <div>
            <div className="text-[10px] tracking-[0.25em] opacity-70">
              PROJECT LAZARUS // CAMPAIGN COMPLETE
            </div>
            <h2 className="text-base font-bold tracking-wider text-[var(--os-accent)]">
              {isSunlight
                ? 'ENDING A: PROTOCOL SUNLIGHT (THE WHISTLEBLOWER)'
                : 'ENDING B: PROTOCOL ECLIPSE (THE SHADOW SOVEREIGN)'}
            </h2>
          </div>
        </div>

        <p className="mt-4 leading-relaxed opacity-90">
          {isSunlight
            ? 'Within minutes of your upload, every independent news wire and medical consortium mirrored the Project LAZARUS archive. SAT-04 was de-orbited by emergency court order, NEXARA Dynamics imploded before dawn, and 4.2 million people kept their minds untouched. GHOST sent one final encrypted ping: "Legend status confirmed. Stay dark."'
            : 'With the sovereign root key routed through your cyberdeck, NEXARA’s board watched helplessly as their own mainframe locked them out forever. The Shadow Syndicate wired ₵10,000 to your anonymous ledger, and you now hold silent command over four million neural relays. Nobody knows your real name—and nobody ever will.'}
        </p>

        <div className="mt-4 grid grid-cols-3 gap-2 border border-[var(--os-border)] bg-black/50 p-3 text-center">
          <div>
            <div className="text-[10px] opacity-65">OPERATOR</div>
            <div className="font-bold text-[var(--os-accent)]">{player.handle}</div>
          </div>
          <div>
            <div className="text-[10px] opacity-65">RANK &amp; CREDITS</div>
            <div className="font-bold">
              LVL {player.level} &bull; ₵{player.credits}
            </div>
          </div>
          <div>
            <div className="text-[10px] opacity-65">FINAL HEAT</div>
            <div className="font-bold text-amber-300">{player.heat}</div>
          </div>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={dismissEndingModal}
            className="border border-[var(--os-accent)] bg-[var(--os-accent)]/20 px-5 py-2 font-bold tracking-widest text-[var(--os-accent)] hover:bg-[var(--os-accent)] hover:text-black"
          >
            CONTINUE IN SANDBOX
          </button>
        </div>
      </div>
    </div>
  );
}
