import { BootScreen } from './os/BootScreen';
import { Desktop } from './os/Desktop';
import { LoginScreen } from './os/LoginScreen';
import { useGameStore } from './store/useGameStore';

export function App() {
  const osPhase = useGameStore((s) => s.osPhase);
  const settings = useGameStore((s) => s.settings);

  const fontScaleClass =
    settings.fontSize === 'sm'
      ? 'text-[12px]'
      : settings.fontSize === 'lg'
        ? 'text-[15px]'
        : 'text-[13px]';

  return (
    <div
      data-theme={settings.theme}
      className={`relative h-screen w-screen overflow-hidden bg-[var(--os-bg)] text-[var(--os-text)] ${fontScaleClass} ${
        settings.flickerEnabled && !settings.reducedMotion ? 'crt-flicker' : ''
      }`}
    >
      {osPhase === 'boot' && <BootScreen />}
      {osPhase === 'login' && <LoginScreen />}
      {osPhase === 'desktop' && <Desktop />}

      {/* Subtle CRT Scanlines & Vignette Overlay */}
      {settings.crtEnabled && (
        <div className="crt-scanlines crt-vignette pointer-events-none fixed inset-0 z-[100]" />
      )}
    </div>
  );
}

export default App;
