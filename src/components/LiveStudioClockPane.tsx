import { Check, Minus, Pause, Play, Plus, SkipForward, Timer, TimerOff, Zap } from 'lucide-react';
import type { ActiveWorkout, RestTimerState, WeightUnit } from '../types';
import { getEffectiveExerciseVolume } from '../lib/bodyweight';
import { formatClock } from './RestTimerDock';

interface LiveStudioClockPaneProps {
  active: ActiveWorkout;
  elapsedSec: number;
  estRemainingLabel?: string;
  timer: RestTimerState;
  unit: WeightUnit;
  bodyWeight: number;
  autoTimerEnabled: boolean;
  onToggleAutoTimer: () => void;
  onAdjustRest: (delta: number) => void;
  onTogglePause: () => void;
  onSkipRest: () => void;
  onQuickStartRest: (seconds: number) => void;
  onJumpToExercise: (exerciseId: string) => void;
  onToggleExerciseComplete: (exerciseIdx: number) => void;
}

const QUICK_RESTS = [45, 60, 90, 120];

export function LiveStudioClockPane({
  active,
  elapsedSec,
  estRemainingLabel,
  timer,
  unit,
  bodyWeight,
  autoTimerEnabled,
  onToggleAutoTimer,
  onAdjustRest,
  onTogglePause,
  onSkipRest,
  onQuickStartRest,
  onJumpToExercise,
  onToggleExerciseComplete,
}: LiveStudioClockPaneProps) {
  const totalVolume = active.exercises.reduce(
    (sum, ex) => sum + getEffectiveExerciseVolume(ex, bodyWeight, true),
    0
  );
  const totalSets = active.exercises.reduce((sum, ex) => sum + ex.sets.length, 0);
  const completedSets = active.exercises.reduce(
    (sum, ex) => sum + ex.sets.filter((s) => s.completed).length,
    0
  );
  const completedReps = active.exercises.reduce(
    (sum, ex) => sum + ex.sets.filter((s) => s.completed).reduce((r, s) => r + s.reps, 0),
    0
  );

  const progress =
    timer.active && timer.totalSeconds > 0
      ? Math.max(0, Math.min(1, timer.remainingSeconds / timer.totalSeconds))
      : 1;
  const isUrgent = timer.active && timer.remainingSeconds <= 10 && timer.remainingSeconds > 0;
  const isGo = timer.finishedFlash;

  const radius = 84;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);

  const strokeColor = isGo
    ? 'var(--studio-accent)'
    : isUrgent
    ? '#FF2A3C'
    : timer.active
    ? 'var(--studio-accent)'
    : '#2C2C38';

  const completedExercises = active.exercises.filter(
    (ex) => !ex.skipped && (ex.doneEarly || (ex.sets.length > 0 && ex.sets.every((s) => s.completed)))
  ).length;

  return (
    <aside className="hidden md:flex md:flex-col gap-3.5 sticky top-[88px] self-start">
      {/* Unfolded Fold Live Studio Clock Ring (collapses cleanly when REST INTERVAL is OFF) */}
      {!autoTimerEnabled ? (
        <div className="flex items-center justify-between gap-2 rounded-2xl border border-white/10 bg-[#121216] px-4 py-3">
          <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-[#7A7A86]">
            <TimerOff className="w-3.5 h-3.5" />
            REST INTERVAL: OFF
          </div>
          <button
            type="button"
            onClick={onToggleAutoTimer}
            className="rounded-lg border border-accent/35 bg-accent/10 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-accent hover:bg-accent hover:text-accent-ink transition-colors"
          >
            Turn On
          </button>
        </div>
      ) : (
      <div
        className={`rounded-3xl border p-5 text-center transition-colors ${
          isGo
            ? 'border-accent bg-accent-tint'
            : isUrgent
            ? 'border-[#FF2A3C]/70 bg-[#1B0F13] animate-urgent'
            : timer.active
            ? 'border-accent/45 bg-[#121216]'
            : 'border-white/10 bg-[#121216]'
        }`}
      >
        <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-[0.2em]">
          <span className={isUrgent ? 'text-[#FF2A3C]' : autoTimerEnabled ? 'text-accent' : 'text-[#7A7A86]'}>
            {isGo
              ? 'NEXT SET NOW'
              : timer.active
              ? timer.paused
                ? 'CLOCK PAUSED'
                : 'REST INTERVAL'
              : autoTimerEnabled
              ? 'WAITS FOR SET DONE'
              : 'REST TIMER OFF'}
          </span>
          <button
            type="button"
            onClick={onToggleAutoTimer}
            className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[9px] font-black uppercase tracking-wider transition-colors ${
              autoTimerEnabled
                ? 'bg-accent/15 text-accent hover:bg-accent/25'
                : 'bg-white/8 text-[#8E8E98] hover:text-white'
            }`}
            title={
              autoTimerEnabled
                ? 'Auto-timer ON — starts when you tap SET DONE'
                : 'Auto-timer OFF — tap to turn back on'
            }
          >
            {autoTimerEnabled ? <Timer className="w-3 h-3" /> : <TimerOff className="w-3 h-3" />}
            {autoTimerEnabled ? 'ON' : 'OFF'}
          </button>
        </div>

        <div className="relative mx-auto my-4 flex h-[196px] w-[196px] items-center justify-center">
          <svg width="196" height="196" viewBox="0 0 196 196" className="-rotate-90">
            <circle cx="98" cy="98" r={radius} fill="none" stroke="#1E1E26" strokeWidth="11" />
            <circle
              cx="98"
              cy="98"
              r={radius}
              fill="none"
              stroke={strokeColor}
              strokeWidth="11"
              strokeDasharray={circumference}
              strokeDashoffset={isGo ? 0 : dashOffset}
              className="transition-[stroke-dashoffset] duration-300 ease-linear"
            />
          </svg>

          <div className="absolute inset-0 flex flex-col items-center justify-center px-3">
            {isGo ? (
              <>
                <Zap className="w-7 h-7 text-accent mb-0.5" />
                <span className="font-display italic text-6xl font-black leading-none text-accent">
                  GO!
                </span>
              </>
            ) : (
              <>
                <span
                  className={`font-display italic text-6xl font-black leading-none ${
                    isUrgent ? 'text-[#FF2A3C]' : timer.active ? 'text-white' : 'text-white/45'
                  }`}
                >
                  {timer.active ? formatClock(timer.remainingSeconds) : '01:30'}
                </span>
                <span className="mt-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-[#8E8E98]">
                  {timer.active ? (timer.paused ? 'PAUSED' : 'RECOVER') : 'STANDBY'}
                </span>
              </>
            )}
          </div>
        </div>

        <p className="mb-3 truncate text-[11px] font-bold uppercase tracking-wider text-white/75">
          {timer.active
            ? `${timer.exerciseName} • Set ${timer.setNumber}`
            : 'Tap SET DONE to auto-start'}
        </p>

        {timer.active ? (
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onAdjustRest(-15)}
              className="flex items-center justify-center gap-1 rounded-xl border border-white/10 bg-[#191921] py-2.5 text-xs font-extrabold text-white active:scale-95"
            >
              <Minus className="w-3.5 h-3.5" />
              15s
            </button>
            <button
              type="button"
              onClick={() => onAdjustRest(15)}
              className="flex items-center justify-center gap-1 rounded-xl border border-white/10 bg-[#191921] py-2.5 text-xs font-extrabold text-white active:scale-95"
            >
              <Plus className="w-3.5 h-3.5" />
              15s
            </button>
            <button
              type="button"
              onClick={onTogglePause}
              className="flex items-center justify-center gap-1.5 rounded-xl bg-white/10 py-2.5 text-xs font-extrabold uppercase text-white active:scale-95"
            >
              {timer.paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
              {timer.paused ? 'Resume' : 'Pause'}
            </button>
            <button
              type="button"
              onClick={onSkipRest}
              className="flex items-center justify-center gap-1.5 rounded-xl bg-accent py-2.5 text-xs font-black uppercase text-accent-ink active:scale-95"
            >
              <SkipForward className="w-3.5 h-3.5" />
              Skip
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-4 gap-1.5">
            {QUICK_RESTS.map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => onQuickStartRest(sec)}
                className="rounded-xl border border-white/10 bg-[#191921] py-2 font-mono-num text-xs font-extrabold text-white/85 hover:border-accent/60 hover:text-accent active:scale-95"
              >
                {sec}s
              </button>
            ))}
          </div>
        )}
      </div>
      )}

      {/* Live Session Telemetry Summary */}
      <div className="rounded-3xl border border-white/10 bg-[#121216] p-4 space-y-3">
        <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#8E8E98]">
          LIVE SESSION OUTPUT
        </p>
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-2xl bg-[#0D0D11] p-3 border border-white/5">
            <p className="text-[9px] font-bold uppercase tracking-widest text-[#8E8E98]">VOLUME</p>
            <p className="mt-0.5 font-display italic text-3xl font-black leading-none text-accent">
              {totalVolume.toLocaleString()}
            </p>
            <p className="text-[9px] font-bold uppercase text-[#6E6E78]">{unit}</p>
          </div>
          <div className="rounded-2xl bg-[#0D0D11] p-3 border border-white/5">
            <p className="text-[9px] font-bold uppercase tracking-widest text-[#8E8E98]">TOTAL TIME</p>
            <p className="mt-0.5 font-display italic text-3xl font-black leading-none text-white">
              {formatClock(elapsedSec)}
            </p>
            <p className="text-[9px] font-bold uppercase text-accent">
              {estRemainingLabel ? `LEFT ${estRemainingLabel}` : 'clock'}
            </p>
          </div>
          <div className="rounded-2xl bg-[#0D0D11] p-3 border border-white/5">
            <p className="text-[9px] font-bold uppercase tracking-widest text-[#8E8E98]">SETS</p>
            <p className="mt-0.5 font-mono-num text-lg font-extrabold text-white">
              {completedSets}/{totalSets}
            </p>
          </div>
          <div className="rounded-2xl bg-[#0D0D11] p-3 border border-white/5">
            <p className="text-[9px] font-bold uppercase tracking-widest text-[#8E8E98]">REPS</p>
            <p className="mt-0.5 font-mono-num text-lg font-extrabold text-white">
              {completedReps}
            </p>
          </div>
        </div>
      </div>

      {/* Live Exercise Checklist / Queue */}
      <div className="rounded-3xl border border-white/10 bg-[#121216] p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#8E8E98]">
            EXERCISE CHECKLIST
          </p>
          <span className="rounded-lg bg-accent/15 px-2 py-0.5 font-mono-num text-[10px] font-extrabold text-accent">
            {completedExercises}/{active.exercises.length} DONE
          </span>
        </div>

        {/* Overall exercise completion bar */}
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/8">
          <div
            className="h-full rounded-full bg-emerald-500 transition-[width] duration-300"
            style={{
              width: `${
                active.exercises.length > 0
                  ? Math.round((completedExercises / active.exercises.length) * 100)
                  : 0
              }%`,
            }}
          />
        </div>

        <div className="space-y-1.5 max-h-[260px] overflow-y-auto pr-0.5">
          {active.exercises.map((ex, idx) => {
            const doneSets = ex.sets.filter((s) => s.completed).length;
            const totalExSets = ex.sets.length;
            const isSkipped = Boolean(ex.skipped);
            const isDone =
              !isSkipped && (Boolean(ex.doneEarly) || (totalExSets > 0 && doneSets === totalExSets));
            const isInProgress = !isSkipped && !isDone && doneSets > 0;

            return (
              <div
                key={ex.id}
                className={`flex items-center gap-2.5 rounded-2xl border px-2.5 py-2 transition-all ${
                  isDone
                    ? 'border-emerald-500/45 bg-emerald-500/10'
                    : isSkipped
                    ? 'border-white/8 bg-[#0B0B0E] opacity-55'
                    : isInProgress
                    ? 'border-accent/35 bg-accent-tint'
                    : 'border-white/6 bg-[#0E0E12] hover:border-white/15'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onToggleExerciseComplete(idx)}
                  aria-label={isDone ? `Uncheck ${ex.exerciseName}` : `Mark ${ex.exerciseName} done`}
                  title={isDone ? 'Uncheck exercise' : 'Mark exercise done'}
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-all active:scale-90 ${
                    isDone
                      ? 'bg-emerald-500 text-[#09090B] shadow-[0_0_12px_rgba(16,185,129,0.45)]'
                      : isSkipped
                      ? 'border border-dashed border-white/20 bg-white/5 text-white/40'
                      : isInProgress
                      ? 'border-2 border-accent bg-accent/15 text-accent'
                      : 'border border-white/20 bg-white/5 text-transparent hover:border-emerald-400/60'
                  }`}
                >
                  {isDone ? (
                    <Check className="w-4 h-4 stroke-[3.2]" />
                  ) : isSkipped ? (
                    <span className="text-[10px] font-black">—</span>
                  ) : isInProgress ? (
                    <span className="h-2 w-2 rounded-full bg-accent animate-pulse" />
                  ) : (
                    <Check className="w-4 h-4 stroke-[2.5]" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => onJumpToExercise(ex.id)}
                  className="min-w-0 flex-1 text-left"
                  title="Expand & jump to exercise"
                >
                  <p
                    className={`truncate text-xs font-extrabold uppercase tracking-wide ${
                      isDone
                        ? 'text-emerald-400 line-through decoration-emerald-400/60'
                        : isSkipped
                        ? 'text-[#8E8E98] line-through'
                        : 'text-white'
                    }`}
                  >
                    {idx + 1}. {ex.exerciseName}
                  </p>
                  <div className="mt-0.5 flex items-center justify-between gap-2 text-[10px] font-bold">
                    <span
                      className={
                        isDone
                          ? 'text-emerald-400'
                          : isSkipped
                          ? 'text-[#7A7A86]'
                          : isInProgress
                          ? 'text-accent'
                          : 'text-[#6E6E78]'
                      }
                    >
                      {isDone
                        ? 'DONE'
                        : isSkipped
                        ? 'SKIPPED'
                        : isInProgress
                        ? 'IN PROGRESS'
                        : 'UP NEXT'}
                    </span>
                    <span className="font-mono-num text-[#8E8E98]">
                      {isSkipped ? '—' : `${doneSets}/${totalExSets} sets`}
                    </span>
                  </div>
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </aside>
  );
}
