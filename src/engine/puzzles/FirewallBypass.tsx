import { useCallback, useEffect, useMemo, useState } from 'react';
import { Shield, ShieldCheck, X } from 'lucide-react';
import { computeEffectiveDeckStats } from '../../engine/toolUtils';
import { useGameStore } from '../../store/useGameStore';

interface FirewallBypassProps {
  nodeName: string;
  securityLevel: number;
  onSuccess: () => void;
  onFailAttempt: () => void;
  onCancel: () => void;
}

export function FirewallBypass({
  nodeName,
  securityLevel,
  onSuccess,
  onFailAttempt,
  onCancel,
}: FirewallBypassProps) {
  const ownedItemIds = useGameStore((s) => s.player.ownedItemIds);
  const stats = computeEffectiveDeckStats(ownedItemIds);

  const gridSize = securityLevel >= 6 ? 16 : 9;
  const colsClass = gridSize === 16 ? 'grid-cols-4' : 'grid-cols-3';
  const seqLength = Math.min(7, 3 + Math.floor(securityLevel / 2));
  const baseTime = Math.max(12, 24 - securityLevel) + stats.crackTimeBonusSec;

  const generateSequence = useCallback(() => {
    const seq: number[] = [];
    for (let i = 0; i < seqLength; i++) {
      seq.push(Math.floor(Math.random() * gridSize));
    }
    return seq;
  }, [gridSize, seqLength]);

  const [sequence, setSequence] = useState<number[]>(generateSequence);
  const [phase, setPhase] = useState<'showing' | 'input' | 'won' | 'lost'>('showing');
  const [activeFlashCell, setActiveFlashCell] = useState<number | null>(null);
  const [userStep, setUserStep] = useState(0);
  const [timeLeft, setTimeLeft] = useState(baseTime);

  // Playback sequence preview
  useEffect(() => {
    if (phase !== 'showing') return;
    let cancelled = false;
    setActiveFlashCell(null);

    const runPreview = async () => {
      await new Promise((r) => setTimeout(r, 350));
      for (const cell of sequence) {
        if (cancelled) return;
        setActiveFlashCell(cell);
        await new Promise((r) => setTimeout(r, 420));
        if (cancelled) return;
        setActiveFlashCell(null);
        await new Promise((r) => setTimeout(r, 170));
      }
      if (!cancelled) {
        setPhase('input');
      }
    };

    void runPreview();
    return () => {
      cancelled = true;
    };
  }, [phase, sequence]);

  // Countdown during input phase
  useEffect(() => {
    if (phase !== 'input') return;
    const id = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          setPhase('lost');
          onFailAttempt();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase, onFailAttempt]);

  const handleCellClick = (index: number) => {
    if (phase !== 'input') return;
    if (sequence[userStep] === index) {
      const nextStep = userStep + 1;
      setUserStep(nextStep);
      if (nextStep >= sequence.length) {
        setPhase('won');
        window.setTimeout(onSuccess, 450);
      }
    } else {
      setPhase('lost');
      onFailAttempt();
    }
  };

  const handleRetry = () => {
    setSequence(generateSequence());
    setUserStep(0);
    setTimeLeft(baseTime);
    setPhase('showing');
  };

  const cells = useMemo(() => Array.from({ length: gridSize }, (_, i) => i), [gridSize]);

  return (
    <div className="space-y-4 text-xs">
      <div className="flex items-center justify-between border-b border-[var(--os-border)] pb-2.5">
        <div className="flex items-center gap-2 font-bold tracking-wider text-[var(--os-accent)]">
          <Shield className="h-4 w-4" />
          FIREWALL BYPASS // {nodeName} (SEC {securityLevel})
        </div>
        <button type="button" onClick={onCancel} className="opacity-70 hover:opacity-100">
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex items-center justify-between text-[11px]">
        <span>
          {phase === 'showing'
            ? `OBSERVING PULSE SEQUENCE (${seqLength} NODES)...`
            : phase === 'input'
              ? `REPEAT SEQUENCE: STEP ${userStep + 1}/${seqLength}`
              : phase === 'won'
                ? 'FIREWALL GATES DISABLED'
                : 'SEQUENCE MISMATCH — ICE TRIGGERED'}
        </span>
        <span
          className={`font-bold ${timeLeft <= 5 ? 'text-rose-400 animate-pulse' : 'text-[var(--os-accent)]'}`}
        >
          {timeLeft}s
        </span>
      </div>

      <div className={`mx-auto grid max-w-[270px] gap-2 ${colsClass}`}>
        {cells.map((cell) => {
          const isLit = activeFlashCell === cell;
          const isMatched =
            phase === 'input' &&
            sequence.slice(0, userStep).includes(cell) &&
            sequence[userStep - 1] === cell;
          return (
            <button
              key={cell}
              type="button"
              disabled={phase !== 'input'}
              onClick={() => handleCellClick(cell)}
              className={`flex h-14 items-center justify-center border font-bold transition ${
                isLit
                  ? 'border-[var(--os-accent)] bg-[var(--os-accent)] text-black shadow-neon-strong'
                  : isMatched
                    ? 'border-[var(--os-accent)] bg-[var(--os-accent)]/25 text-[var(--os-accent)]'
                    : 'border-[var(--os-border)] bg-black/60 text-white/55 hover:border-[var(--os-accent)] hover:text-[var(--os-accent)]'
              }`}
            >
              0x{cell.toString(16).toUpperCase().padStart(2, '0')}
            </button>
          );
        })}
      </div>

      {phase === 'won' && (
        <div className="flex items-center justify-center gap-2 border border-[var(--os-accent)] bg-[var(--os-accent)]/20 py-2.5 font-bold text-[var(--os-accent)]">
          <ShieldCheck className="h-4 w-4" /> PERIMETER BARRIER BYPASSED
        </div>
      )}

      {phase === 'lost' && (
        <div className="flex items-center justify-between border border-rose-500 bg-rose-500/15 p-3 text-rose-300">
          <span>BYPASS FAILED — TRACE SPIKED!</span>
          <button
            type="button"
            onClick={handleRetry}
            className="border border-rose-400 px-3 py-1 font-bold hover:bg-rose-500 hover:text-black"
          >
            RETRY SEQUENCE
          </button>
        </div>
      )}
    </div>
  );
}
