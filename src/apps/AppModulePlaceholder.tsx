import { Lock } from 'lucide-react';
import { DESKTOP_APPS } from '../store/appRegistry';
import type { AppId } from '../types/game';

interface AppModulePlaceholderProps {
  appId: AppId;
}

export function AppModulePlaceholder({ appId }: AppModulePlaceholderProps) {
  const meta = DESKTOP_APPS.find((a) => a.id === appId);
  if (!meta) return null;

  return (
    <div className="flex h-full flex-col items-center justify-center bg-black/60 p-6 text-center text-xs">
      <div className="os-brackets border border-[var(--os-border)] bg-[var(--os-panel)] p-6 shadow-neon">
        <Lock className="mx-auto mb-3 h-7 w-7 text-[var(--os-accent)] opacity-85" />
        <div className="text-sm font-bold tracking-[0.2em] text-[var(--os-accent)]">
          [{meta.label}] // PHASE {meta.phaseReady} MODULE
        </div>
        <p className="mt-2 max-w-sm leading-relaxed opacity-80">
          {meta.description}. This subsystem is scheduled for{' '}
          <strong className="text-[var(--os-accent)]">Phase {meta.phaseReady}</strong>{' '}
          implementation after Phase 1 OS verification.
        </p>
      </div>
    </div>
  );
}
