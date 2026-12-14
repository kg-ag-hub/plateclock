import {
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Flame,
  History,
  Play,
  Repeat,
  Sparkles,
  Timer,
  Trash2,
  Trophy,
} from 'lucide-react';
import { useState } from 'react';
import { getSessionActiveCalories } from '../data/catalog';
import { calcEffectiveWeight, getEffectiveExerciseVolume } from '../lib/bodyweight';
import {
  estimateRoutineMinutes,
  formatDurationMinutes,
  getActualAverageDuration,
} from '../lib/duration';
import { getStartOfCurrentWeekMs, isSameLocalDay, WEEKDAY_SHORT } from '../lib/week';
import type {
  AppSettings,
  ExerciseDef,
  WorkoutRoutine,
  WorkoutSession,
} from '../types';
import { formatClock } from './RestTimerDock';

interface SessionHubViewProps {
  routines: WorkoutRoutine[];
  sessions: WorkoutSession[];
  exercisesCatalog: ExerciseDef[];
  settings: AppSettings;
  onStartRoutine: (routine: WorkoutRoutine) => void;
  onOpenQuickLogClass: () => void;
  onDeleteSession: (sessionId: string) => void;
  onOpenPlanTab: () => void;
}

export function SessionHubView({
  routines,
  sessions,
  exercisesCatalog,
  settings,
  onStartRoutine,
  onOpenQuickLogClass,
  onDeleteSession,
  onOpenPlanTab,
}: SessionHubViewProps) {
  const [subView, setSubView] = useState<'START' | 'HISTORY'>('START');
  const [expandedSessionId, setExpandedSessionId] = useState<string | null>(null);

  const unit = settings.unit;
  const effBw = settings.bodyWeight > 0 ? settings.bodyWeight : 185;
  const exMap = new Map(exercisesCatalog.map((e) => [e.id, e]));

  const nowDate = new Date();
  const weekStartMs = getStartOfCurrentWeekMs(nowDate);
  const weekSessions = sessions.filter(
    (s) => !s.id.startsWith('demo-') && new Date(s.completedAt).getTime() >= weekStartMs
  );
  const weekCalories = weekSessions.reduce(
    (sum, s) => sum + getSessionActiveCalories(s, settings),
    0
  );
  const goalDays = Math.max(1, settings.weeklyGoalDays || routines.length || 4);

  const lastSession = sessions.find((s) => !s.id.startsWith('demo-'));
  const lastIdx = lastSession
    ? routines.findIndex((rt) => rt.id === lastSession.routineId)
    : -1;

  return (
    <div className="px-4 md:px-6 pt-5 md:pt-7 pb-28 md:pb-12 space-y-5">
      {/* Header (wraps cleanly on narrow mobile cover screens) */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-[10px] font-black uppercase tracking-[0.22em] text-accent">
            {settings.planName || 'WORKOUT PLAN'}
          </p>
          <h1 className="font-display italic text-3xl md:text-4xl font-black uppercase leading-none text-white">
            {subView === 'START' ? 'START A SESSION' : 'WORKOUT HISTORY'}
          </h1>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onOpenQuickLogClass}
            className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-3 py-2 text-[11px] font-black uppercase tracking-wider text-accent-ink shadow-accent-soft active:scale-95"
          >
            <Sparkles className="w-3.5 h-3.5 stroke-[2.5]" />
            Log Class
          </button>
          <button
            type="button"
            onClick={onOpenPlanTab}
            className="rounded-xl border border-white/12 bg-[#141419] px-3 py-2 text-[11px] font-extrabold uppercase tracking-wider text-white/80 hover:border-accent/50 hover:text-accent active:scale-95"
          >
            Update Plan
          </button>
        </div>
      </div>

      {/* Sub-view switcher + Weekly Sessions progress */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-white/10 bg-[#121216] p-1 sm:w-[300px]">
          <button
            type="button"
            onClick={() => setSubView('START')}
            className={`rounded-xl py-2 text-[11px] font-black uppercase tracking-wider transition-all ${
              subView === 'START'
                ? 'bg-accent text-accent-ink'
                : 'text-[#8E8E98] hover:text-white'
            }`}
          >
            START SESSION
          </button>
          <button
            type="button"
            onClick={() => setSubView('HISTORY')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-[11px] font-black uppercase tracking-wider transition-all ${
              subView === 'HISTORY'
                ? 'bg-accent text-accent-ink'
                : 'text-[#C4C4CC] hover:text-white'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            HISTORY ({sessions.length})
          </button>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-3 rounded-2xl border border-white/8 bg-[#121216] px-3.5 py-2">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-black uppercase tracking-[0.18em] text-[#8E8E98]">
              WEEK
            </span>
            <div className="flex items-center gap-1">
              {Array.from({ length: goalDays }).map((_, i) => (
                <span
                  key={i}
                  className={`h-2 w-4 rounded-full ${
                    i < weekSessions.length ? 'bg-accent' : 'bg-white/12'
                  }`}
                />
              ))}
            </div>
            <span className="font-mono-num text-xs font-extrabold text-white">
              {weekSessions.length}/{goalDays}
            </span>
          </div>
          {weekCalories > 0 && (
            <span className="inline-flex items-center gap-1 font-mono-num text-xs font-extrabold text-accent">
              <Flame className="w-3.5 h-3.5" />~{weekCalories.toLocaleString()} kcal
            </span>
          )}
        </div>
      </div>

      {/* VIEW 1: PICK A DAY TO START (Clean Vertical Weekly Lineup!) */}
      {subView === 'START' && (
        <div className="space-y-4 max-w-[820px]">
          <div className="rounded-3xl border border-white/10 bg-[#121216] p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-[#8E8E98]">
                Tap any day to start your live session — your Plan stays untouched.
              </p>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#6E6E78]">
                Resets Sun 12:00 AM
              </span>
            </div>

            <div className="space-y-2.5">
              {routines.map((r, idx) => {
                const linkedSiblings = r.repeatGroupId
                  ? routines
                      .map((other, oi) => ({ other, oi }))
                      .filter(
                        ({ other, oi }) =>
                          oi !== idx && other.repeatGroupId === r.repeatGroupId
                      )
                      .map(({ oi }) => `Day ${oi + 1}`)
                  : [];
                const totalSets = r.exercises.reduce((s, e) => s + e.sets.length, 0);
                const estVol = r.exercises.reduce((s, e) => {
                  const def = exMap.get(e.exerciseId);
                  if (def?.trackingMode === 'distance_time') return s;
                  const bwPct =
                    e.bwPercent !== undefined
                      ? e.bwPercent
                      : def?.isBodyweight
                      ? def.defaultBwPercent ?? 100
                      : undefined;
                  return (
                    s +
                    e.sets.reduce(
                      (sv, st) =>
                        sv + Math.round(calcEffectiveWeight(st.weight, effBw, bwPct) * st.reps),
                      0
                    )
                  );
                }, 0);

                const estMins = estimateRoutineMinutes(r, exMap);
                const actualAvg = getActualAverageDuration(r, routines, sessions);
                const weekSession = weekSessions.find((s) => s.routineId === r.id);
                const doneToday = Boolean(
                  weekSession && isSameLocalDay(weekSession.completedAt, nowDate)
                );
                const doneThisWeek = Boolean(weekSession);
                const isUpNext =
                  !doneThisWeek &&
                  routines.length > 0 &&
                  idx === (lastIdx + 1) % routines.length;
                const doneDayShort = weekSession
                  ? new Date(weekSession.completedAt).toLocaleDateString(undefined, {
                      weekday: 'short',
                    })
                  : '';
                const schedDay =
                  typeof r.scheduledWeekday === 'number'
                    ? WEEKDAY_SHORT[r.scheduledWeekday]
                    : null;

                return (
                  <div
                    key={r.id}
                    className={`flex items-center justify-between gap-3 rounded-2xl border px-3.5 sm:px-4 py-3.5 transition-all ${
                      doneThisWeek
                        ? 'border-emerald-500/45 bg-emerald-500/[0.08]'
                        : isUpNext
                        ? 'border-accent/65 bg-accent/10 shadow-accent-soft'
                        : 'border-white/8 bg-[#0D0D12] hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-center gap-3.5 min-w-0 flex-1">
                      {/* Number OR Emerald Check Badge */}
                      <span
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl font-display text-xl font-black ${
                          doneThisWeek
                            ? 'bg-emerald-500 text-[#09090B] shadow-[0_0_14px_rgba(16,185,129,0.45)]'
                            : isUpNext
                            ? 'bg-accent text-accent-ink'
                            : 'bg-white/8 text-white/75'
                        }`}
                      >
                        {doneThisWeek ? <Check className="w-5 h-5 stroke-[3.2]" /> : idx + 1}
                      </span>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {doneToday && (
                            <span className="rounded bg-emerald-500 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-widest text-[#09090B]">
                              DONE TODAY
                            </span>
                          )}
                          {doneThisWeek && !doneToday && (
                            <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-widest text-emerald-300">
                              DONE {doneDayShort}
                            </span>
                          )}
                          {isUpNext && (
                            <span className="rounded bg-accent px-1.5 py-0.5 text-[9px] font-black uppercase tracking-widest text-accent-ink">
                              UP NEXT
                            </span>
                          )}
                          {schedDay && (
                            <span className="font-mono-num text-[10px] font-extrabold text-[#9A9AA6]">
                              {schedDay}
                            </span>
                          )}
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[#7A7A86]">
                            •{' '}
                            {r.tag === 'GROUP CLASS'
                              ? `GROUP CLASS • ${r.classMeta?.durationMinutes ?? estMins} min`
                              : `${r.exercises.length} moves • ${totalSets} sets`}
                          </span>
                          {linkedSiblings.length > 0 && (
                            <span className="inline-flex items-center gap-1 rounded bg-white/8 px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-accent">
                              <Repeat className="w-2.5 h-2.5" />
                              Synced {linkedSiblings.join(' & ')}
                            </span>
                          )}
                        </div>

                        <p
                          className={`mt-0.5 truncate font-display italic text-xl sm:text-2xl font-black uppercase leading-tight ${
                            doneThisWeek ? 'text-emerald-300' : 'text-white'
                          }`}
                        >
                          {r.name.replace(/\s*\/\/\s*/g, ' — ')}
                        </p>

                        {doneThisWeek && weekSession ? (
                          <p className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 font-mono-num text-[11px] font-bold text-emerald-300/90">
                            <span className="inline-flex items-center gap-1 text-white/90">
                              <Clock className="w-3 h-3 text-emerald-400" />
                              {formatClock(weekSession.durationSeconds)}
                            </span>
                            {weekSession.totalVolume > 0 && (
                              <span className="text-accent">
                                {weekSession.totalVolume.toLocaleString()} {unit}
                              </span>
                            )}
                            <span>{weekSession.totalSets} sets</span>
                          </p>
                        ) : (
                          <>
                            <p className="mt-0.5 truncate text-xs text-[#8E8E98]">
                              {r.subtitle}
                            </p>
                            {r.exercises[0] && (
                              <p className="mt-1 inline-flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono-num text-[10px] text-[#7A7A86]">
                                {estVol > 0 && (
                                  <span className="font-bold text-accent/90">
                                    ~{estVol.toLocaleString()} {unit}
                                  </span>
                                )}
                                <span className="inline-flex items-center gap-1">
                                  <Timer className="w-3 h-3 text-accent/70" />
                                  {r.exercises[0].restSeconds}s rest
                                </span>
                                <span>• {formatDurationMinutes(estMins)} est</span>
                                {actualAvg && (
                                  <span className="font-bold text-emerald-400">
                                    • {formatDurationMinutes(actualAvg.avgMinutes, false)} avg ({actualAvg.count}×)
                                  </span>
                                )}
                              </p>
                            )}
                          </>
                        )}
                      </div>
                    </div>

                    {/* Right Action: Prominent Gold START on Up Next, Again on Done, Start on Upcoming */}
                    <button
                      type="button"
                      onClick={() => onStartRoutine(r)}
                      className={`shrink-0 inline-flex items-center justify-center gap-1.5 rounded-xl font-display font-black uppercase tracking-wider active:scale-95 transition-colors ${
                        isUpNext
                          ? 'bg-accent px-4 py-2.5 text-base sm:text-lg text-accent-ink shadow-accent-soft'
                          : doneThisWeek
                          ? 'border border-emerald-500/40 bg-emerald-500/12 px-3 py-2 text-[11px] font-sans font-extrabold text-emerald-300 hover:bg-emerald-500/20'
                          : 'border border-white/12 bg-white/6 px-3.5 py-2 text-xs text-white/85 hover:border-accent/50 hover:text-accent'
                      }`}
                      title={doneThisWeek ? 'Completed this week — tap to run again' : `Start ${r.name}`}
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      {isUpNext
                        ? r.tag === 'GROUP CLASS'
                          ? 'Check In'
                          : 'Start'
                        : doneThisWeek
                        ? 'Again'
                        : 'Start'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Recent Workout History Strip (always visible right below Start Session!) */}
          {sessions.length > 0 && (
            <div className="pt-2 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.2em] text-accent">
                  <History className="w-3.5 h-3.5" />
                  RECENT WORKOUT HISTORY
                </span>
                <button
                  type="button"
                  onClick={() => setSubView('HISTORY')}
                  className="text-[11px] font-black uppercase tracking-wider text-accent hover:underline"
                >
                  View All ({sessions.length}) →
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {sessions.slice(0, 2).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setExpandedSessionId(s.id);
                      setSubView('HISTORY');
                    }}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-500/25 bg-[#111514] px-4 py-3 text-left hover:border-emerald-400/55 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-[#8E8E98]">
                        <span className="text-emerald-400">
                          {isSameLocalDay(s.completedAt, nowDate)
                            ? 'TODAY'
                            : new Date(s.completedAt).toLocaleDateString(undefined, {
                                weekday: 'short',
                                month: 'short',
                                day: 'numeric',
                              })}
                        </span>
                        <span className="inline-flex items-center gap-1 font-mono-num text-white/80">
                          <Clock className="w-3 h-3 text-accent" />
                          {formatClock(s.durationSeconds)}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate font-display italic text-xl font-black uppercase text-white">
                        {s.routineName.replace(/\s*\/\/\s*/g, ' — ')}
                      </p>
                      <p className="font-mono-num text-[11px] text-accent">
                        {s.groupClass
                          ? `Group Class • Effort ${s.groupClass.effortScore}/10`
                          : `${s.totalVolume.toLocaleString()} ${unit} • ${s.totalSets} sets • ${s.totalReps} reps`}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-xl border border-white/10 bg-white/5 px-2.5 py-1.5 text-[10px] font-black uppercase text-white/80">
                      Details →
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* VIEW 2: COMPLETED SESSIONS LOG */}
      {subView === 'HISTORY' && (
        <div className="space-y-3">
          {sessions.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-white/15 bg-[#121216] p-8 text-center space-y-3">
              <Calendar className="w-8 h-8 text-accent mx-auto" />
              <h3 className="font-display italic text-2xl font-black uppercase text-white">
                NO COMPLETED SESSIONS YET
              </h3>
              <p className="text-xs text-[#8E8E98] max-w-xs mx-auto">
                Each time you finish a workout session, it gets logged here with volume, reps, calories, and PRs.
              </p>
              <button
                type="button"
                onClick={() => setSubView('START')}
                className="rounded-xl bg-accent px-5 py-2.5 font-display text-lg font-black uppercase text-accent-ink"
              >
                Pick Today&apos;s Day
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-start">
              {sessions.map((s) => {
                const expanded = expandedSessionId === s.id;
                const kcal = getSessionActiveCalories(s, settings);
                return (
                  <div
                    key={s.id}
                    className="rounded-3xl border border-white/10 bg-[#121216] overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => setExpandedSessionId(expanded ? null : s.id)}
                      className="flex w-full items-center justify-between gap-3 p-4 text-left"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[10px] font-bold uppercase tracking-widest text-[#8E8E98]">
                            {new Date(s.completedAt).toLocaleDateString(undefined, {
                              weekday: 'short',
                              month: 'short',
                              day: 'numeric',
                            })}
                          </span>
                          <span className="rounded bg-white/8 px-1.5 py-0.5 font-mono-num text-[9px] font-bold text-white/80">
                            ~{kcal} kcal
                          </span>
                          {s.prs.length > 0 && (
                            <span className="inline-flex items-center gap-1 rounded bg-[#FF2A3C]/20 px-1.5 py-0.5 text-[9px] font-black uppercase text-[#FF2A3C]">
                              <Trophy className="w-2.5 h-2.5" />
                              {s.prs.length} PR
                            </span>
                          )}
                        </div>
                        <h3 className="mt-0.5 truncate font-display italic text-2xl font-black uppercase text-white">
                          {s.routineName.replace(/\s*\/\/\s*/g, ' — ')}
                        </h3>
                        <p className="font-mono-num text-xs text-accent">
                          {s.groupClass ? (
                            <>
                              GROUP CLASS • Effort {s.groupClass.effortScore}/10 •{' '}
                              {s.groupClass.trainingLoad} sRPE •{' '}
                              {s.groupClass.durationMinutes}m
                            </>
                          ) : (
                            <>
                              {s.totalVolume > 0
                                ? `${s.totalVolume.toLocaleString()} ${unit} • `
                                : ''}
                              {s.totalSets} SETS • {s.totalReps} REPS •{' '}
                              {formatClock(s.durationSeconds)}
                            </>
                          )}
                        </p>
                      </div>
                      {expanded ? (
                        <ChevronUp className="w-5 h-5 shrink-0 text-[#8E8E98]" />
                      ) : (
                        <ChevronDown className="w-5 h-5 shrink-0 text-[#8E8E98]" />
                      )}
                    </button>

                    {expanded && (
                      <div className="border-t border-white/8 bg-[#0E0E12] px-4 py-3 space-y-3">
                        {s.groupClass && (
                          <div className="space-y-2">
                            <p className="text-[10px] font-black uppercase tracking-wider text-accent">
                              {s.groupClass.category} • {s.groupClass.className}
                            </p>
                            <div className="flex flex-wrap gap-1.5">
                              {s.groupClass.musclesWorked.map((m) => (
                                <span
                                  key={m.label}
                                  className="rounded-lg border border-white/10 bg-[#14141B] px-2.5 py-1 text-[10px] font-bold text-white/90"
                                >
                                  {m.label}{' '}
                                  <span className="font-mono-num text-accent">{m.pct}%</span>
                                </span>
                              ))}
                            </div>
                            {s.groupClass.notes && (
                              <p className="text-xs italic text-[#9A9AA6]">
                                &ldquo;{s.groupClass.notes}&rdquo;
                              </p>
                            )}
                          </div>
                        )}
                        {s.exercises.map((ex) => {
                          const done = ex.sets.filter((st) => st.completed);
                          if (done.length === 0) return null;
                          const isCardio = ex.trackingMode === 'distance_time';
                          const distUnit = unit === 'kg' ? 'km' : 'mi';
                          return (
                            <div key={ex.id} className="space-y-1">
                              <div className="flex items-center justify-between gap-2 text-xs font-bold">
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <span className="truncate text-white">{ex.exerciseName}</span>
                                  {ex.effort && (
                                    <span
                                      className={`shrink-0 rounded px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider ${
                                        ex.effort === 'easy'
                                          ? 'bg-emerald-500/20 text-emerald-400'
                                          : ex.effort === 'medium'
                                          ? 'bg-accent/20 text-accent'
                                          : 'bg-[#FF2A3C]/20 text-[#FF6B6B]'
                                      }`}
                                    >
                                      {ex.effort}
                                    </span>
                                  )}
                                </div>
                                <span className="shrink-0 font-mono-num text-[#8E8E98]">
                                  {isCardio
                                    ? `${done[0]?.weight ?? 0} ${distUnit}`
                                    : `${getEffectiveExerciseVolume(ex, effBw, true).toLocaleString()} ${unit}`}
                                </span>
                              </div>
                              <div className="flex flex-wrap gap-1.5">
                                {done.map((st, idx) => {
                                  const effLoad = calcEffectiveWeight(
                                    st.weight,
                                    effBw,
                                    ex.bwPercent
                                  );
                                  return (
                                    <span
                                      key={st.id}
                                      className="rounded-lg bg-white/6 px-2 py-1 font-mono-num text-[11px] text-white/85"
                                    >
                                      {isCardio
                                        ? `${st.weight} ${distUnit} in ${st.reps}m`
                                        : `S${idx + 1}: ${effLoad}×${st.reps}`}
                                    </span>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })}

                        <div className="pt-2 border-t border-white/5 flex justify-end">
                          <button
                            type="button"
                            onClick={() => onDeleteSession(s.id)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#FF2A3C]/12 px-3 py-1.5 text-[11px] font-bold text-[#FF2A3C]"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Delete Session
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
