import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useGameStore } from '../store/useGameStore';

const BOOT_LINES = [
  'ZERO_BIOS v4.12 // COLD BOOT SEQUENCE INITIATED',
  'CHECKING CYBERDECK MEMORY... 16384 MB OK',
  'MOUNTING ENCRYPTED PARTITION /dev/nvme0n1p2 [AES-256-GCM]',
  'INITIALIZING NEURAL PROXY TUNNEL... 10.44.8.19 [SPOOFED]',
  'LOADING KERNEL MODULES: netfilter_ghost, crypto_cipher, trace_guard',
  'STARTING ZERO_OS WINDOW COMPOSITOR...',
  'WARNING: ANOMALOUS PACKET INTERCEPTED ON RELAY-07 [QUEUED FOR MAILBOX]',
  'SYSTEM READY. HANDING OFF TO AUTH SHELL...',
];

export function BootScreen() {
  const completeBoot = useGameStore((s) => s.completeBoot);
  const reducedMotion = useGameStore((s) => s.settings.reducedMotion);
  const [visibleCount, setVisibleCount] = useState(reducedMotion ? BOOT_LINES.length : 1);

  useEffect(() => {
    if (reducedMotion) {
      const quick = window.setTimeout(completeBoot, 400);
      return () => window.clearTimeout(quick);
    }

    const stepTimer = window.setInterval(() => {
      setVisibleCount((prev) => {
        if (prev >= BOOT_LINES.length) {
          window.clearInterval(stepTimer);
          return prev;
        }
        return prev + 1;
      });
    }, 230);

    const doneTimer = window.setTimeout(() => {
      completeBoot();
    }, BOOT_LINES.length * 230 + 650);

    return () => {
      window.clearInterval(stepTimer);
      window.clearTimeout(doneTimer);
    };
  }, [completeBoot, reducedMotion]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter' || e.key === 'Escape') {
        e.preventDefault();
        completeBoot();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [completeBoot]);

  const progress = Math.round((visibleCount / BOOT_LINES.length) * 100);

  return (
    <div
      onClick={completeBoot}
      className="relative flex h-full w-full cursor-pointer flex-col justify-between bg-[var(--os-bg)] p-8 text-sm text-[var(--os-text)]"
    >
      <div className="mx-auto mt-10 w-full max-w-3xl border border-[var(--os-border)] bg-[var(--os-surface)]/90 p-6 shadow-neon">
        <div className="mb-4 flex items-center justify-between border-b border-[var(--os-border)] pb-3">
          <div className="flex items-center gap-3">
            <span className="inline-block h-2.5 w-2.5 animate-pulse bg-[var(--os-accent)] shadow-neon" />
            <span className="text-base font-bold tracking-[0.22em] text-[var(--os-accent)]">
              ZERO TRACE // ZERO_OS v1.0
            </span>
          </div>
          <span className="text-xs opacity-70">KERNEL 6.9-DARKNET</span>
        </div>

        <div className="min-h-[230px] space-y-1.5 font-mono text-xs leading-relaxed">
          {BOOT_LINES.slice(0, visibleCount).map((line, i) => {
            const isWarn = line.startsWith('WARNING');
            const isReady = line.startsWith('SYSTEM READY');
            return (
              <motion.div
                key={line}
                initial={reducedMotion ? false : { opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.14 }}
                className={
                  isWarn
                    ? 'text-amber-400'
                    : isReady
                      ? 'font-semibold text-[var(--os-accent)]'
                      : 'text-[var(--os-text)]/85'
                }
              >
                <span className="mr-2 opacity-50">[{String(i + 1).padStart(2, '0')}]</span>
                {line}
              </motion.div>
            );
          })}
          {visibleCount < BOOT_LINES.length && (
            <span className="inline-block h-4 w-2 animate-pulse bg-[var(--os-accent)] align-middle" />
          )}
        </div>

        <div className="mt-6">
          <div className="mb-1.5 flex justify-between text-[11px] uppercase tracking-wider opacity-75">
            <span>Initializing Darknet Workstation</span>
            <span>{progress}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden border border-[var(--os-border)] bg-black/60">
            <div
              className="h-full bg-[var(--os-accent)] transition-all duration-200"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </div>

      <div className="text-center text-xs tracking-widest opacity-55">
        PRESS [SPACE] OR CLICK ANYWHERE TO BYPASS BOOT DIAGNOSTICS
      </div>
    </div>
  );
}
