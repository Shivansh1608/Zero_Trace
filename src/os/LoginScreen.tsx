import { useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import { Shield, Terminal as TerminalIcon, Trash2 } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';

const PRESET_HANDLES = ['PHANTOM', 'KESTREL', 'CIPHER_9', 'ZERO_K'];

export function LoginScreen() {
  const hasExistingSave = useGameStore((s) => s.hasExistingSave);
  const savedHandle = useGameStore((s) => s.player.handle);
  const playerLevel = useGameStore((s) => s.player.level);
  const playerCredits = useGameStore((s) => s.player.credits);
  const reducedMotion = useGameStore((s) => s.settings.reducedMotion);
  const loginWithHandle = useGameStore((s) => s.loginWithHandle);
  const resetAllProgress = useGameStore((s) => s.resetAllProgress);

  const [handleInput, setHandleInput] = useState(hasExistingSave ? savedHandle : 'PHANTOM');
  const [confirmWipe, setConfirmWipe] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    loginWithHandle(handleInput, hasExistingSave);
  };

  return (
    <div className="relative flex h-full w-full items-center justify-center bg-[var(--os-bg)] p-6">
      {/* Subtle radial grid backdrop */}
      <div
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            'radial-gradient(circle at center, var(--os-accent-glow) 0%, transparent 58%), linear-gradient(to right, rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.03) 1px, transparent 1px)',
          backgroundSize: '100% 100%, 36px 36px, 36px 36px',
        }}
      />

      <motion.div
        initial={reducedMotion ? false : { opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.25 }}
        className="os-brackets relative z-10 w-full max-w-md border border-[var(--os-border)] bg-[var(--os-surface)]/95 p-7 shadow-neon-strong"
      >
        <div className="mb-6 flex items-center justify-between border-b border-[var(--os-border)] pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center border border-[var(--os-accent)] bg-black/50 text-[var(--os-accent)] shadow-neon">
              <TerminalIcon className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-[0.22em] text-[var(--os-accent)]">
                ZERO TRACE
              </h1>
              <p className="text-[11px] tracking-wider opacity-70">
                ZERO_OS v1.0 // OPERATOR AUTH
              </p>
            </div>
          </div>
          <Shield className="h-5 w-5 text-[var(--os-accent)] opacity-75" />
        </div>

        {hasExistingSave && (
          <div className="mb-5 border border-[var(--os-accent)]/40 bg-black/45 p-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-[var(--os-accent)]">
                ENCRYPTED PROFILE DETECTED
              </span>
              <span className="opacity-75">LVL {playerLevel}</span>
            </div>
            <div className="mt-1 flex items-center justify-between text-[11px] opacity-80">
              <span>ALIAS: {savedHandle}</span>
              <span>CREDITS: ₵{playerCredits}</span>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="operator-handle"
              className="mb-1.5 block text-[11px] uppercase tracking-widest opacity-80"
            >
              Operator Handle
            </label>
            <input
              id="operator-handle"
              type="text"
              maxLength={16}
              value={handleInput}
              onChange={(e) => setHandleInput(e.target.value)}
              placeholder="ENTER HANDLE..."
              autoFocus
              className="w-full border border-[var(--os-border)] bg-black/70 px-3 py-2.5 text-sm font-semibold uppercase tracking-widest text-[var(--os-accent)] outline-none transition focus:border-[var(--os-accent)] focus:shadow-neon"
            />
          </div>

          {!hasExistingSave && (
            <div>
              <span className="mb-1.5 block text-[10px] uppercase tracking-widest opacity-60">
                Quick Aliases
              </span>
              <div className="flex flex-wrap gap-1.5">
                {PRESET_HANDLES.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setHandleInput(preset)}
                    className={`border px-2 py-1 text-[11px] tracking-wider transition ${
                      handleInput.toUpperCase() === preset
                        ? 'border-[var(--os-accent)] bg-[var(--os-accent)]/15 text-[var(--os-accent)]'
                        : 'border-[var(--os-border)] bg-black/40 opacity-75 hover:opacity-100'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>
          )}

          <button
            type="submit"
            className="w-full border border-[var(--os-accent)] bg-[var(--os-accent)]/15 py-2.5 text-xs font-bold uppercase tracking-[0.22em] text-[var(--os-accent)] shadow-neon transition hover:bg-[var(--os-accent)] hover:text-black"
          >
            {hasExistingSave ? 'RESUME WORKSTATION' : 'INITIALIZE SESSION'}
          </button>
        </form>

        {hasExistingSave && (
          <div className="mt-4 border-t border-[var(--os-border)]/60 pt-3">
            {!confirmWipe ? (
              <button
                type="button"
                onClick={() => setConfirmWipe(true)}
                className="flex w-full items-center justify-center gap-1.5 py-1 text-[11px] text-rose-400/80 transition hover:text-rose-300"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Wipe Local Profile &amp; Start Fresh
              </button>
            ) : (
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="text-rose-400">Erase saved profile?</span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      resetAllProgress();
                      setConfirmWipe(false);
                      setHandleInput('PHANTOM');
                    }}
                    className="border border-rose-500 bg-rose-500/20 px-2.5 py-1 text-rose-300 hover:bg-rose-500 hover:text-black"
                  >
                    CONFIRM WIPE
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmWipe(false)}
                    className="border border-[var(--os-border)] px-2 py-1 opacity-75 hover:opacity-100"
                  >
                    CANCEL
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </motion.div>
    </div>
  );
}
