import { useEffect, useState } from 'react';
import { Bell, Cpu, ShieldAlert, Wifi } from 'lucide-react';
import { DESKTOP_APPS } from '../store/appRegistry';
import { useGameStore } from '../store/useGameStore';

export function Taskbar() {
  const windows = useGameStore((s) => s.windows);
  const activeWindowId = useGameStore((s) => s.activeWindowId);
  const player = useGameStore((s) => s.player);
  const traceLevel = useGameStore((s) => s.traceLevel);
  const notifications = useGameStore((s) => s.notifications);
  const notificationDrawerOpen = useGameStore((s) => s.notificationDrawerOpen);

  const focusWindow = useGameStore((s) => s.focusWindow);
  const minimizeWindow = useGameStore((s) => s.minimizeWindow);
  const toggleNotificationDrawer = useGameStore((s) => s.toggleNotificationDrawer);

  const [clock, setClock] = useState(() =>
    new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  );

  useEffect(() => {
    const id = window.setInterval(() => {
      setClock(
        new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })
      );
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const openWindows = DESKTOP_APPS.filter((app) => windows[app.id].isOpen);
  const unreadNotifs = notifications.filter((n) => !n.read).length;

  const traceTone =
    traceLevel >= 75
      ? 'border-rose-500 text-rose-400 animate-pulse'
      : traceLevel >= 40
        ? 'border-amber-400 text-amber-300'
        : 'border-[var(--os-border)] text-[var(--os-accent)]';

  return (
    <footer className="relative z-40 flex h-10 w-full items-center justify-between gap-2 border-t border-[var(--os-border)] bg-[var(--os-surface)]/95 px-3 text-[11px]">
      {/* Left: Open Window Pills */}
      <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto">
        {openWindows.length === 0 ? (
          <span className="text-[10px] uppercase tracking-widest opacity-45">
            NO ACTIVE PROCESSES
          </span>
        ) : (
          openWindows.map((app) => {
            const win = windows[app.id];
            const isFocused = activeWindowId === app.id && !win.isMinimized;
            return (
              <button
                key={app.id}
                type="button"
                onClick={() => {
                  if (isFocused) {
                    minimizeWindow(app.id);
                  } else {
                    focusWindow(app.id);
                  }
                }}
                className={`shrink-0 border px-2.5 py-1 text-[10px] font-semibold tracking-wider transition ${
                  isFocused
                    ? 'border-[var(--os-accent)] bg-[var(--os-accent)]/20 text-[var(--os-accent)] shadow-neon'
                    : win.isMinimized
                      ? 'border-[var(--os-border)]/60 bg-black/30 opacity-60 hover:opacity-100'
                      : 'border-[var(--os-border)] bg-black/50 opacity-85 hover:opacity-100'
                }`}
              >
                [{app.shortLabel}]
              </button>
            );
          })
        )}
      </div>

      {/* Center: System Telemetry */}
      <div className="hidden items-center gap-2 lg:flex">
        <div className="flex items-center gap-2 border border-[var(--os-border)] bg-black/55 px-2.5 py-1 text-[10px]">
          <Cpu className="h-3 w-3 text-[var(--os-accent)]" />
          <span>CPU: {player.cpuUsage}%</span>
          <span className="opacity-35">|</span>
          <span>RAM: {player.ramUsage}%</span>
          <span className="opacity-35">|</span>
          <span>DECK MK-{player.cyberdeckTier}</span>
        </div>

        <div
          className={`flex items-center gap-1.5 border bg-black/60 px-2.5 py-1 text-[10px] font-semibold ${traceTone}`}
        >
          <ShieldAlert className="h-3 w-3" />
          <span>TRACE: {traceLevel.toFixed(0)}%</span>
        </div>

        <div className="flex items-center gap-1.5 border border-[var(--os-border)] bg-black/55 px-2.5 py-1 text-[10px] opacity-85">
          <Wifi className="h-3 w-3 text-[var(--os-accent)]" />
          <span>{player.spoofedIp}</span>
        </div>
      </div>

      {/* Right: Notifications & Clock */}
      <div className="flex shrink-0 items-center gap-2">
        <button
          type="button"
          onClick={() => toggleNotificationDrawer()}
          aria-label="Toggle notification center"
          className={`relative flex items-center gap-1.5 border px-2.5 py-1 text-[10px] transition ${
            notificationDrawerOpen
              ? 'border-[var(--os-accent)] bg-[var(--os-accent)]/15 text-[var(--os-accent)]'
              : 'border-[var(--os-border)] bg-black/45 hover:border-[var(--os-accent)]'
          }`}
        >
          <Bell className="h-3.5 w-3.5" />
          {unreadNotifs > 0 && (
            <span className="bg-[var(--os-accent)] px-1 text-[9px] font-bold text-black">
              {unreadNotifs}
            </span>
          )}
        </button>

        <div className="border border-[var(--os-border)] bg-black/60 px-2.5 py-1 font-mono text-[11px] font-semibold tracking-widest text-[var(--os-accent)]">
          {clock}
        </div>
      </div>
    </footer>
  );
}
