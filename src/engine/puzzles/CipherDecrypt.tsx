import { useState } from 'react';
import { FileLock2, Lightbulb, Unlock, X } from 'lucide-react';
import { caesarDecryptText } from '../cipherUtils';
import { computeEffectiveDeckStats } from '../toolUtils';
import { useGameStore } from '../../store/useGameStore';

interface CipherDecryptProps {
  filename: string;
  cipherShift: number;
  encryptedContent: string;
  plainContent: string;
  onSuccess: () => void;
  onCancel: () => void;
}

export function CipherDecrypt({
  filename,
  cipherShift,
  encryptedContent,
  onSuccess,
  onCancel,
}: CipherDecryptProps) {
  const ownedItemIds = useGameStore((s) => s.player.ownedItemIds);
  const stats = computeEffectiveDeckStats(ownedItemIds);

  const [shiftGuess, setShiftGuess] = useState(1);
  const [hintRevealed, setHintRevealed] = useState(stats.crackHintCount > 0);

  const decodedPreview = caesarDecryptText(encryptedContent, shiftGuess);
  const isMatched = shiftGuess === cipherShift;

  return (
    <div className="space-y-4 text-xs">
      <div className="flex items-center justify-between border-b border-[var(--os-border)] pb-2.5">
        <div className="flex items-center gap-2 font-bold tracking-wider text-[var(--os-accent)]">
          <FileLock2 className="h-4 w-4" />
          CIPHERKIT // {filename}
        </div>
        <button type="button" onClick={onCancel} className="opacity-70 hover:opacity-100">
          <X className="h-4 w-4" />
        </button>
      </div>

      <p className="text-[11px] opacity-80">
        Align the Caesar rotation offset (1–25) until readable plaintext emerges, then commit decryption.
      </p>

      <div className="space-y-2 border border-[var(--os-border)] bg-black/70 p-3">
        <div className="text-[10px] uppercase tracking-wider opacity-60">
          Live Decrypted Buffer (Shift -{shiftGuess})
        </div>
        <div
          className={`min-h-[60px] break-words font-mono text-xs leading-relaxed ${
            isMatched ? 'text-[var(--os-accent)] font-semibold' : 'text-amber-300/90'
          }`}
        >
          {decodedPreview}
        </div>
      </div>

      <div className="flex items-center gap-3">
        <span className="w-20 text-[11px] opacity-80">KEY SHIFT:</span>
        <button
          type="button"
          onClick={() => setShiftGuess((s) => Math.max(1, s - 1))}
          className="border border-[var(--os-border)] px-2.5 py-1 hover:border-[var(--os-accent)]"
        >
          -
        </button>
        <input
          type="range"
          min={1}
          max={25}
          value={shiftGuess}
          onChange={(e) => setShiftGuess(Number(e.target.value))}
          className="flex-1 accent-[var(--os-accent)]"
        />
        <button
          type="button"
          onClick={() => setShiftGuess((s) => Math.min(25, s + 1))}
          className="border border-[var(--os-border)] px-2.5 py-1 hover:border-[var(--os-accent)]"
        >
          +
        </button>
        <span className="w-8 text-right font-bold text-[var(--os-accent)]">{shiftGuess}</span>
      </div>

      {hintRevealed ? (
        <div className="flex items-center gap-2 border border-[var(--os-accent)]/40 bg-[var(--os-accent)]/10 px-2.5 py-1.5 text-[11px]">
          <Lightbulb className="h-3.5 w-3.5 text-[var(--os-accent)]" />
          <span>
            Frequency analysis hint: key shift lies between{' '}
            {Math.max(1, cipherShift - 1)} and {Math.min(25, cipherShift + 1)}.
          </span>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setHintRevealed(true)}
          className="flex items-center gap-1.5 text-[11px] text-cyan-300 hover:underline"
        >
          <Lightbulb className="h-3.5 w-3.5" /> Run Frequency Hint
        </button>
      )}

      <div className="flex justify-end gap-2 pt-1">
        <button
          type="button"
          onClick={onCancel}
          className="border border-[var(--os-border)] px-3 py-1.5 opacity-80 hover:opacity-100"
        >
          CANCEL
        </button>
        <button
          type="button"
          disabled={!isMatched}
          onClick={onSuccess}
          className={`flex items-center gap-1.5 border px-4 py-1.5 font-bold tracking-wider transition ${
            isMatched
              ? 'border-[var(--os-accent)] bg-[var(--os-accent)]/20 text-[var(--os-accent)] hover:bg-[var(--os-accent)] hover:text-black'
              : 'cursor-not-allowed border-white/15 bg-black/40 opacity-45'
          }`}
        >
          <Unlock className="h-3.5 w-3.5" /> COMMIT DECRYPTION
        </button>
      </div>
    </div>
  );
}
