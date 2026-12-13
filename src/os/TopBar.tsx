import { useState } from 'react';
import { Lock, Radio, Save, Settings as SettingsIcon } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';

export function TopBar() {
  const player = useGameStore((s) => s.player);
  const openWindow = useGameStore((s) => s.openWindow);
  const saveNow = useGameStore((s) => s.saveNow);
  const pushNotification = useGameStore((s) => s.pushNotification);
  const logoutToLogin = useGameStore((s) => s.logoutToLogin);
  const mailbox = useGameStore((s) => s.mailbox);
  const triggerBroadcast = useGameStore((s) => s.triggerBroadcast);

  const [openMenu, setOpenMenu] = useState<'SYSTEM' | 'VIEW' | null>(null);

  const handleSave = () => {
    const ok = saveNow();
    pushNotification({
      title: ok ? 'STATE SAVED' : 'SAVE FAILED',
      message: ok
        ? 'Workstation snapshot written to local encrypted storage.'
        : 'Could not write to localStorage.',
      level: ok ? 'success' : 'danger',
    });
    setOpenMenu(null);
  };

  const handleReplayBroadcast = () => {
    const intro = mailbox.find((m) => m.isBroadcast && m.broadcastLines);
    if (intro?.broadcastLines) {
      triggerBroadcast({
        id: intro.id,
        sender: intro.sender,
        lines: intro.broadcastLines,
      });
    }
    setOpenMenu(null);
  };

  return (
    <header className="relative z-40 flex h-8 w-full items-center justify-between border-b border-[var(--os-border)] bg-[var(--os-surface)]/95 px-3 text-[11px] tracking-wider">
      {/* Left menu items */}
      <div className="flex items-center gap-1">
        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenMenu(openMenu === 'SYSTEM' ? null : 'SYSTEM')}
            className="px-2 py-1 uppercase transition hover:bg-[var(--os-accent)]/15 hover:text-[var(--os-accent)]"
          >
            SYSTEM
          </button>
          {openMenu === 'SYSTEM' && (
            <div className="absolute left-0 top-full z-50 mt-0.5 w-48 border border-[var(--os-border)] bg-[var(--os-panel)] py-1 shadow-neon">
              <button
                type="button"
                onClick={handleSave}
                className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-[var(--os-accent)]/15 hover:text-[var(--os-accent)]"
              >
                <Save className="h-3.5 w-3.5" /> Save Snapshot
              </button>
              <button
                type="button"
                onClick={() => {
                  openWindow('settings');
                  setOpenMenu(null);
                }}
                className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-[var(--os-accent)]/15 hover:text-[var(--os-accent)]"
              >
                <SettingsIcon className="h-3.5 w-3.5" /> OS Settings
              </button>
              <button
                type="button"
                onClick={() => {
                  setOpenMenu(null);
                  logoutToLogin();
                }}
                className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-amber-300 hover:bg-amber-500/15"
              >
                <Lock className="h-3.5 w-3.5" /> Lock Session
              </button>
            </div>
          )}
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenMenu(openMenu === 'VIEW' ? null : 'VIEW')}
            className="px-2 py-1 uppercase transition hover:bg-[var(--os-accent)]/15 hover:text-[var(--os-accent)]"
          >
            COMMS
          </button>
          {openMenu === 'VIEW' && (
            <div className="absolute left-0 top-full z-50 mt-0.5 w-52 border border-[var(--os-border)] bg-[var(--os-panel)] py-1 shadow-neon">
              <button
                type="button"
                onClick={() => {
                  openWindow('mailbox');
                  setOpenMenu(null);
                }}
                className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-[var(--os-accent)]/15 hover:text-[var(--os-accent)]"
              >
                Open Mailbox
              </button>
              <button
                type="button"
                onClick={handleReplayBroadcast}
                className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-[var(--os-accent)]/15 hover:text-[var(--os-accent)]"
              >
                <Radio className="h-3.5 w-3.5" /> Replay GHOST Broadcast
              </button>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => openWindow('terminal')}
          className="px-2 py-1 uppercase transition hover:bg-[var(--os-accent)]/15 hover:text-[var(--os-accent)]"
        >
          SHELL
        </button>
        <button
          type="button"
          onClick={() => openWindow('netmap')}
          className="px-2 py-1 uppercase transition hover:bg-[var(--os-accent)]/15 hover:text-[var(--os-accent)]"
        >
          NETMAP
        </button>
        <button
          type="button"
          onClick={() => useGameStore.getState().setHelpOverlayOpen(true)}
          className="px-2 py-1 uppercase transition hover:bg-[var(--os-accent)]/15 hover:text-[var(--os-accent)]"
        >
          HELP [F1]
        </button>
      </div>

      {/* Center OS Badge */}
      <div className="hidden items-center gap-2 border border-[var(--os-border)] bg-black/50 px-3 py-0.5 sm:flex">
        <span className="h-1.5 w-1.5 rounded-full bg-[var(--os-accent)] shadow-neon" />
        <span className="font-bold tracking-[0.18em] text-[var(--os-accent)]">
          ZERO_OS v1.0
        </span>
        <span className="opacity-45">//</span>
        <span className="opacity-85">{player.handle}</span>
      </div>

      {/* Right quick status */}
      <div className="flex items-center gap-3">
        <span className="hidden text-[10px] opacity-75 md:inline">
          LVL {player.level} &bull; ₵{player.credits}
        </span>
        <button
          type="button"
          onClick={logoutToLogin}
          title="Lock workstation"
          className="border border-[var(--os-border)] px-2 py-0.5 text-[10px] uppercase transition hover:border-[var(--os-accent)] hover:text-[var(--os-accent)]"
        >
          LOCK
        </button>
      </div>
    </header>
  );
}
