import { useState } from 'react';
import { Download, Monitor, RotateCcw, Save, Upload, Volume2 } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import type { FontSizeSetting, ThemeAccent } from '../types/game';

const THEMES: Array<{ id: ThemeAccent; label: string; swatch: string }> = [
  { id: 'green', label: 'PHOSPHOR GREEN', swatch: 'bg-[#22ff88]' },
  { id: 'magenta', label: 'NEON MAGENTA', swatch: 'bg-[#f43fff]' },
  { id: 'cyan', label: 'ICE CYAN', swatch: 'bg-[#22d3ee]' },
];

export function Settings() {
  const settings = useGameStore((s) => s.settings);
  const updateSettings = useGameStore((s) => s.updateSettings);
  const saveNow = useGameStore((s) => s.saveNow);
  const exportSaveJson = useGameStore((s) => s.exportSaveJson);
  const importSaveJson = useGameStore((s) => s.importSaveJson);
  const resetAllProgress = useGameStore((s) => s.resetAllProgress);
  const pushNotification = useGameStore((s) => s.pushNotification);

  const [confirmReset, setConfirmReset] = useState(false);

  const handleExport = () => {
    const json = exportSaveJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'zero_trace_save.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="h-full space-y-5 overflow-y-auto bg-black/55 p-4 text-xs">
      {/* Display & Theme */}
      <section className="border border-[var(--os-border)] bg-[var(--os-panel)]/70 p-3.5">
        <div className="mb-3 flex items-center gap-2 font-bold tracking-wider text-[var(--os-accent)]">
          <Monitor className="h-4 w-4" />
          DISPLAY &amp; CRT OPTICS
        </div>

        <div className="space-y-3">
          <div>
            <div className="mb-1.5 text-[10px] uppercase tracking-wider opacity-75">
              Workstation Accent Theme
            </div>
            <div className="grid grid-cols-3 gap-2">
              {THEMES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => updateSettings({ theme: t.id })}
                  className={`flex items-center gap-2 border px-2.5 py-2 text-[10px] font-semibold transition ${
                    settings.theme === t.id
                      ? 'border-[var(--os-accent)] bg-[var(--os-accent)]/15 text-[var(--os-accent)]'
                      : 'border-[var(--os-border)] bg-black/40 opacity-75 hover:opacity-100'
                  }`}
                >
                  <span className={`h-2.5 w-2.5 ${t.swatch}`} />
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <label className="flex cursor-pointer items-center justify-between border border-[var(--os-border)]/70 bg-black/40 px-3 py-2">
              <span>CRT Scanlines</span>
              <input
                type="checkbox"
                checked={settings.crtEnabled}
                onChange={(e) => updateSettings({ crtEnabled: e.target.checked })}
                className="accent-[var(--os-accent)]"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between border border-[var(--os-border)]/70 bg-black/40 px-3 py-2">
              <span>Screen Flicker</span>
              <input
                type="checkbox"
                checked={settings.flickerEnabled}
                onChange={(e) => updateSettings({ flickerEnabled: e.target.checked })}
                className="accent-[var(--os-accent)]"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between border border-[var(--os-border)]/70 bg-black/40 px-3 py-2">
              <span>Reduce Motion</span>
              <input
                type="checkbox"
                checked={settings.reducedMotion}
                onChange={(e) => updateSettings({ reducedMotion: e.target.checked })}
                className="accent-[var(--os-accent)]"
              />
            </label>

            <div className="flex items-center justify-between border border-[var(--os-border)]/70 bg-black/40 px-3 py-2">
              <span>Font Scale</span>
              <div className="flex gap-1">
                {(['sm', 'md', 'lg'] as FontSizeSetting[]).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => updateSettings({ fontSize: sz })}
                    className={`border px-1.5 py-0.5 text-[10px] uppercase ${
                      settings.fontSize === sz
                        ? 'border-[var(--os-accent)] bg-[var(--os-accent)]/20 text-[var(--os-accent)]'
                        : 'border-[var(--os-border)] opacity-65'
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Audio */}
      <section className="border border-[var(--os-border)] bg-[var(--os-panel)]/70 p-3.5">
        <div className="mb-3 flex items-center gap-2 font-bold tracking-wider text-[var(--os-accent)]">
          <Volume2 className="h-4 w-4" />
          AUDIO LEVELS (WEBAUDIO SYNTH)
        </div>
        <div className="space-y-2.5">
          {[
            { key: 'masterVolume' as const, label: 'Master Volume' },
            { key: 'sfxVolume' as const, label: 'SFX / Keystrokes' },
            { key: 'ambientVolume' as const, label: 'Ambient Hum' },
          ].map((ctrl) => (
            <div key={ctrl.key} className="flex items-center gap-3">
              <span className="w-32 opacity-80">{ctrl.label}</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings[ctrl.key]}
                onChange={(e) =>
                  updateSettings({ [ctrl.key]: Number(e.target.value) })
                }
                className="flex-1 accent-[var(--os-accent)]"
              />
              <span className="w-10 text-right">
                {Math.round(settings[ctrl.key] * 100)}%
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Save / Reset */}
      <section className="border border-[var(--os-border)] bg-[var(--os-panel)]/70 p-3.5">
        <div className="mb-3 font-bold tracking-wider text-[var(--os-accent)]">
          LOCAL PROFILE &amp; STORAGE
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              const ok = saveNow();
              pushNotification({
                title: ok ? 'SNAPSHOT SAVED' : 'SAVE ERROR',
                message: ok
                  ? 'Workstation progress persisted to localStorage.'
                  : 'Unable to access localStorage.',
                level: ok ? 'success' : 'danger',
              });
            }}
            className="flex items-center gap-1.5 border border-[var(--os-accent)] bg-[var(--os-accent)]/15 px-3 py-1.5 font-semibold text-[var(--os-accent)] hover:bg-[var(--os-accent)] hover:text-black"
          >
            <Save className="h-3.5 w-3.5" /> SAVE NOW
          </button>

          <button
            type="button"
            onClick={handleExport}
            className="flex items-center gap-1.5 border border-[var(--os-border)] bg-black/45 px-3 py-1.5 hover:border-[var(--os-accent)] hover:text-[var(--os-accent)]"
          >
            <Download className="h-3.5 w-3.5" /> EXPORT JSON
          </button>

          <label className="flex cursor-pointer items-center gap-1.5 border border-[var(--os-border)] bg-black/45 px-3 py-1.5 hover:border-[var(--os-accent)] hover:text-[var(--os-accent)]">
            <Upload className="h-3.5 w-3.5" /> IMPORT JSON
            <input
              type="file"
              accept="application/json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                void file.text().then((txt) => {
                  const ok = importSaveJson(txt);
                  pushNotification({
                    title: ok ? 'SAVE IMPORTED' : 'IMPORT FAILED',
                    message: ok ? 'Snapshot loaded.' : 'Invalid ZERO TRACE save file.',
                    level: ok ? 'success' : 'danger',
                  });
                });
              }}
            />
          </label>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="flex items-center gap-1.5 border border-rose-500/70 px-3 py-1.5 text-rose-400 hover:bg-rose-500/20"
            >
              <RotateCcw className="h-3.5 w-3.5" /> RESET PROFILE
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={resetAllProgress}
                className="border border-rose-500 bg-rose-500 px-3 py-1.5 font-bold text-black"
              >
                CONFIRM FULL WIPE
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="border border-[var(--os-border)] px-2.5 py-1.5"
              >
                CANCEL
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
