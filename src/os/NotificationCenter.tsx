import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, Bell, CheckCircle2, Info, X } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import type { NotificationItem } from '../types/game';

function levelStyles(level: NotificationItem['level']) {
  switch (level) {
    case 'success':
      return {
        border: 'border-[var(--os-accent)]',
        badge: 'text-[var(--os-accent)]',
        Icon: CheckCircle2,
      };
    case 'warning':
      return {
        border: 'border-amber-400',
        badge: 'text-amber-300',
        Icon: AlertTriangle,
      };
    case 'danger':
      return {
        border: 'border-rose-500',
        badge: 'text-rose-400',
        Icon: AlertTriangle,
      };
    default:
      return {
        border: 'border-cyan-400/70',
        badge: 'text-cyan-300',
        Icon: Info,
      };
  }
}

export function NotificationCenter() {
  const activeToasts = useGameStore((s) => s.activeToasts);
  const notifications = useGameStore((s) => s.notifications);
  const drawerOpen = useGameStore((s) => s.notificationDrawerOpen);
  const reducedMotion = useGameStore((s) => s.settings.reducedMotion);

  const dismissToast = useGameStore((s) => s.dismissToast);
  const openWindow = useGameStore((s) => s.openWindow);
  const toggleDrawer = useGameStore((s) => s.toggleNotificationDrawer);
  const markAllRead = useGameStore((s) => s.markAllNotificationsRead);
  const clearAll = useGameStore((s) => s.clearNotifications);

  return (
    <>
      {/* Bottom-right live Toast Stack (hidden while Notification Drawer is open) */}
      {!drawerOpen && (
        <div className="pointer-events-none fixed bottom-12 right-3 z-50 flex w-80 flex-col gap-2">
          <AnimatePresence>
            {activeToasts.map((toast) => {
              const { border, badge, Icon } = levelStyles(toast.level);
              return (
                <motion.div
                  key={toast.id}
                  initial={reducedMotion ? false : { opacity: 0, x: 24 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={reducedMotion ? undefined : { opacity: 0, x: 24 }}
                  transition={{ duration: 0.18 }}
                  className={`pointer-events-auto border ${border} bg-[var(--os-panel)]/95 p-3 text-xs shadow-neon`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (toast.appTarget) openWindow(toast.appTarget);
                        dismissToast(toast.id);
                      }}
                      className="flex flex-1 items-start gap-2 text-left"
                    >
                      <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${badge}`} />
                      <div>
                        <div className={`font-bold tracking-wider ${badge}`}>{toast.title}</div>
                        <p className="mt-0.5 text-[11px] leading-snug opacity-85">
                          {toast.message}
                        </p>
                      </div>
                    </button>
                    <button
                      type="button"
                      aria-label="Dismiss notification"
                      onClick={() => dismissToast(toast.id)}
                      className="opacity-60 hover:opacity-100"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}

      {/* Notification Center Drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <motion.aside
            initial={reducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reducedMotion ? undefined : { opacity: 0, y: 12 }}
            transition={{ duration: 0.16 }}
            className="fixed bottom-12 right-3 z-50 flex max-h-[380px] w-80 flex-col border border-[var(--os-border)] bg-[var(--os-surface)]/98 shadow-neon-strong"
          >
            <div className="flex items-center justify-between border-b border-[var(--os-border)] px-3 py-2 text-[11px]">
              <div className="flex items-center gap-1.5 font-bold tracking-wider text-[var(--os-accent)]">
                <Bell className="h-3.5 w-3.5" />
                SYSTEM LOG ({notifications.length})
              </div>
              <div className="flex items-center gap-2 text-[10px]">
                <button
                  type="button"
                  onClick={markAllRead}
                  className="opacity-75 hover:text-[var(--os-accent)] hover:opacity-100"
                >
                  READ ALL
                </button>
                <button
                  type="button"
                  onClick={clearAll}
                  className="opacity-75 hover:text-rose-400 hover:opacity-100"
                >
                  CLEAR
                </button>
                <button
                  type="button"
                  aria-label="Close notification center"
                  onClick={() => toggleDrawer(false)}
                  className="opacity-75 hover:opacity-100"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="flex-1 space-y-1.5 overflow-y-auto p-2.5 text-xs">
              {notifications.length === 0 ? (
                <div className="py-8 text-center text-[11px] opacity-55">
                  No system events logged.
                </div>
              ) : (
                notifications.map((n) => {
                  const { border, badge } = levelStyles(n.level);
                  return (
                    <div
                      key={n.id}
                      onClick={() => {
                        if (n.appTarget) {
                          openWindow(n.appTarget);
                          toggleDrawer(false);
                        }
                      }}
                      className={`cursor-pointer border-l-2 ${border} bg-black/45 p-2 transition hover:bg-black/70 ${
                        n.read ? 'opacity-65' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between text-[10px]">
                        <span className={`font-bold ${badge}`}>{n.title}</span>
                        <span className="opacity-50">{n.timestamp}</span>
                      </div>
                      <p className="mt-0.5 text-[11px] opacity-85">{n.message}</p>
                    </div>
                  );
                })
              )}
            </div>
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
}
