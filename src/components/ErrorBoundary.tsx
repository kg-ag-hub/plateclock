import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error?.message || 'Unexpected UI error' };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[PLATECLOCK ErrorBoundary]', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[100dvh] flex flex-col items-center justify-center bg-[#09090B] px-6 text-center text-white">
          <div className="max-w-md rounded-3xl border border-white/15 bg-[#121216] p-6 space-y-4">
            <p className="text-[10px] font-black uppercase tracking-[0.22em] text-[#FFB800]">
              PlateClock RECOVERY
            </p>
            <h1 className="font-display italic text-3xl font-black uppercase">
              SOMETHING GLITCHED
            </h1>
            <p className="text-xs text-[#A1A1AA] leading-relaxed">
              Your workout plan and history are safe on this device. Tap below to reload the latest version.
            </p>
            {this.state.message && (
              <p className="rounded-xl bg-[#09090B] px-3 py-2 font-mono text-[11px] text-[#FF6B6B] break-words">
                {this.state.message}
              </p>
            )}
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full rounded-2xl bg-[#FFB800] py-3 text-xs font-black uppercase tracking-wider text-[#09090B]"
            >
              Reload PlateClock
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
