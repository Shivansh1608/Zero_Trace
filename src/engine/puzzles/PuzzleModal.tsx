import { useGameStore } from '../../store/useGameStore';
import { CipherDecrypt } from './CipherDecrypt';
import { FirewallBypass } from './FirewallBypass';
import { PasswordCracker } from './PasswordCracker';

export function PuzzleModal() {
  const activePuzzle = useGameStore((s) => s.activePuzzle);
  const completePuzzle = useGameStore((s) => s.completePuzzle);
  const failPuzzleAttempt = useGameStore((s) => s.failPuzzleAttempt);
  const closePuzzle = useGameStore((s) => s.closePuzzle);

  if (!activePuzzle) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-4 backdrop-blur-[2px]">
      <div className="os-brackets w-full max-w-lg border border-[var(--os-accent)] bg-[var(--os-surface)] p-5 shadow-neon-strong">
        {activePuzzle.kind === 'crack' && (
          <PasswordCracker
            nodeName={activePuzzle.nodeName}
            securityLevel={activePuzzle.securityLevel}
            onSuccess={completePuzzle}
            onFailAttempt={failPuzzleAttempt}
            onCancel={closePuzzle}
          />
        )}
        {activePuzzle.kind === 'bypass' && (
          <FirewallBypass
            nodeName={activePuzzle.nodeName}
            securityLevel={activePuzzle.securityLevel}
            onSuccess={completePuzzle}
            onFailAttempt={failPuzzleAttempt}
            onCancel={closePuzzle}
          />
        )}
        {activePuzzle.kind === 'decrypt' && (
          <CipherDecrypt
            filename={activePuzzle.filename}
            cipherShift={activePuzzle.cipherShift}
            encryptedContent={activePuzzle.encryptedContent}
            plainContent={activePuzzle.plainContent}
            onSuccess={completePuzzle}
            onCancel={closePuzzle}
          />
        )}
      </div>
    </div>
  );
}
