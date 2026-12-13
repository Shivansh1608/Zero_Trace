import { useState } from 'react';
import { FileText, FolderOpen, Lock, Unlock } from 'lucide-react';
import { getFileDefinition } from '../engine/networkGenerator';
import { useGameStore } from '../store/useGameStore';

export function FileManager() {
  const downloadedFileIds = useGameStore((s) => s.downloadedFileIds);
  const decryptedFileIds = useGameStore((s) => s.decryptedFileIds);
  const runCommand = useGameStore((s) => s.runCommand);

  const [selectedId, setSelectedId] = useState<string>(downloadedFileIds[0] ?? '');

  const files = downloadedFileIds
    .map((id) => getFileDefinition(id))
    .filter((f): f is NonNullable<typeof f> => Boolean(f));

  const selected = files.find((f) => f.id === selectedId) ?? files[0];
  const isDecrypted = selected
    ? !selected.encrypted || decryptedFileIds.includes(selected.id)
    : false;

  return (
    <div className="flex h-full flex-col bg-black/60 text-xs">
      <div className="flex items-center justify-between border-b border-[var(--os-border)] bg-[var(--os-panel)] px-3 py-2">
        <div className="flex items-center gap-2 font-bold tracking-wider text-[var(--os-accent)]">
          <FolderOpen className="h-4 w-4" />
          EXFILTRATED DATA VAULT (~/downloads)
        </div>
        <span className="text-[10px] opacity-70">{files.length} FILES</span>
      </div>

      {files.length === 0 ? (
        <div className="m-auto p-6 text-center text-[11px] opacity-65">
          No exfiltrated files yet. Connect to a target node in Terminal and run{' '}
          <code className="text-[var(--os-accent)]">download &lt;filename&gt;</code>.
        </div>
      ) : (
        <div className="flex min-h-0 flex-1">
          <div className="w-52 shrink-0 overflow-y-auto border-r border-[var(--os-border)] bg-black/40">
            {files.map((file) => {
              const dec = !file.encrypted || decryptedFileIds.includes(file.id);
              return (
                <button
                  key={file.id}
                  type="button"
                  onClick={() => setSelectedId(file.id)}
                  className={`flex w-full items-center justify-between border-b border-[var(--os-border)]/40 px-3 py-2.5 text-left text-[11px] transition ${
                    selected?.id === file.id
                      ? 'bg-[var(--os-accent)]/15 text-[var(--os-accent)]'
                      : 'hover:bg-white/5'
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-1.5 truncate">
                    <FileText className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{file.filename}</span>
                  </span>
                  {file.encrypted && !dec && (
                    <Lock className="h-3 w-3 shrink-0 text-amber-300" />
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex min-w-0 flex-1 flex-col overflow-y-auto p-4">
            {selected && (
              <>
                <div className="flex items-center justify-between border-b border-[var(--os-border)] pb-2">
                  <div>
                    <div className="font-bold text-[var(--os-accent)]">{selected.filename}</div>
                    <div className="text-[10px] opacity-65">{selected.sizeKb} KB</div>
                  </div>
                  {selected.encrypted && !isDecrypted ? (
                    <button
                      type="button"
                      onClick={() => runCommand(`decrypt ${selected.filename}`)}
                      className="flex items-center gap-1 border border-amber-400 bg-amber-400/15 px-2.5 py-1 text-[10px] font-bold text-amber-300 hover:bg-amber-400 hover:text-black"
                    >
                      <Unlock className="h-3 w-3" /> DECRYPT NOW
                    </button>
                  ) : (
                    <span className="border border-emerald-400/50 px-2 py-0.5 text-[10px] text-emerald-300">
                      PLAINTEXT
                    </span>
                  )}
                </div>

                <pre className="mt-3 whitespace-pre-wrap break-words font-mono text-[11px] leading-relaxed">
                  {isDecrypted
                    ? selected.content
                    : (selected.encryptedContent ?? selected.content)}
                </pre>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
