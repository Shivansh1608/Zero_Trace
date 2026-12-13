import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { soundManager } from '../audio/soundManager';
import { getAutocompleteSuggestions } from '../engine/commandParser';
import { getFileDefinition } from '../engine/networkGenerator';
import { useGameStore } from '../store/useGameStore';
import type { TerminalTone } from '../types/game';

const TONE_CLASS: Record<TerminalTone, string> = {
  default: 'text-[var(--os-text)]',
  accent: 'text-[var(--os-accent)] font-semibold',
  info: 'text-cyan-300',
  success: 'text-emerald-300',
  warn: 'text-amber-300',
  error: 'text-rose-400',
  dim: 'text-[var(--os-text)]/60',
};

export function Terminal() {
  const player = useGameStore((s) => s.player);
  const lines = useGameStore((s) => s.terminalLines);
  const history = useGameStore((s) => s.terminalHistory);
  const cwd = useGameStore((s) => s.terminalCwd);
  const network = useGameStore((s) => s.runtimeNetwork);
  const downloadedFileIds = useGameStore((s) => s.downloadedFileIds);
  const runCommand = useGameStore((s) => s.runCommand);
  const appendTerminalLines = useGameStore((s) => s.appendTerminalLines);

  const [input, setInput] = useState('');
  const [historyIdx, setHistoryIdx] = useState(-1);

  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [lines]);

  const connectedNode =
    network?.connectedNodeId && network.nodes[network.connectedNodeId]
      ? network.nodes[network.connectedNodeId]
      : null;

  const promptLabel = connectedNode
    ? `${player.handle.toLowerCase()}@${connectedNode.name}:~$`
    : `${player.handle.toLowerCase()}@zero_os:${cwd}$`;

  const submit = () => {
    if (!input.trim()) return;
    runCommand(input);
    setInput('');
    setHistoryIdx(-1);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      submit();
      return;
    }

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (history.length === 0) return;
      const nextIdx = Math.min(history.length - 1, historyIdx + 1);
      setHistoryIdx(nextIdx);
      setInput(history[nextIdx] ?? '');
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIdx <= 0) {
        setHistoryIdx(-1);
        setInput('');
        return;
      }
      const nextIdx = historyIdx - 1;
      setHistoryIdx(nextIdx);
      setInput(history[nextIdx] ?? '');
      return;
    }

    if (e.key === 'Tab') {
      e.preventDefault();
      const nodeList = network ? Object.values(network.nodes) : [];
      const filenameIds =
        cwd === 'remote' && connectedNode ? connectedNode.fileIds : downloadedFileIds;
      const filenames = filenameIds
        .map((id) => getFileDefinition(id)?.filename)
        .filter((f): f is string => Boolean(f));

      const suggestions = getAutocompleteSuggestions(input, {
        nodeNames: nodeList.map((n) => n.name),
        nodeIps: nodeList.map((n) => n.ip),
        filenames,
      });

      if (suggestions.length === 1) {
        const parts = input.trimStart().split(/\s+/);
        if (parts.length <= 1 && !/\s$/.test(input)) {
          setInput(`${suggestions[0]} `);
        } else {
          const base = /\s$/.test(input)
            ? input
            : input.replace(/\S+$/, '');
          setInput(`${base}${suggestions[0]} `);
        }
      } else if (suggestions.length > 1) {
        appendTerminalLines([
          { text: `suggestions: ${suggestions.join('  ')}`, tone: 'dim' },
        ]);
      }
      return;
    }

    if (e.key.length === 1) {
      soundManager.play('key');
    }
  };

  return (
    <div
      onClick={() => inputRef.current?.focus()}
      className="flex h-full flex-col bg-[#04070a]/95 font-mono text-xs"
    >
      {/* Quick command bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--os-border)] bg-[var(--os-panel)] px-3 py-1.5 text-[10px]">
        <div className="flex flex-wrap gap-1.5">
          {['help', 'scan', 'ls', 'status', 'tools'].map((cmd) => (
            <button
              key={cmd}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                runCommand(cmd);
              }}
              className="border border-[var(--os-border)] bg-black/50 px-2 py-0.5 uppercase hover:border-[var(--os-accent)] hover:text-[var(--os-accent)]"
            >
              {cmd}
            </button>
          ))}
        </div>
        <span className="opacity-65">TAB: autocomplete &bull; ↑/↓: history</span>
      </div>

      {/* Scrollback log */}
      <div
        ref={scrollRef}
        className="min-h-0 flex-1 space-y-1 overflow-y-auto p-3 leading-relaxed"
      >
        {lines.map((line) => (
          <div key={line.id} className={`whitespace-pre-wrap break-words ${TONE_CLASS[line.tone]}`}>
            {line.text}
          </div>
        ))}
      </div>

      {/* Prompt input */}
      <div className="flex items-center gap-2 border-t border-[var(--os-border)] bg-black/75 px-3 py-2">
        <span className="shrink-0 font-semibold text-[var(--os-accent)]">{promptLabel}</span>
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="enter command..."
          autoFocus
          spellCheck={false}
          autoComplete="off"
          className="min-w-0 flex-1 bg-transparent text-[var(--os-text)] outline-none placeholder:opacity-40"
        />
        <button
          type="button"
          onClick={submit}
          className="border border-[var(--os-border)] px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-[var(--os-accent)] hover:border-[var(--os-accent)] hover:bg-[var(--os-accent)]/15"
        >
          EXEC
        </button>
      </div>
    </div>
  );
}
