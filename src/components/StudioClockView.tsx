import { ArrowLeft, Flame, Pause, Play, RotateCcw, Timer, Volume2, VolumeX } from 'lucide-react';
import { useEffect, useState } from 'react';
import { playCountdownTick, playGoHorn, playRestCue } from '../lib/audio';
import { formatClock } from './RestTimerDock';

interface StudioClockViewProps {
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  onToggleSound: () => void;
  onLaunchRestClock: (seconds: number, label: string) => void;
  onOpenSettings: () => void;
  onBack?: () => void;
}

type ClockMode = 'REST' | 'HIIT';
type HiitPhase = 'IDLE' | 'PREP' | 'WORK' | 'REST' | 'DONE';

const REST_PRESETS = [30, 45, 60, 90, 120, 180];

export function StudioClockView({
  soundEnabled,
  hapticsEnabled,
  onToggleSound,
  onLaunchRestClock,
  onOpenSettings: _onOpenSettings,
  onBack,
}: StudioClockViewProps) {
  const [mode, setMode] = useState<ClockMode>('HIIT');

  // HIIT Studio Interval Config
  const [workSec, setWorkSec] = useState(40);
  const [restSec, setRestSec] = useState(20);
  const [rounds, setRounds] = useState(8);

  const [phase, setPhase] = useState<HiitPhase>('IDLE');
  const [currentRound, setCurrentRound] = useState(1);
  const [secondsLeft, setSecondsLeft] = useState(5);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (phase === 'IDLE' || phase === 'DONE' || paused) return;

    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        const next = prev - 1;

        if (next > 0 && next <= 3) {
          playCountdownTick(soundEnabled, hapticsEnabled);
        }

        if (next <= 0) {
          if (phase === 'PREP') {
            playGoHorn(soundEnabled, hapticsEnabled);
            setPhase('WORK');
            return workSec;
          }
          if (phase === 'WORK') {
            if (currentRound >= rounds) {
              playGoHorn(soundEnabled, hapticsEnabled);
              setPhase('DONE');
              return 0;
            }
            playRestCue(soundEnabled, hapticsEnabled);
            setPhase('REST');
            return restSec;
          }
          if (phase === 'REST') {
            playGoHorn(soundEnabled, hapticsEnabled);
            setCurrentRound((r) => r + 1);
            setPhase('WORK');
            return workSec;
          }
        }

        return next;
      });
    }, 1000);

    return () => window.clearInterval(id);
  }, [phase, paused, workSec, restSec, rounds, currentRound, soundEnabled, hapticsEnabled]);

  const startHiit = () => {
    playCountdownTick(soundEnabled, hapticsEnabled);
    setCurrentRound(1);
    setPhase('PREP');
    setSecondsLeft(5);
    setPaused(false);
  };

  const resetHiit = () => {
    setPhase('IDLE');
    setCurrentRound(1);
    setSecondsLeft(5);
    setPaused(false);
  };

  const phaseTotal = phase === 'PREP' ? 5 : phase === 'WORK' ? workSec : phase === 'REST' ? restSec : 1;
  const progress = phase === 'IDLE' || phase === 'DONE' ? 1 : Math.max(0, secondsLeft / phaseTotal);
  const radius = 98;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);

  const phaseAccent =
    phase === 'WORK'
      ? 'var(--studio-accent)'
      : phase === 'REST' || phase === 'PREP'
      ? '#FF2A3C'
      : '#F5F5F7';

  return (
    <div className="px-3 sm:px-4 md:px-6 pt-3 sm:pt-5 pb-24 md:pb-12 max-w-[1040px] mx-auto space-y-3.5 sm:space-y-5">
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-[#14141A] px-3 py-1.5 text-xs font-extrabold uppercase tracking-wider text-white/85 hover:border-accent/45 hover:text-accent"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Workout
        </button>
      )}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.22em] text-accent">
            STUDIO TIMING ENGINE
          </p>
          <h1 className="font-display italic text-3xl sm:text-4xl font-black leading-none text-white">
            PlateClock TIMER
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleSound}
            className={`flex h-10 w-10 items-center justify-center rounded-xl border transition-colors ${
              soundEnabled
                ? 'border-accent/40 bg-accent/10 text-accent'
                : 'border-white/10 bg-[#15151B] text-[#8E8E98]'
            }`}
            title={soundEnabled ? 'Mute studio beeps' : 'Enable studio beeps'}
          >
            {soundEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mode switcher */}
      <div className="grid grid-cols-2 gap-2 rounded-2xl border border-white/10 bg-[#121216] p-1.5">
        <button
          type="button"
          onClick={() => setMode('HIIT')}
          className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 px-2 text-[11px] sm:text-xs font-extrabold uppercase tracking-wider transition-all ${
            mode === 'HIIT'
              ? 'bg-accent text-accent-ink'
              : 'text-[#8E8E98] hover:text-white'
          }`}
        >
          <Flame className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
          HIIT Interval
        </button>
        <button
          type="button"
          onClick={() => setMode('REST')}
          className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 px-2 text-[11px] sm:text-xs font-extrabold uppercase tracking-wider transition-all ${
            mode === 'REST'
              ? 'bg-accent text-accent-ink'
              : 'text-[#8E8E98] hover:text-white'
          }`}
        >
          <Timer className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
          Rest Clock
        </button>
      </div>

      {mode === 'REST' ? (
        <div className="space-y-4">
          <div className="rounded-2xl border border-white/10 bg-[#121216] p-4">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#8E8E98]">
              ONE-TAP REST INTERVAL
            </p>
            <p className="mt-1 text-xs text-white/65">
              Tap any duration to fire the docked rest clock immediately with 3-2-1-GO audio &amp; haptics.
            </p>

            <div className="mt-4 grid grid-cols-3 gap-2.5">
              {REST_PRESETS.map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => onLaunchRestClock(sec, 'STUDIO REST')}
                  className="group flex flex-col items-center justify-center rounded-xl border border-white/10 bg-[#191920] py-4 hover:border-accent/60 active:scale-95 transition-all"
                >
                  <span className="font-display italic text-3xl font-black text-white group-hover:text-accent">
                    {sec >= 60 ? `${sec / 60}m` : `${sec}s`}
                  </span>
                  <span className="text-[10px] font-bold uppercase tracking-widest text-[#8E8E98]">
                    {formatClock(sec)}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-accent/25 bg-accent/5 p-4 text-xs text-white/80">
            <span className="font-extrabold uppercase text-accent">PRO TIP: </span>
            During any active lifting workout, confirming a set (<span className="font-bold text-white">✓</span>) automatically launches that exercise&apos;s exact rest clock (e.g., 90s for Bench Press) without leaving your log.
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-[1.15fr_0.85fr] gap-4 items-start">
          {/* HIIT Studio Ring */}
          <div
            className={`relative overflow-hidden rounded-3xl border p-6 text-center transition-colors ${
              phase === 'WORK'
                ? 'border-accent/60 bg-accent-tint'
                : phase === 'REST' || phase === 'PREP'
                ? 'border-[#FF2A3C]/60 bg-[#1A0D10]'
                : 'border-white/10 bg-[#121216]'
            }`}
          >
            <div className="flex items-center justify-between text-xs font-extrabold uppercase tracking-[0.2em]">
              <span
                className={
                  phase === 'WORK'
                    ? 'text-accent'
                    : phase === 'REST' || phase === 'PREP'
                    ? 'text-[#FF2A3C]'
                    : 'text-[#8E8E98]'
                }
              >
                {phase === 'IDLE'
                  ? 'STANDBY'
                  : phase === 'PREP'
                  ? 'GET READY'
                  : phase === 'WORK'
                  ? 'ALL-OUT WORK'
                  : phase === 'REST'
                  ? 'ACTIVE RECOVERY'
                  : 'BLOCK COMPLETE'}
              </span>
              <span className="font-mono-num text-white/80">
                ROUND {Math.min(currentRound, rounds)}/{rounds}
              </span>
            </div>

            <div className="relative mx-auto my-5 flex h-[228px] w-[228px] items-center justify-center">
              <svg width="228" height="228" viewBox="0 0 228 228" className="-rotate-90">
                <circle
                  cx="114"
                  cy="114"
                  r={radius}
                  fill="none"
                  stroke="#202028"
                  strokeWidth="12"
                />
                <circle
                  cx="114"
                  cy="114"
                  r={radius}
                  fill="none"
                  stroke={phaseAccent}
                  strokeWidth="12"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                  className="transition-[stroke-dashoffset] duration-300 ease-linear"
                />
              </svg>

              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span
                  className="font-display italic text-7xl font-black leading-none"
                  style={{ color: phaseAccent }}
                >
                  {phase === 'IDLE'
                    ? formatClock(workSec)
                    : phase === 'DONE'
                    ? 'DONE'
                    : formatClock(secondsLeft)}
                </span>
                <span className="mt-2 text-[11px] font-bold uppercase tracking-[0.2em] text-[#8E8E98]">
                  {phase === 'IDLE'
                    ? `${workSec}s ON / ${restSec}s OFF`
                    : paused
                    ? 'PAUSED'
                    : phase === 'DONE'
                    ? `${rounds} ROUNDS CRUSHED`
                    : `${Math.round((workSec + restSec) * rounds / 60)} MIN BLOCK`}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-center gap-3">
              {phase === 'IDLE' || phase === 'DONE' ? (
                <button
                  type="button"
                  onClick={startHiit}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-accent py-4 font-display text-2xl font-black uppercase tracking-wider text-accent-ink active:scale-[0.98]"
                >
                  <Play className="w-5 h-5 fill-current" />
                  {phase === 'DONE' ? 'RUN IT BACK' : 'START INTERVAL BLOCK'}
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setPaused((p) => !p)}
                    className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-white/12 py-3.5 text-sm font-extrabold uppercase tracking-wider text-white active:scale-95"
                  >
                    {paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                    {paused ? 'Resume' : 'Pause'}
                  </button>
                  <button
                    type="button"
                    onClick={resetHiit}
                    className="flex items-center justify-center gap-2 rounded-2xl border border-white/15 bg-[#191921] px-5 py-3.5 text-sm font-extrabold uppercase tracking-wider text-white/80 active:scale-95"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Reset
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Interval Config Controls */}
          <div className="grid grid-cols-3 md:grid-cols-1 gap-2.5">
            <div className="rounded-2xl border border-white/10 bg-[#121216] p-3 text-center">
              <p className="text-[10px] font-bold uppercase tracking-widest text-accent">WORK</p>
              <p className="font-display italic text-3xl font-black text-white mt-1">{workSec}s</p>
              <div className="mt-2 flex justify-center gap-1.5">
                <button
                  type="button"
                  disabled={phase !== 'IDLE' && phase !== 'DONE'}
                  onClick={() => setWorkSec((s) => Math.max(10, s - 5))}
                  className="h-8 w-8 rounded-lg bg-white/10 text-sm font-bold disabled:opacity-40"
                >
                  -
                </button>
                <button
                  type="button"
                  disabled={phase !== 'IDLE' && phase !== 'DONE'}
                  onClick={() => setWorkSec((s) => Math.min(180, s + 5))}
                  className="h-8 w-8 rounded-lg bg-white/10 text-sm font-bold disabled:opacity-40"
                >
                  +
                </button>
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#121216] p-3 text-center">
              <p className="text-[10px] font-bold uppercase tracking-widest text-[#FF2A3C]">REST</p>
              <p className="font-display italic text-3xl font-black text-white mt-1">{restSec}s</p>
              <div className="mt-2 flex justify-center gap-1.5">
                <button
                  type="button"
                  disabled={phase !== 'IDLE' && phase !== 'DONE'}
                  onClick={() => setRestSec((s) => Math.max(5, s - 5))}
                  className="h-8 w-8 rounded-lg bg-white/10 text-sm font-bold disabled:opacity-40"
                >
                  -
                </button>
                <button
                  type="button"
                  disabled={phase !== 'IDLE' && phase !== 'DONE'}
                  onClick={() => setRestSec((s) => Math.min(180, s + 5))}
                  className="h-8 w-8 rounded-lg bg-white/10 text-sm font-bold disabled:opacity-40"
                >
                  +
                </button>
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#121216] p-3 text-center">
              <p className="text-[10px] font-bold uppercase tracking-widest text-[#8E8E98]">ROUNDS</p>
              <p className="font-display italic text-3xl font-black text-white mt-1">{rounds}</p>
              <div className="mt-2 flex justify-center gap-1.5">
                <button
                  type="button"
                  disabled={phase !== 'IDLE' && phase !== 'DONE'}
                  onClick={() => setRounds((r) => Math.max(1, r - 1))}
                  className="h-8 w-8 rounded-lg bg-white/10 text-sm font-bold disabled:opacity-40"
                >
                  -
                </button>
                <button
                  type="button"
                  disabled={phase !== 'IDLE' && phase !== 'DONE'}
                  onClick={() => setRounds((r) => Math.min(20, r + 1))}
                  className="h-8 w-8 rounded-lg bg-white/10 text-sm font-bold disabled:opacity-40"
                >
                  +
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
