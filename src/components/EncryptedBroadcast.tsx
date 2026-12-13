import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Radio, X } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';

const ASCII_GHOST = [
  '        .::::::::::.        ',
  '      .:::"      ":::.      ',
  '     :::`  ______  `:::     ',
  '    :::  /        \\  :::    ',
  '    ::: |  ()  ()  | :::    ',
  '    ::: |    /\\    | :::    ',
  '     ::: \\  `--`  / :::     ',
  '      `:::._______.:::`     ',
  '     .::/  |    |  \\::.     ',
  '    :::/   |____|   \\:::    ',
].join('\n');

export function EncryptedBroadcast() {
  const broadcast = useGameStore((s) => s.activeBroadcast);
  const dismissBroadcast = useGameStore((s) => s.dismissBroadcast);
  const reducedMotion = useGameStore((s) => s.settings.reducedMotion);

  const [lineIndex, setLineIndex] = useState(1);

  useEffect(() => {
    if (!broadcast) return;
    if (reducedMotion) {
      setLineIndex(broadcast.lines.length);
      return;
    }
    setLineIndex(1);
    const timer = window.setInterval(() => {
      setLineIndex((prev) => {
        if (prev >= broadcast.lines.length) {
          window.clearInterval(timer);
          return prev;
        }
        return prev + 1;
      });
    }, 650);
    return () => window.clearInterval(timer);
  }, [broadcast, reducedMotion]);

  if (!broadcast) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-[2px]">
      <motion.div
        initial={reducedMotion ? false : { opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        className="os-brackets w-full max-w-xl border border-[var(--os-accent)] bg-[var(--os-surface)] shadow-neon-strong"
      >
        <div className="flex items-center justify-between border-b border-[var(--os-border)] bg-black/60 px-4 py-2 text-xs">
          <div className="flex items-center gap-2 font-bold tracking-[0.2em] text-[var(--os-accent)]">
            <Radio className="h-4 w-4 animate-pulse" />
            ENCRYPTED BROADCAST // {broadcast.sender}
          </div>
          <button
            type="button"
            aria-label="Close broadcast"
            onClick={dismissBroadcast}
            className="opacity-70 hover:text-[var(--os-accent)] hover:opacity-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5">
          <pre className="mb-4 overflow-hidden text-center text-[11px] leading-tight text-[var(--os-accent)] opacity-90">
            {ASCII_GHOST}
          </pre>

          <div className="min-h-[120px] space-y-2 border border-[var(--os-border)] bg-black/70 p-3.5 text-xs leading-relaxed">
            {broadcast.lines.slice(0, lineIndex).map((line, i) => (
              <div
                key={line}
                className={
                  i < 2
                    ? 'text-[10px] tracking-widest opacity-65'
                    : 'text-[var(--os-text)]'
                }
              >
                {line}
              </div>
            ))}
          </div>

          <div className="mt-4 flex items-center justify-between">
            <span className="text-[10px] uppercase tracking-wider opacity-60">
              RELAY CHANNEL: SECURE // NO TRACE LOGGED
            </span>
            <button
              type="button"
              onClick={dismissBroadcast}
              className="border border-[var(--os-accent)] bg-[var(--os-accent)]/20 px-4 py-1.5 text-xs font-bold tracking-widest text-[var(--os-accent)] transition hover:bg-[var(--os-accent)] hover:text-black"
            >
              OPEN MAILBOX &rarr;
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
