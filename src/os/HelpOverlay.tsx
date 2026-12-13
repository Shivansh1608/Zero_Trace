import { BookOpen, X } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';

export function HelpOverlay() {
  const open = useGameStore((s) => s.helpOverlayOpen);
  const setOpen = useGameStore((s) => s.setHelpOverlayOpen);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[75] flex items-center justify-center bg-black/75 p-4 backdrop-blur-[2px]">
      <div className="os-brackets w-full max-w-2xl border border-[var(--os-accent)] bg-[var(--os-surface)] p-5 text-xs shadow-neon-strong">
        <div className="mb-3 flex items-center justify-between border-b border-[var(--os-border)] pb-2.5">
          <div className="flex items-center gap-2 font-bold tracking-[0.2em] text-[var(--os-accent)]">
            <BookOpen className="h-4 w-4" />
            ZERO_OS FIELD MANUAL [F1]
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="opacity-75 hover:opacity-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <h3 className="font-bold text-[var(--os-accent)]">INFILTRATION LOOP</h3>
            <ol className="list-decimal space-y-1 pl-4 text-[11px] opacity-85">
              <li>Accept a contract in [CONTRACTS].</li>
              <li>Open [TERMINAL] or [NETMAP] and run <code>scan</code>.</li>
              <li>Use <code>probe &lt;node&gt;</code> to inspect firewall &amp; auth locks.</li>
              <li>Run <code>bypass &lt;node&gt;</code> then <code>crack &lt;node&gt;</code>.</li>
              <li>Run <code>connect &lt;node&gt;</code>, <code>ls</code>, and <code>download &lt;file&gt;</code>.</li>
              <li>Run <code>cleanlogs</code> before disconnecting to lower Trace!</li>
            </ol>
          </div>

          <div className="space-y-2">
            <h3 className="font-bold text-[var(--os-accent)]">SURVIVAL &amp; UPGRADES</h3>
            <ul className="list-disc space-y-1 pl-4 text-[11px] opacity-85">
              <li>Staying connected raises your global Trace meter (0–100%).</li>
              <li>Failed puzzle attempts spike Trace. Disconnect anytime to pause buildup.</li>
              <li>At 100% Trace, your tunnel burns: mission fails, credits are fined, and +1 Heat is logged.</li>
              <li>Upgrade CPU, RAM, NIC, Proxy Chain, and v2/v3 Tools in [DECK SHOP].</li>
              <li>Press <code>Tab</code> in Terminal to autocomplete commands, IPs, and filenames.</li>
            </ul>
          </div>
        </div>

        <div className="mt-4 flex justify-end border-t border-[var(--os-border)]/60 pt-3">
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="border border-[var(--os-accent)] bg-[var(--os-accent)]/20 px-4 py-1.5 font-bold text-[var(--os-accent)] hover:bg-[var(--os-accent)] hover:text-black"
          >
            RESUME WORKSTATION
          </button>
        </div>
      </div>
    </div>
  );
}
