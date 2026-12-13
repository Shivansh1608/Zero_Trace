import { CheckCircle2, Compass, X } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';

export function TutorialOverlay() {
  const tutorialSeenBroadcast = useGameStore((s) => s.tutorialSeenBroadcast);
  const tutorialCompleted = useGameStore((s) => s.tutorialCompleted);
  const activeMission = useGameStore((s) => s.activeMission);
  const runtimeNetwork = useGameStore((s) => s.runtimeNetwork);
  const downloadedFileIds = useGameStore((s) => s.downloadedFileIds);
  const completedMissionIds = useGameStore((s) => s.player.completedMissionIds);
  const completeTutorial = useGameStore((s) => s.completeTutorial);
  const openWindow = useGameStore((s) => s.openWindow);

  if (!tutorialSeenBroadcast || tutorialCompleted || completedMissionIds.length > 0) {
    return null;
  }

  const step1Done = Boolean(activeMission);
  const step2Done = Boolean(runtimeNetwork?.scannedAtLeastOnce);
  const step3Done = Boolean(
    runtimeNetwork?.nodes['k-srv']?.status === 'compromised'
  );
  const step4Done = downloadedFileIds.includes('file-kestrel-manifest');

  const steps = [
    {
      label: 'Accept "Signal in the Noise" in [CONTRACTS]',
      done: step1Done,
      action: () => openWindow('missions'),
    },
    {
      label: "Open [TERMINAL] and run 'scan'",
      done: step2Done,
      action: () => openWindow('terminal'),
    },
    {
      label: "Run 'crack Manifest_Server' then 'connect Manifest_Server'",
      done: step3Done,
      action: () => openWindow('netmap'),
    },
    {
      label: "Run 'download freight_manifest_04.txt'",
      done: step4Done,
      action: () => openWindow('terminal'),
    },
  ];

  return (
    <aside className="fixed right-3 top-11 z-30 w-72 border border-[var(--os-border)] bg-[var(--os-surface)]/92 p-3 text-[11px] shadow-neon">
      <div className="mb-2 flex items-center justify-between border-b border-[var(--os-border)]/70 pb-1.5">
        <div className="flex items-center gap-1.5 font-bold tracking-wider text-[var(--os-accent)]">
          <Compass className="h-3.5 w-3.5" />
          FIELD GUIDE // OP 01
        </div>
        <button
          type="button"
          aria-label="Dismiss tutorial"
          onClick={completeTutorial}
          className="opacity-65 hover:opacity-100"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="space-y-1.5">
        {steps.map((st, idx) => (
          <button
            key={st.label}
            type="button"
            onClick={st.action}
            className={`flex w-full items-start gap-2 text-left transition hover:text-[var(--os-accent)] ${
              st.done ? 'text-emerald-300 line-through opacity-75' : 'opacity-90'
            }`}
          >
            <CheckCircle2
              className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                st.done ? 'text-[var(--os-accent)]' : 'opacity-40'
              }`}
            />
            <span>
              {idx + 1}. {st.label}
            </span>
          </button>
        ))}
      </div>
    </aside>
  );
}
