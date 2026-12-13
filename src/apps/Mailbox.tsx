import { useEffect, useState } from 'react';
import { Lock, Mail, MailOpen, Radio } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';

export function Mailbox() {
  const mailbox = useGameStore((s) => s.mailbox);
  const markMailRead = useGameStore((s) => s.markMailRead);
  const triggerBroadcast = useGameStore((s) => s.triggerBroadcast);
  const openWindow = useGameStore((s) => s.openWindow);

  const [selectedId, setSelectedId] = useState<string>(mailbox[0]?.id ?? '');
  const selected = mailbox.find((m) => m.id === selectedId) ?? mailbox[0];

  useEffect(() => {
    if (selected && !selected.read) {
      markMailRead(selected.id);
    }
  }, [selected, markMailRead]);

  const unreadCount = mailbox.filter((m) => !m.read).length;

  return (
    <div className="flex h-full flex-col bg-black/55 text-xs">
      {/* Header strip */}
      <div className="flex items-center justify-between border-b border-[var(--os-border)] bg-[var(--os-panel)] px-3 py-2">
        <div className="flex items-center gap-2">
          <Mail className="h-4 w-4 text-[var(--os-accent)]" />
          <span className="font-bold tracking-wider text-[var(--os-accent)]">
            ZERO_MAIL RELAY
          </span>
          <span className="border border-[var(--os-border)] px-1.5 py-0.5 text-[10px]">
            {unreadCount} UNREAD
          </span>
        </div>
        <span className="text-[10px] opacity-65">PGP TUNNEL: ACTIVE</span>
      </div>

      {/* Split pane */}
      <div className="flex min-h-0 flex-1">
        {/* Left message list */}
        <div className="w-60 shrink-0 overflow-y-auto border-r border-[var(--os-border)] bg-black/40">
          {mailbox.map((msg) => {
            const isSelected = selected?.id === msg.id;
            return (
              <button
                key={msg.id}
                type="button"
                onClick={() => {
                  setSelectedId(msg.id);
                  if (!msg.read) markMailRead(msg.id);
                }}
                className={`w-full border-b border-[var(--os-border)]/50 p-3 text-left transition ${
                  isSelected
                    ? 'bg-[var(--os-accent)]/15 text-[var(--os-accent)]'
                    : 'hover:bg-white/5'
                }`}
              >
                <div className="flex items-center justify-between text-[10px]">
                  <span className="flex items-center gap-1 font-bold tracking-wider">
                    {!msg.read ? (
                      <span className="inline-block h-1.5 w-1.5 rounded-full bg-[var(--os-accent)] shadow-neon" />
                    ) : (
                      <MailOpen className="h-3 w-3 opacity-50" />
                    )}
                    {msg.sender}
                  </span>
                  <span className="opacity-55">{msg.timestamp}</span>
                </div>
                <div className="mt-1 truncate text-[11px] font-medium">
                  {msg.subject}
                </div>
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {msg.tags.map((tag) => (
                    <span
                      key={tag}
                      className="border border-[var(--os-border)]/60 px-1 text-[9px] opacity-75"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </button>
            );
          })}
        </div>

        {/* Right message body */}
        <div className="flex min-w-0 flex-1 flex-col overflow-y-auto p-4">
          {selected ? (
            <>
              <div className="border-b border-[var(--os-border)] pb-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-bold text-[var(--os-accent)]">
                    {selected.subject}
                  </h2>
                  {selected.encrypted && (
                    <span className="flex shrink-0 items-center gap-1 border border-amber-400/60 px-2 py-0.5 text-[10px] text-amber-300">
                      <Lock className="h-3 w-3" /> DECRYPTED
                    </span>
                  )}
                </div>
                <div className="mt-1 flex items-center justify-between text-[10px] opacity-70">
                  <span>
                    FROM: <strong className="text-[var(--os-text)]">{selected.sender}</strong> [
                    {selected.senderTag}]
                  </span>
                  <span>RECEIVED: {selected.timestamp}</span>
                </div>
              </div>

              <div className="mt-4 whitespace-pre-wrap leading-relaxed text-[var(--os-text)]/90">
                {selected.body}
              </div>

              <div className="mt-6 flex flex-wrap gap-2 border-t border-[var(--os-border)]/60 pt-4">
                {selected.isBroadcast && selected.broadcastLines && (
                  <button
                    type="button"
                    onClick={() =>
                      triggerBroadcast({
                        id: selected.id,
                        sender: selected.sender,
                        lines: selected.broadcastLines ?? [],
                      })
                    }
                    className="flex items-center gap-1.5 border border-[var(--os-border)] bg-black/50 px-3 py-1.5 text-[11px] transition hover:border-[var(--os-accent)] hover:text-[var(--os-accent)]"
                  >
                    <Radio className="h-3.5 w-3.5" /> REPLAY ENCRYPTED BROADCAST
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => openWindow('missions')}
                  className="border border-[var(--os-accent)] bg-[var(--os-accent)]/15 px-3 py-1.5 text-[11px] font-semibold text-[var(--os-accent)] transition hover:bg-[var(--os-accent)] hover:text-black"
                >
                  OPEN MISSION BOARD &rarr;
                </button>
              </div>
            </>
          ) : (
            <div className="m-auto opacity-55">Select a transmission to read.</div>
          )}
        </div>
      </div>
    </div>
  );
}
