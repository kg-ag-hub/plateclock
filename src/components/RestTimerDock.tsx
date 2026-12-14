import { Maximize2, Minimize2, Pause, Play, Plus, Minus, SkipForward, Timer, Zap } from 'lucide-react';
import { useState } from 'react';
import type { RestTimerState } from '../types';

interface RestTimerDockProps {
  timer: RestTimerState;
  onAdjust: (deltaSeconds: number) => void;
  onTogglePause: () => void;
  onSkip: () => void;
}

export function formatClock(seconds: number): string {
  const safe = Math.max(0, Math.ceil(seconds));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function RestTimerDock({ timer, onAdjust, onTogglePause, onSkip }: RestTimerDockProps) {
  const [expanded, setExpanded] = useState(false);

  if (!timer.active && !timer.finishedFlash) return null;

  const progress =
    timer.totalSeconds > 0
      ? Math.max(0, Math.min(1, timer.remainingSeconds / timer.totalSeconds))
      : 0;
  const isUrgent = timer.active && timer.remainingSeconds <= 10 && timer.remainingSeconds > 0;
  const isGo = timer.finishedFlash;

  // Fullscreen studio clock overlay
  if (expanded && (timer.active || timer.finishedFlash)) {
    const radius = 112;
    const circumference = 2 * Math.PI * radius;
    const dashOffset = circumference * (1 - progress);

    return (
      <div className="fixed inset-0 z-50 flex flex-col bg-[#09090B]/98 backdrop-blur-md">
        <div
          className={`flex items-center justify-between px-5 pt-5 pb-3 border-b border-white/10 ${
            isUrgent ? 'studio-stripes-red' : 'studio-stripes'
          }`}
        >
          <div className="flex items-center gap-2">
            <Timer className={`w-5 h-5 ${isUrgent ? 'text-[#FF2A3C]' : 'text-accent'}`} />
            <span className="font-display text-lg font-extrabold uppercase tracking-wider text-white">
              REST INTERVAL CLOCK
            </span>
          </div>
          <button
            type="button"
            onClick={() => setExpanded(false)}
            className="flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-white/15 active:scale-95"
          >
            <Minimize2 className="w-4 h-4" />
            Dock
          </button>
        </div>

        <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#8E8E98]">
            {timer.exerciseName} • AFTER SET {timer.setNumber}
          </p>

          <div
            className={`relative mt-6 flex items-center justify-center rounded-full ${
              isUrgent ? 'animate-urgent' : ''
            }`}
          >
            <svg width="264" height="264" viewBox="0 0 264 264" className="-rotate-90">
              <circle
                cx="132"
                cy="132"
                r={radius}
                fill="none"
                stroke="#1E1E26"
                strokeWidth="14"
              />
              <circle
                cx="132"
                cy="132"
                r={radius}
                fill="none"
                stroke={isGo ? 'var(--studio-accent)' : isUrgent ? '#FF2A3C' : 'var(--studio-accent)'}
                strokeWidth="14"
                strokeLinecap="butt"
                strokeDasharray={circumference}
                strokeDashoffset={isGo ? 0 : dashOffset}
                className="transition-[stroke-dashoffset] duration-300 ease-linear"
              />
            </svg>

            <div className="absolute inset-0 flex flex-col items-center justify-center">
              {isGo ? (
                <>
                  <Zap className="w-10 h-10 text-accent mb-1" />
                  <span className="font-display italic text-7xl font-black tracking-tight text-accent">
                    GO!
                  </span>
                  <span className="text-xs font-bold uppercase tracking-[0.2em] text-white/80 mt-1">
                    ATTACK NEXT SET
                  </span>
                </>
              ) : (
                <>
                  <span
                    className={`font-display italic text-8xl font-black leading-none tracking-tight ${
                      isUrgent ? 'text-[#FF2A3C]' : 'text-white'
                    }`}
                  >
                    {formatClock(timer.remainingSeconds)}
                  </span>
                  <span className="mt-2 text-xs font-bold uppercase tracking-[0.2em] text-[#8E8E98]">
                    {timer.paused ? 'PAUSED' : isUrgent ? 'GET UNDER THE BAR' : 'RECOVER & LOCK IN'}
                  </span>
                </>
              )}
            </div>
          </div>

          {!isGo && (
            <div className="mt-8 grid w-full max-w-xs grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => onAdjust(-15)}
                className="flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#15151B] py-4 text-sm font-extrabold uppercase tracking-wider text-white active:scale-95"
              >
                <Minus className="w-4 h-4" />
                15s
              </button>
              <button
                type="button"
                onClick={() => onAdjust(15)}
                className="flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#15151B] py-4 text-sm font-extrabold uppercase tracking-wider text-white active:scale-95"
              >
                <Plus className="w-4 h-4" />
                15s
              </button>
              <button
                type="button"
                onClick={onTogglePause}
                className="flex items-center justify-center gap-2 rounded-xl bg-white/10 py-4 text-sm font-extrabold uppercase tracking-wider text-white active:scale-95"
              >
                {timer.paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                {timer.paused ? 'Resume' : 'Pause'}
              </button>
              <button
                type="button"
                onClick={() => {
                  onSkip();
                  setExpanded(false);
                }}
                className="flex items-center justify-center gap-2 rounded-xl bg-accent py-4 text-sm font-black uppercase tracking-wider text-accent-ink active:scale-95"
              >
                <SkipForward className="w-4 h-4" />
                Skip Rest
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Compact sticky dock above bottom nav
  return (
    <div className="px-3 pb-2">
      <div
        className={`relative overflow-hidden rounded-2xl border shadow-2xl transition-colors ${
          isGo
            ? 'border-accent bg-accent text-accent-ink'
            : isUrgent
            ? 'border-[#FF2A3C]/80 bg-[#1B1014] text-white animate-urgent'
            : 'border-accent/45 bg-[#141419] text-white'
        }`}
      >
        {/* Top progress bar */}
        {!isGo && (
          <div className="h-1 w-full bg-white/10">
            <div
              className={`h-full transition-[width] duration-300 ease-linear ${
                isUrgent ? 'bg-[#FF2A3C]' : 'bg-accent'
              }`}
              style={{ width: `${progress * 100}%` }}
            />
          </div>
        )}

        <div className="flex items-center justify-between gap-2 px-2.5 sm:px-3.5 py-2.5">
          <button
            type="button"
            onClick={() => setExpanded(true)}
            className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3 text-left"
          >
            <div
              className={`flex h-8 w-8 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl ${
                isGo
                  ? 'bg-[#09090B] text-accent'
                  : isUrgent
                  ? 'bg-[#FF2A3C]/20 text-[#FF2A3C]'
                  : 'bg-accent/15 text-accent'
              }`}
            >
              {isGo ? <Zap className="w-4 h-4 sm:w-5 sm:h-5" /> : <Timer className="w-4 h-4 sm:w-5 sm:h-5" />}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span
                  className={`font-display italic text-2xl sm:text-3xl font-black leading-none ${
                    isGo ? 'text-accent-ink' : isUrgent ? 'text-[#FF2A3C]' : 'text-accent'
                  }`}
                >
                  {isGo ? 'GO! NEXT SET' : formatClock(timer.remainingSeconds)}
                </span>
                {!isGo && (
                  <span className="hidden sm:inline-block rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white/80">
                    REST
                  </span>
                )}
              </div>
              <p
                className={`truncate text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider ${
                  isGo ? 'text-accent-ink/80' : 'text-[#8E8E98]'
                }`}
              >
                {timer.exerciseName} • S{timer.setNumber}
              </p>
            </div>
          </button>

          {!isGo && (
            <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
              <button
                type="button"
                onClick={() => onAdjust(15)}
                className="rounded-lg bg-white/10 px-1.5 sm:px-2 py-2 text-[10px] sm:text-[11px] font-extrabold text-white active:scale-95"
                title="Add 15 seconds"
              >
                +15s
              </button>
              <button
                type="button"
                onClick={onTogglePause}
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-white active:scale-95"
                title={timer.paused ? 'Resume' : 'Pause'}
              >
                {timer.paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={onSkip}
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-accent-ink active:scale-95"
                title="Skip rest"
              >
                <SkipForward className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setExpanded(true)}
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/5 text-white/70 active:scale-95"
                title="Expand clock"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
