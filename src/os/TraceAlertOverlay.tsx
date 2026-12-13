import { AlertTriangle, ShieldAlert } from 'lucide-react';
import { getProxyTraceMultiplier } from '../engine/traceSystem';
import { useGameStore } from '../store/useGameStore';

export function TraceAlertOverlay() {
  const traceLevel = useGameStore((s) => s.traceLevel);
  const tracedReason = useGameStore((s) => s.tracedReason);
  const runtimeNetwork = useGameStore((s) => s.runtimeNetwork);
  const ownedItemIds = useGameStore((s) => s.player.ownedItemIds);
  const dismissTracedAlert = useGameStore((s) => s.dismissTracedAlert);
  const runCommand = useGameStore((s) => s.runCommand);

  const isCritical = traceLevel >= 75 && traceLevel < 100 && !tracedReason;

  // Estimate seconds to 100% if currently connected
  let estSecondsLeft: number | null = null;
  if (isCritical && runtimeNetwork?.connectedNodeId) {
    const node = runtimeNetwork.nodes[runtimeNetwork.connectedNodeId];
    if (node) {
      const rate =
        runtimeNetwork.definition.baseTraceRate *
        node.traceMultiplier *
        getProxyTraceMultiplier(ownedItemIds);
      if (rate > 0) {
        estSecondsLeft = Math.max(1, Math.ceil((100 - traceLevel) / rate));
      }
    }
  }

  return (
    <>
      {isCritical && (
        <>
          {/* Pulsing crimson perimeter vignette */}
          <div className="pointer-events-none fixed inset-0 z-40 border-4 border-rose-500/75 shadow-[inset_0_0_80px_rgba(244,63,94,0.45)] animate-pulse" />

          {/* Floating Critical Trace HUD */}
          <div className="fixed left-1/2 top-10 z-50 flex -translate-x-1/2 items-center gap-3 border border-rose-500 bg-[#1a050b]/95 px-4 py-2 text-xs text-rose-200 shadow-lg">
            <AlertTriangle className="h-4 w-4 animate-bounce text-rose-400" />
            <div>
              <div className="font-bold tracking-wider text-rose-300">
                CRITICAL TRACE ALERT — {traceLevel.toFixed(0)}%
                {estSecondsLeft !== null && ` (${estSecondsLeft}s TO LOCK)`}
              </div>
              <div className="text-[10px] opacity-85">
                Run <code className="text-white">disconnect</code> or{' '}
                <code className="text-white">cleanlogs</code> immediately!
              </div>
            </div>
            <button
              type="button"
              onClick={() => runCommand('disconnect')}
              className="border border-rose-400 bg-rose-500/20 px-2.5 py-1 text-[10px] font-bold hover:bg-rose-500 hover:text-black"
            >
              DISCONNECT
            </button>
          </div>
        </>
      )}

      {/* 100% Traced Failure Modal */}
      {tracedReason && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/80 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-md border-2 border-rose-500 bg-[#140509] p-6 text-center text-xs shadow-[0_0_40px_rgba(244,63,94,0.45)]">
            <ShieldAlert className="mx-auto mb-3 h-10 w-10 text-rose-400" />
            <h2 className="text-base font-bold tracking-[0.22em] text-rose-400">
              TRACE LOCKED // CONNECTION BURNED
            </h2>
            <p className="mt-3 border border-rose-500/40 bg-black/50 p-3 text-[11px] text-rose-200">
              {tracedReason}
            </p>
            <p className="mt-3 text-[11px] opacity-80">
              Your spoofed relay collapsed under corporate counter-trace. Re-accept the contract
              from [CONTRACTS] when ready, or upgrade your Proxy Chain in [DECK SHOP].
            </p>
            <button
              type="button"
              onClick={dismissTracedAlert}
              className="mt-5 border border-rose-400 bg-rose-500/20 px-5 py-2 font-bold tracking-widest text-rose-200 hover:bg-rose-500 hover:text-black"
            >
              ACKNOWLEDGE
            </button>
          </div>
        </div>
      )}
    </>
  );
}
