import { Rnd } from 'react-rnd';
import { Maximize2, Minimize2, Minus, X } from 'lucide-react';
import { FileManager } from '../apps/FileManager';
import { Mailbox } from '../apps/Mailbox';
import { MissionBoard } from '../apps/MissionBoard';
import { NetworkMap } from '../apps/NetworkMap';
import { Settings } from '../apps/Settings';
import { Terminal } from '../apps/Terminal';
import { UpgradeShop } from '../apps/UpgradeShop';
import { Wallet } from '../apps/Wallet';
import { DESKTOP_APPS } from '../store/appRegistry';
import { useGameStore } from '../store/useGameStore';
import type { AppId } from '../types/game';

function renderAppBody(appId: AppId) {
  switch (appId) {
    case 'terminal':
      return <Terminal />;
    case 'netmap':
      return <NetworkMap />;
    case 'missions':
      return <MissionBoard />;
    case 'files':
      return <FileManager />;
    case 'shop':
      return <UpgradeShop />;
    case 'wallet':
      return <Wallet />;
    case 'mailbox':
      return <Mailbox />;
    case 'settings':
      return <Settings />;
  }
}

export function WindowManager() {
  const windows = useGameStore((s) => s.windows);
  const activeWindowId = useGameStore((s) => s.activeWindowId);
  const focusWindow = useGameStore((s) => s.focusWindow);
  const closeWindow = useGameStore((s) => s.closeWindow);
  const minimizeWindow = useGameStore((s) => s.minimizeWindow);
  const toggleMaximizeWindow = useGameStore((s) => s.toggleMaximizeWindow);
  const updateWindowBounds = useGameStore((s) => s.updateWindowBounds);

  const openApps = DESKTOP_APPS.filter((meta) => {
    const win = windows[meta.id];
    return win.isOpen && !win.isMinimized;
  });

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {openApps.map((meta) => {
        const win = windows[meta.id];
        const isFocused = activeWindowId === meta.id;

        return (
          <Rnd
            key={meta.id}
            size={
              win.isMaximized
                ? { width: '100%', height: '100%' }
                : { width: win.width, height: win.height }
            }
            position={win.isMaximized ? { x: 0, y: 0 } : { x: win.x, y: win.y }}
            minWidth={win.minWidth}
            minHeight={win.minHeight}
            bounds="parent"
            dragHandleClassName="window-drag-handle"
            disableDragging={win.isMaximized}
            enableResizing={!win.isMaximized}
            style={{ zIndex: win.zIndex }}
            onMouseDown={() => focusWindow(meta.id)}
            onDragStop={(_e, d) => {
              updateWindowBounds(meta.id, { x: d.x, y: d.y });
            }}
            onResizeStop={(_e, _dir, ref, _delta, pos) => {
              updateWindowBounds(meta.id, {
                width: ref.offsetWidth,
                height: ref.offsetHeight,
                x: pos.x,
                y: pos.y,
              });
            }}
            className="pointer-events-auto"
          >
            <div
              className={`flex h-full w-full flex-col border bg-[var(--os-surface)]/95 backdrop-blur-sm transition-shadow ${
                isFocused
                  ? 'border-[var(--os-accent)] shadow-neon-strong'
                  : 'border-[var(--os-border)] shadow-lg'
              }`}
            >
              {/* Window Title Bar */}
              <div
                onDoubleClick={() => toggleMaximizeWindow(meta.id)}
                className={`window-drag-handle flex h-8 shrink-0 cursor-move items-center justify-between border-b px-3 text-[11px] ${
                  isFocused
                    ? 'border-[var(--os-accent)]/60 bg-[var(--os-panel)] text-[var(--os-accent)]'
                    : 'border-[var(--os-border)] bg-black/60 text-[var(--os-text)]/75'
                }`}
              >
                <div className="flex items-center gap-2 font-bold tracking-[0.16em]">
                  <span
                    className={`h-1.5 w-1.5 ${
                      isFocused ? 'bg-[var(--os-accent)] shadow-neon' : 'bg-white/30'
                    }`}
                  />
                  [ {win.title} ]
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label={`Minimize ${win.title}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      minimizeWindow(meta.id);
                    }}
                    className="flex h-5 w-5 items-center justify-center border border-transparent hover:border-[var(--os-border)] hover:bg-white/10"
                  >
                    <Minus className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Maximize ${win.title}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleMaximizeWindow(meta.id);
                    }}
                    className="flex h-5 w-5 items-center justify-center border border-transparent hover:border-[var(--os-border)] hover:bg-white/10"
                  >
                    {win.isMaximized ? (
                      <Minimize2 className="h-3 w-3" />
                    ) : (
                      <Maximize2 className="h-3 w-3" />
                    )}
                  </button>
                  <button
                    type="button"
                    aria-label={`Close ${win.title}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      closeWindow(meta.id);
                    }}
                    className="flex h-5 w-5 items-center justify-center border border-transparent text-rose-400 hover:border-rose-500/70 hover:bg-rose-500/20"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Window Content */}
              <div className="min-h-0 flex-1 overflow-hidden">
                {renderAppBody(meta.id)}
              </div>
            </div>
          </Rnd>
        );
      })}
    </div>
  );
}
