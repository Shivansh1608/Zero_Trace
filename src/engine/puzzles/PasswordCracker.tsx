import { useMemo, useState } from 'react';
import { KeyRound, Lightbulb, ShieldCheck, X } from 'lucide-react';
import { computeEffectiveDeckStats } from '../../engine/toolUtils';
import { useGameStore } from '../../store/useGameStore';

interface PasswordCrackerProps {
  nodeName: string;
  securityLevel: number;
  onSuccess: () => void;
  onFailAttempt: () => void;
  onCancel: () => void;
}

type PegFeedback = 'exact' | 'present' | 'miss';

interface GuessRow {
  guess: string[];
  feedback: PegFeedback[];
}

function evaluateGuess(guess: string[], secret: string[]): PegFeedback[] {
  const result: PegFeedback[] = new Array(secret.length).fill('miss');
  const secretUsed = new Array(secret.length).fill(false);
  const guessUsed = new Array(guess.length).fill(false);

  for (let i = 0; i < secret.length; i++) {
    if (guess[i] === secret[i]) {
      result[i] = 'exact';
      secretUsed[i] = true;
      guessUsed[i] = true;
    }
  }

  for (let i = 0; i < guess.length; i++) {
    if (guessUsed[i]) continue;
    for (let j = 0; j < secret.length; j++) {
      if (!secretUsed[j] && guess[i] === secret[j]) {
        result[i] = 'present';
        secretUsed[j] = true;
        break;
      }
    }
  }

  return result;
}

export function PasswordCracker({
  nodeName,
  securityLevel,
  onSuccess,
  onFailAttempt,
  onCancel,
}: PasswordCrackerProps) {
  const ownedItemIds = useGameStore((s) => s.player.ownedItemIds);
  const stats = computeEffectiveDeckStats(ownedItemIds);

  const codeLength = securityLevel >= 7 ? 5 : securityLevel >= 3 ? 4 : 3;
  const maxAttempts = 6 + (stats.crackHintCount > 0 ? 1 : 0);
  const symbols = useMemo(
    () =>
      securityLevel >= 6
        ? ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', 'A', 'F']
        : ['0', '1', '2', '3', '4', '5', '6', '7'],
    [securityLevel]
  );

  const secret = useMemo(() => {
    const arr: string[] = [];
    for (let i = 0; i < codeLength; i++) {
      arr.push(symbols[Math.floor(Math.random() * symbols.length)]!);
    }
    return arr;
  }, [codeLength, symbols]);

  const revealedHintIndices = useMemo(() => {
    const count = Math.min(codeLength - 1, stats.crackHintCount);
    return Array.from({ length: count }, (_, idx) => idx);
  }, [codeLength, stats.crackHintCount]);

  const [currentGuess, setCurrentGuess] = useState<string[]>(() =>
    Array.from({ length: codeLength }, (_, i) =>
      revealedHintIndices.includes(i) ? secret[i]! : symbols[0]!
    )
  );
  const [history, setHistory] = useState<GuessRow[]>([]);
  const [solved, setSolved] = useState(false);
  const [failed, setFailed] = useState(false);

  const submitGuess = () => {
    if (solved || failed) return;
    const feedback = evaluateGuess(currentGuess, secret);
    const nextHistory = [...history, { guess: [...currentGuess], feedback }];
    setHistory(nextHistory);

    if (feedback.every((f) => f === 'exact')) {
      setSolved(true);
      window.setTimeout(onSuccess, 550);
      return;
    }

    if (nextHistory.length >= maxAttempts) {
      setFailed(true);
      onFailAttempt();
    }
  };

  const resetPuzzle = () => {
    setHistory([]);
    setFailed(false);
    setCurrentGuess(
      Array.from({ length: codeLength }, (_, i) =>
        revealedHintIndices.includes(i) ? secret[i]! : symbols[0]!
      )
    );
  };

  return (
    <div className="space-y-4 text-xs">
      <div className="flex items-center justify-between border-b border-[var(--os-border)] pb-2.5">
        <div className="flex items-center gap-2 font-bold tracking-wider text-[var(--os-accent)]">
          <KeyRound className="h-4 w-4" />
          PASSKEY DECODER // {nodeName} (SEC {securityLevel})
        </div>
        <button type="button" onClick={onCancel} className="opacity-70 hover:opacity-100">
          <X className="h-4 w-4" />
        </button>
      </div>

      <p className="text-[11px] opacity-80">
        Deduce the {codeLength}-symbol access key.{' '}
        <span className="text-[var(--os-accent)]">GREEN</span> = right symbol &amp; slot,{' '}
        <span className="text-amber-300">AMBER</span> = right symbol wrong slot,{' '}
        <span className="opacity-60">DIM</span> = not in key.
      </p>

      {revealedHintIndices.length > 0 && (
        <div className="flex items-center gap-2 border border-[var(--os-accent)]/40 bg-[var(--os-accent)]/10 px-2.5 py-1.5 text-[11px]">
          <Lightbulb className="h-3.5 w-3.5 text-[var(--os-accent)]" />
          <span>
            Cyberdeck CPU/Cracker unlocked {revealedHintIndices.length} pre-filled slot(s):{' '}
            {revealedHintIndices.map((idx) => `#${idx + 1}=${secret[idx]}`).join(', ')}
          </span>
        </div>
      )}

      {/* Attempt History */}
      <div className="max-h-44 space-y-1.5 overflow-y-auto border border-[var(--os-border)] bg-black/55 p-2.5">
        {history.length === 0 ? (
          <div className="py-4 text-center text-[11px] opacity-50">
            No probes submitted yet ({maxAttempts} attempts allowed).
          </div>
        ) : (
          history.map((row, rIdx) => (
            <div key={rIdx} className="flex items-center justify-between gap-2">
              <span className="w-8 text-[10px] opacity-50">#{rIdx + 1}</span>
              <div className="flex gap-1.5">
                {row.guess.map((sym, cIdx) => {
                  const fb = row.feedback[cIdx];
                  const cls =
                    fb === 'exact'
                      ? 'border-[var(--os-accent)] bg-[var(--os-accent)]/25 text-[var(--os-accent)]'
                      : fb === 'present'
                        ? 'border-amber-400 bg-amber-400/20 text-amber-300'
                        : 'border-white/15 bg-black/40 text-white/40';
                  return (
                    <span
                      key={cIdx}
                      className={`flex h-7 w-7 items-center justify-center border font-bold ${cls}`}
                    >
                      {sym}
                    </span>
                  );
                })}
              </div>
              <span className="text-[10px] opacity-75">
                {row.feedback.filter((f) => f === 'exact').length} exact /{' '}
                {row.feedback.filter((f) => f === 'present').length} shift
              </span>
            </div>
          ))
        )}
      </div>

      {/* Input Selectors */}
      {!solved && !failed && (
        <div className="space-y-3">
          <div className="flex items-center justify-center gap-2">
            {currentGuess.map((val, idx) => (
              <div key={idx} className="flex flex-col items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    const nextIdx = (symbols.indexOf(val) + 1) % symbols.length;
                    setCurrentGuess((prev) =>
                      prev.map((p, i) => (i === idx ? symbols[nextIdx]! : p))
                    );
                  }}
                  className="border border-[var(--os-border)] px-2 py-0.5 text-[10px] hover:border-[var(--os-accent)]"
                >
                  ▲
                </button>
                <div className="flex h-10 w-10 items-center justify-center border border-[var(--os-accent)] bg-black/80 text-base font-bold text-[var(--os-accent)]">
                  {val}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const nextIdx = (symbols.indexOf(val) - 1 + symbols.length) % symbols.length;
                    setCurrentGuess((prev) =>
                      prev.map((p, i) => (i === idx ? symbols[nextIdx]! : p))
                    );
                  }}
                  className="border border-[var(--os-border)] px-2 py-0.5 text-[10px] hover:border-[var(--os-accent)]"
                >
                  ▼
                </button>
              </div>
            ))}
          </div>

          <div className="flex justify-between pt-1">
            <span className="text-[11px] opacity-70">
              Attempts remaining: {maxAttempts - history.length}
            </span>
            <button
              type="button"
              onClick={submitGuess}
              className="border border-[var(--os-accent)] bg-[var(--os-accent)]/20 px-4 py-1.5 font-bold tracking-wider text-[var(--os-accent)] hover:bg-[var(--os-accent)] hover:text-black"
            >
              INJECT KEY &rarr;
            </button>
          </div>
        </div>
      )}

      {solved && (
        <div className="flex items-center justify-center gap-2 border border-[var(--os-accent)] bg-[var(--os-accent)]/20 py-3 font-bold text-[var(--os-accent)]">
          <ShieldCheck className="h-4 w-4" /> ACCESS GRANTED — CREDENTIALS CRACKED
        </div>
      )}

      {failed && (
        <div className="flex items-center justify-between border border-rose-500 bg-rose-500/15 p-3 text-rose-300">
          <span>KEY REJECTED — TRACE ALERT SPIKED!</span>
          <button
            type="button"
            onClick={resetPuzzle}
            className="border border-rose-400 px-3 py-1 font-bold hover:bg-rose-500 hover:text-black"
          >
            RETRY
          </button>
        </div>
      )}
    </div>
  );
}
