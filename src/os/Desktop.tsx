import { useEffect, type ReactNode } from 'react';
import {
  Briefcase,
  FolderOpen,
  Mail,
  Network,
  Settings as SettingsIcon,
  ShoppingBag,
  Terminal as TerminalIcon,
  Wallet as WalletIcon,
} from 'lucide-react';
import { EncryptedBroadcast } from '../components/EncryptedBroadcast';
import { EndingModal } from '../components/EndingModal';
import { TutorialOverlay } from '../components/TutorialOverlay';
import { PuzzleModal } from '../engine/puzzles/PuzzleModal';
import { DESKTOP_APPS, type DesktopAppMeta } from '../store/appRegistry';
import { useGameStore } from '../store/useGameStore';
import type { AppId } from '../types/game';
import { HelpOverlay } from './HelpOverlay';
import { NotificationCenter } from './NotificationCenter';
import { Taskbar } from './Taskbar';
import { TopBar } from './TopBar';
import { TraceAlertOverlay } from './TraceAlertOverlay';
import { WindowManager } from './WindowManager';

const APP_ICONS: Record<AppId, ReactNode> = {
  terminal: <TerminalIcon className="h-6 w-6" />,
  netmap: <Network className="h-6 w-6" />,
  mailbox: <Mail className="h-6 w-6" />,
  missions: <Briefcase className="h-6 w-6" />,
  files: <FolderOpen className="h-6 w-6" />,
  shop: <ShoppingBag className="h-6 w-6" />,
  wallet: <WalletIcon className="h-6 w-6" />,
  settings: <SettingsIcon className="h-6 w-6" />,
};

const GROUPS: Array<DesktopAppMeta['group']> = ['CORE', 'OPS', 'SYSTEM', 'UTILITY'];

export function Desktop() {
  const openWindow = useGameStore((s) => s.openWindow);
  const mailbox = useGameStore((s) => s.mailbox);
  const tickGameLoop = useGameStore((s) => s.tickGameLoop);
  const setHelpOverlayOpen = useGameStore((s) => s.setHelpOverlayOpen);
  const helpOverlayOpen = useGameStore((s) => s.helpOverlayOpen);
  const unreadMailCount = mailbox.filter((m) => !m.read).length;

  // Game loop tick (250ms resolution for smooth trace & timers)
  useEffect(() => {
    const intervalId = window.setInterval(() => {
      tickGameLoop(0.25);
    }, 250);
    return () => window.clearInterval(intervalId);
  }, [tickGameLoop]);

  // F1 Help Shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F1') {
        e.preventDefault();
        setHelpOverlayOpen(!helpOverlayOpen);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [helpOverlayOpen, setHelpOverlayOpen]);

  return (
    <div className="relative flex h-full w-full flex-col overflow-hidden bg-[var(--os-bg)]">
      <TopBar />

      {/* Main Workspace */}
      <main className="relative min-h-0 flex-1 overflow-hidden">
        {/* Atmospheric Cyber Wallpaper */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              'radial-gradient(circle at 68% 44%, var(--os-accent-glow) 0%, transparent 46%), linear-gradient(to right, rgba(255,255,255,0.025) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.025) 1px, transparent 1px)',
            backgroundSize: '100% 100%, 40px 40px, 40px 40px',
          }}
        />

        {/* Subtle geometric cyber emblem watermark */}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-end pr-16 opacity-[0.07]">
          <svg
            viewBox="0 0 320 320"
            className="h-[340px] w-[340px] text-[var(--os-accent)]"
            fill="none"
            stroke="currentColor"
          >
            <circle cx="160" cy="160" r="136" strokeWidth="1.5" strokeDasharray="6 6" />
            <circle cx="160" cy="160" r="96" strokeWidth="1" />
            <polygon points="160,34 270,98 270,222 160,286 50,222 50,98" strokeWidth="1.2" />
            <line x1="160" y1="16" x2="160" y2="304" strokeWidth="0.8" />
            <line x1="16" y1="160" x2="304" y2="160" strokeWidth="0.8" />
          </svg>
        </div>

        {/* Categorized Desktop Icons */}
        <div className="relative z-10 flex h-full flex-col flex-wrap content-start gap-5 p-5">
          {GROUPS.map((group) => {
            const items = DESKTOP_APPS.filter((a) => a.group === group);
            return (
              <div key={group} className="space-y-2">
                <div className="text-[10px] font-semibold tracking-[0.22em] text-[var(--os-accent)] opacity-75">
                  [ {group} ]
                </div>
                <div className="flex flex-wrap gap-3">
                  {items.map((app) => {
                    const showUnread = app.id === 'mailbox' && unreadMailCount > 0;
                    return (
                      <button
                        key={app.id}
                        type="button"
                        onClick={() => openWindow(app.id)}
                        title={app.description}
                        className="os-brackets group relative flex h-[78px] w-[78px] flex-col items-center justify-center gap-1.5 border border-[var(--os-border)]/70 bg-[var(--os-surface)]/75 p-2 text-[var(--os-accent)] transition hover:border-[var(--os-accent)] hover:bg-[var(--os-accent)]/12 hover:shadow-neon focus:outline-none focus:ring-1 focus:ring-[var(--os-accent)]"
                      >
                        {showUnread && (
                          <span className="absolute right-1.5 top-1.5 bg-[var(--os-accent)] px-1 text-[9px] font-bold text-black shadow-neon">
                            {unreadMailCount}
                          </span>
                        )}
                        <div className="transition-transform group-hover:scale-105">
                          {APP_ICONS[app.id]}
                        </div>
                        <span className="text-[9px] font-semibold tracking-wider text-[var(--os-text)] group-hover:text-[var(--os-accent)]">
                          {app.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Draggable / Resizable Application Windows */}
        <WindowManager />
      </main>

      <Taskbar />
      <NotificationCenter />
      <TutorialOverlay />
      <TraceAlertOverlay />
      <PuzzleModal />
      <HelpOverlay />
      <EndingModal />
      <EncryptedBroadcast />
    </div>
  );
}
