import { Component, type ErrorInfo, type ReactNode } from 'react';
import { clearGameSnapshot } from '../core/saveSystem';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, errorMessage: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, errorMessage: error.message };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('ZERO_OS Kernel Panic:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-screen w-screen items-center justify-center bg-[#05080a] p-6 font-mono text-xs text-rose-300">
          <div className="max-w-md border border-rose-500 bg-[#12060a] p-6">
            <h1 className="text-sm font-bold tracking-widest text-rose-400">
              ZERO_OS // KERNEL PANIC
            </h1>
            <p className="mt-2 opacity-85">
              An unexpected fault occurred in the workstation compositor:
            </p>
            <pre className="mt-2 overflow-auto border border-rose-500/40 bg-black/60 p-2 text-[11px]">
              {this.state.errorMessage}
            </pre>
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="border border-rose-400 px-3 py-1.5 font-bold hover:bg-rose-500 hover:text-black"
              >
                REBOOT OS
              </button>
              <button
                type="button"
                onClick={() => {
                  clearGameSnapshot();
                  window.location.reload();
                }}
                className="border border-white/25 px-3 py-1.5 opacity-80 hover:opacity-100"
              >
                RESET SAVE &amp; REBOOT
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
