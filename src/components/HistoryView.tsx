import {
  Calendar,
  ChevronDown,
  ChevronUp,
  Clock,
  Dumbbell,
  Flame,
  History,
  Pencil,
  Play,
  Sparkles,
  Trash2,
  Trophy,
  Zap,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { getSessionActiveCalories } from '../data/catalog';
import { calcEffectiveWeight, getEffectiveExerciseVolume } from '../lib/bodyweight';
import { calculateSessionXP } from '../lib/progression';
import { getStartOfCurrentWeekMs, isSameLocalDay } from '../lib/week';
import type { AppSettings, WorkoutSession } from '../types';
import { formatClock } from './RestTimerDock';

interface HistoryViewProps {
  sessions: WorkoutSession[];
  settings: AppSettings;
  embedded?: boolean;
  onDeleteSession: (sessionId: string) => void;
  onUpdateSessionDuration?: (sessionId: string, durationMinutes: number) => void;
  onStartSessionTab: () => void;
  onOpenCalendarTab: () => void;
}

type HistoryFilter = 'ALL' | 'LIFT' | 'CLASS' | 'CARDIO';

function formatTotalTrainingTime(totalSeconds: number): string {
  const mins = Math.round(totalSeconds / 60);
  if (mins < 60) return `${mins}m`;
  const h = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem > 0 ? `${h}h ${rem}m` : `${h}h`;
}

export function HistoryView({
  sessions,
  settings,
  embedded = false,
  onDeleteSession,
  onUpdateSessionDuration,
  onStartSessionTab,
  onOpenCalendarTab,
}: HistoryViewProps) {
  const [filter, setFilter] = useState<HistoryFilter>('ALL');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [editingDurationId, setEditingDurationId] = useState<string | null>(null);
  const [durationDraftMins, setDurationDraftMins] = useState<string>('');

  const unit = settings.unit;
  const effBw = settings.bodyWeight > 0 ? settings.bodyWeight : 185;
  const nowDate = new Date();
  const weekStartMs = getStartOfCurrentWeekMs(nowDate);

  // Strictly most recent first
  const sortedSessions = useMemo(
    () =>
      [...sessions].sort(
        (a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime()
      ),
    [sessions]
  );

  const realSessions = useMemo(
    () => sortedSessions.filter((s) => !s.id.startsWith('demo-')),
    [sortedSessions]
  );

  const filteredSessions = useMemo(() => {
    return sortedSessions.filter((s) => {
      if (filter === 'ALL') return true;
      const isClass = s.tag === 'GROUP CLASS' || Boolean(s.groupClass);
      const isCardio = s.tag === 'RUN / CARDIO';
      if (filter === 'CLASS') return isClass;
      if (filter === 'CARDIO') return isCardio;
      return !isClass && !isCardio;
    });
  }, [sortedSessions, filter]);

  // Lifetime summary KPIs
  const totals = useMemo(() => {
    let totalWeight = 0;
    let totalCalories = 0;
    let totalSeconds = 0;
    let totalSets = 0;
    let weekCount = 0;

    for (const s of realSessions) {
      totalWeight += s.totalVolume || 0;
      totalCalories += getSessionActiveCalories(s, settings);
      totalSeconds += s.durationSeconds || 0;
      totalSets += s.totalSets || 0;
      if (new Date(s.completedAt).getTime() >= weekStartMs) {
        weekCount += 1;
      }
    }

    return {
      count: realSessions.length,
      weekCount,
      totalWeight,
      totalCalories,
      totalSeconds,
      totalSets,
    };
  }, [realSessions, weekStartMs]);

  return (
    <div
      className={`px-3 sm:px-4 md:px-6 ${
        embedded ? 'pt-1 sm:pt-2' : 'pt-3 sm:pt-5 md:pt-7'
      } pb-24 md:pb-12 max-w-[1080px] mx-auto space-y-3 sm:space-y-5`}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className={`${embedded ? 'hidden sm:block' : ''} text-[10px] font-black uppercase tracking-[0.22em] text-accent`}>
            WORKOUT LOGBOOK • MOST RECENT FIRST
          </p>
          <h1 className="font-display italic text-2xl sm:text-3xl md:text-4xl font-black uppercase leading-none text-white">
            WORKOUT HISTORY
          </h1>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {!embedded && (
            <button
              type="button"
              onClick={onOpenCalendarTab}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-[#141419] px-3 py-2 text-[11px] font-extrabold uppercase tracking-wider text-white/85 hover:border-accent/50 hover:text-accent active:scale-95"
            >
              <Calendar className="w-3.5 h-3.5 text-accent" />
              Calendar
            </button>
          )}
          <button
            type="button"
            onClick={onStartSessionTab}
            className="inline-flex items-center gap-1 rounded-lg sm:rounded-xl bg-accent px-2.5 py-1.5 sm:px-3.5 sm:py-2 text-[10px] sm:text-[11px] font-black uppercase tracking-wider text-accent-ink shadow-accent-soft active:scale-95"
          >
            <Play className="w-3 h-3 sm:w-3.5 sm:h-3.5 fill-current" />
            New Session
          </button>
        </div>
      </div>

      {/* Compact Lifetime Summary KPI Strip (2x2 ultra-tight on mobile so recent sessions start above the fold!) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-1.5 sm:gap-2">
        <div className="rounded-xl sm:rounded-2xl border border-white/10 bg-[#121216] p-2.5 sm:p-4">
          <p className="text-[8px] sm:text-[9px] font-black uppercase tracking-[0.16em] text-[#8E8E98]">
            WORKOUTS
          </p>
          <p className="mt-0.5 sm:mt-1 font-display italic text-2xl sm:text-3xl font-black leading-none text-white">
            {totals.count}
          </p>
          <p className="mt-0.5 sm:mt-1 font-mono-num text-[9px] sm:text-[10px] font-bold text-emerald-400 truncate">
            {totals.weekCount} this wk • {totals.totalSets.toLocaleString()} sets
          </p>
        </div>

        <div className="rounded-xl sm:rounded-2xl border border-accent/25 bg-[#121216] p-2.5 sm:p-4">
          <p className="text-[8px] sm:text-[9px] font-black uppercase tracking-[0.16em] text-[#8E8E98]">
            TOTAL WEIGHT
          </p>
          <p className="mt-0.5 sm:mt-1 font-display italic text-2xl sm:text-3xl font-black leading-none text-accent">
            {totals.totalWeight.toLocaleString()}
          </p>
          <p className="mt-0.5 sm:mt-1 font-mono-num text-[9px] sm:text-[10px] font-bold text-[#8E8E98]">
            {unit} lifted
          </p>
        </div>

        <div
          className="rounded-xl sm:rounded-2xl border border-white/10 bg-[#121216] p-2.5 sm:p-4"
          title="Net active calories burned above resting metabolism"
        >
          <p className="text-[8px] sm:text-[9px] font-black uppercase tracking-[0.16em] text-[#8E8E98]">
            ACTIVE BURN
          </p>
          <p className="mt-0.5 sm:mt-1 font-display italic text-2xl sm:text-3xl font-black leading-none text-[#FF6B6B]">
            ~{totals.totalCalories.toLocaleString()}
          </p>
          <p className="mt-0.5 sm:mt-1 font-mono-num text-[9px] sm:text-[10px] font-bold text-[#8E8E98]">
            extra kcal
          </p>
        </div>

        <div className="rounded-xl sm:rounded-2xl border border-white/10 bg-[#121216] p-2.5 sm:p-4">
          <p className="text-[8px] sm:text-[9px] font-black uppercase tracking-[0.16em] text-[#8E8E98]">
            TIME TRAINED
          </p>
          <p className="mt-0.5 sm:mt-1 font-display italic text-2xl sm:text-3xl font-black leading-none text-white">
            {formatTotalTrainingTime(totals.totalSeconds)}
          </p>
          <p className="mt-0.5 sm:mt-1 font-mono-num text-[9px] sm:text-[10px] font-bold text-[#8E8E98]">
            {totals.count > 0
              ? `~${Math.round(totals.totalSeconds / 60 / totals.count)}m avg`
              : 'tracked live'}
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      {sortedSessions.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex w-full sm:w-auto overflow-x-auto rounded-xl border border-white/10 bg-[#121216] p-1 gap-1">
            {(
              [
                { id: 'ALL', label: `All (${sortedSessions.length})` },
                { id: 'LIFT', label: 'Lifting' },
                { id: 'CLASS', label: 'Classes' },
                { id: 'CARDIO', label: 'Cardio' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFilter(opt.id)}
                className={`flex-1 sm:flex-initial shrink-0 rounded-lg px-2.5 sm:px-3 py-1.5 text-[10px] font-black uppercase tracking-wider transition-all ${
                  filter === opt.id
                    ? 'bg-accent text-accent-ink'
                    : 'text-[#8E8E98] hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <span className="hidden sm:inline text-[11px] font-semibold text-[#7A7A86]">
            Tap any workout to expand full set-by-set details
          </span>
        </div>
      )}

      {/* Most-Recent-First Summary Feed */}
      {filteredSessions.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-white/15 bg-[#121216] p-10 text-center space-y-3">
          <History className="w-9 h-9 text-accent mx-auto" />
          <h2 className="font-display italic text-2xl font-black uppercase text-white">
            {sortedSessions.length === 0
              ? 'NO WORKOUTS LOGGED YET'
              : 'NO SESSIONS IN THIS FILTER'}
          </h2>
          <p className="text-xs text-[#8E8E98] max-w-sm mx-auto">
            {sortedSessions.length === 0
              ? 'Every workout you finish automatically lands here with total weight lifted, calories burned, exact time, sets, and XP.'
              : 'Switch back to All to view your logged sessions.'}
          </p>
          {sortedSessions.length === 0 && (
            <button
              type="button"
              onClick={onStartSessionTab}
              className="rounded-xl bg-accent px-5 py-2.5 font-display text-lg font-black uppercase text-accent-ink"
            >
              Start Your First Session
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredSessions.map((s) => {
            const isExpanded = expandedId === s.id;
            const isDemo = s.id.startsWith('demo-');
            const isClass = s.tag === 'GROUP CLASS' || Boolean(s.groupClass);
            const isToday = isSameLocalDay(s.completedAt, nowDate);
            const kcal = getSessionActiveCalories(s, settings);
            const xp = isDemo ? 0 : calculateSessionXP(s, unit);
            const completedExercises = s.exercises.filter(
              (ex) => !ex.skipped && ex.sets.some((st) => st.completed)
            );
            const dt = new Date(s.completedAt);
            const dateStr = dt.toLocaleDateString(undefined, {
              weekday: 'short',
              month: 'short',
              day: 'numeric',
            });
            const timeStr = dt.toLocaleTimeString([], {
              hour: 'numeric',
              minute: '2-digit',
            });

            return (
              <article
                key={s.id}
                className={`rounded-3xl border transition-colors overflow-hidden ${
                  isExpanded
                    ? 'border-accent/50 bg-[#13131A]'
                    : isToday
                    ? 'border-emerald-500/35 bg-[#101513] hover:border-emerald-400/60'
                    : 'border-white/10 bg-[#121216] hover:border-white/20'
                }`}
              >
                {/* Summary Row Header (Clickable to expand details) */}
                <button
                  type="button"
                  onClick={() => {
                    setConfirmDeleteId(null);
                    setExpandedId(isExpanded ? null : s.id);
                  }}
                  className="w-full p-4 sm:p-5 text-left space-y-3"
                >
                  {/* Top Meta Row: Date + Tag + PRs + XP + Chevron */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {isToday && (
                          <span className="rounded bg-emerald-500 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-widest text-[#09090B]">
                            TODAY
                          </span>
                        )}
                        <span className="font-mono-num text-[11px] font-bold uppercase tracking-wider text-[#A1A1AA]">
                          {dateStr} • {timeStr}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider ${
                            isClass
                              ? 'bg-accent/20 text-accent'
                              : 'bg-white/8 text-white/80'
                          }`}
                        >
                          {isClass ? (
                            <Sparkles className="w-2.5 h-2.5" />
                          ) : (
                            <Dumbbell className="w-2.5 h-2.5" />
                          )}
                          {s.tag}
                        </span>
                        {s.prs.length > 0 && (
                          <span className="inline-flex items-center gap-1 rounded bg-[#FF2A3C]/20 px-1.5 py-0.5 text-[9px] font-black uppercase text-[#FF6B6B]">
                            <Trophy className="w-2.5 h-2.5" />
                            {s.prs.length} PR{s.prs.length > 1 ? 's' : ''}
                          </span>
                        )}
                        {xp > 0 && (
                          <span className="inline-flex items-center gap-0.5 rounded bg-accent/15 px-1.5 py-0.5 font-mono-num text-[9px] font-black text-accent">
                            <Zap className="w-2.5 h-2.5" />+{xp} XP
                          </span>
                        )}
                        {isDemo && (
                          <span className="rounded bg-white/10 px-1.5 py-0.5 text-[9px] font-black uppercase text-white/70">
                            SAMPLE
                          </span>
                        )}
                      </div>

                      <h2 className="font-display italic text-2xl sm:text-3xl font-black uppercase leading-tight text-white">
                        {s.routineName.replace(/\s*\/\/\s*/g, ' — ')}
                      </h2>
                    </div>

                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/6 text-[#9A9AA6]">
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </span>
                  </div>

                  {/* 4 Key Summary Stats Grid (Weight, Calories, Time, Sets/Effort) */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <div className="rounded-2xl border border-white/6 bg-[#0B0B10] px-3 py-2">
                      <p className="text-[8px] font-black uppercase tracking-widest text-[#7A7A86]">
                        {isClass ? 'EFFORT' : 'TOTAL WEIGHT'}
                      </p>
                      <p
                        className={`mt-0.5 font-mono-num text-sm sm:text-base font-black ${
                          isClass && s.groupClass
                            ? (s.groupClass.effortRating ??
                                (s.groupClass.effortScore <= 5
                                  ? 'easy'
                                  : s.groupClass.effortScore <= 7
                                  ? 'medium'
                                  : 'challenging')) === 'easy'
                              ? 'text-emerald-400'
                              : (s.groupClass.effortRating ??
                                  (s.groupClass.effortScore <= 7 ? 'medium' : 'challenging')) ===
                                'medium'
                              ? 'text-accent'
                              : 'text-[#FF6B6B]'
                            : 'text-accent'
                        }`}
                      >
                        {isClass && s.groupClass
                          ? `${(
                              s.groupClass.effortRating ??
                              (s.groupClass.effortScore <= 5
                                ? 'easy'
                                : s.groupClass.effortScore <= 7
                                ? 'medium'
                                : 'challenging')
                            ).toUpperCase()} (${s.groupClass.effortScore}/10)`
                          : s.totalVolume > 0
                          ? `${s.totalVolume.toLocaleString()} ${unit}`
                          : 'Cardio'}
                      </p>
                    </div>

                    <div className="rounded-2xl border border-white/6 bg-[#0B0B10] px-3 py-2">
                      <p className="text-[8px] font-black uppercase tracking-widest text-[#7A7A86]">
                        {isClass && s.groupClass?.customCalories
                          ? 'ACTIVE CALORIES (LOGGED)'
                          : 'ACTIVE CALORIES'}
                      </p>
                      <p className="mt-0.5 font-mono-num text-sm sm:text-base font-black text-[#FF6B6B] inline-flex items-center gap-1">
                        <Flame className="w-3.5 h-3.5 shrink-0" />
                        {isClass && s.groupClass?.customCalories ? '' : '~'}
                        {kcal.toLocaleString()} kcal
                      </p>
                    </div>

                    <div className="rounded-2xl border border-white/6 bg-[#0B0B10] px-3 py-2">
                      <p className="text-[8px] font-black uppercase tracking-widest text-[#7A7A86]">
                        TOTAL TIME
                      </p>
                      <p className="mt-0.5 font-mono-num text-sm sm:text-base font-black text-white inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-accent shrink-0" />
                        {isClass && s.groupClass
                          ? `${s.groupClass.durationMinutes} min`
                          : formatClock(s.durationSeconds)}
                      </p>
                    </div>

                    <div className="rounded-2xl border border-white/6 bg-[#0B0B10] px-3 py-2">
                      <p className="text-[8px] font-black uppercase tracking-widest text-[#7A7A86]">
                        {isClass ? 'CLASS TYPE' : 'SETS • REPS'}
                      </p>
                      <p className="mt-0.5 truncate font-mono-num text-sm sm:text-base font-black text-white">
                        {isClass && s.groupClass
                          ? s.groupClass.className
                          : `${s.totalSets} sets • ${s.totalReps} reps`}
                      </p>
                    </div>
                  </div>

                  {/* Quick Exercise / Muscle Pills Preview */}
                  {!isExpanded && completedExercises.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {completedExercises.map((ex) => (
                        <span
                          key={ex.id}
                          className="inline-flex items-center gap-1 rounded-lg border border-white/8 bg-white/[0.04] px-2 py-0.5 text-[10px] font-bold text-white/80"
                        >
                          {ex.exerciseName}
                          {ex.effort && (
                            <span
                              className={`text-[8px] font-black uppercase ${
                                ex.effort === 'easy'
                                  ? 'text-emerald-400'
                                  : ex.effort === 'medium'
                                  ? 'text-accent'
                                  : 'text-[#FF6B6B]'
                              }`}
                            >
                              • {ex.effort}
                            </span>
                          )}
                        </span>
                      ))}
                    </div>
                  )}
                </button>

                {/* Expanded Set-By-Set Breakdown */}
                {isExpanded && (
                  <div className="border-t border-white/8 bg-[#0C0C11] px-4 sm:px-5 py-4 space-y-3.5">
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

                    {completedExercises.length > 0 && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                        {completedExercises.map((ex) => {
                          const done = ex.sets.filter((st) => st.completed);
                          const isCardio = ex.trackingMode === 'distance_time';
                          const distUnit = unit === 'kg' ? 'km' : 'mi';
                          const exVol = getEffectiveExerciseVolume(ex, effBw, true);

                          return (
                            <div
                              key={ex.id}
                              className="rounded-2xl border border-white/8 bg-[#13131A] p-3 space-y-1.5"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <span className="truncate text-xs font-black uppercase text-white">
                                    {ex.exerciseName}
                                  </span>
                                  {ex.effort && (
                                    <span
                                      className={`shrink-0 rounded px-1.5 py-0.5 text-[9px] font-black uppercase ${
                                        ex.effort === 'easy'
                                          ? 'bg-emerald-500/20 text-emerald-300'
                                          : ex.effort === 'medium'
                                          ? 'bg-accent/20 text-accent'
                                          : 'bg-[#FF2A3C]/20 text-[#FF6B6B]'
                                      }`}
                                    >
                                      {ex.effort}
                                    </span>
                                  )}
                                </div>
                                <span className="shrink-0 font-mono-num text-[11px] font-bold text-accent">
                                  {isCardio
                                    ? `${done[0]?.weight ?? 0} ${distUnit}`
                                    : `${exVol.toLocaleString()} ${unit}`}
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
                                      className="rounded-lg bg-white/6 px-2 py-1 font-mono-num text-[11px] text-white/90"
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
                      </div>
                    )}

                    {/* Edit Duration (recalculates active kcal) + Safe 2-Tap Delete */}
                    <div className="pt-2 border-t border-white/8 flex flex-wrap items-center justify-between gap-2">
                      {editingDurationId === s.id && onUpdateSessionDuration ? (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            const mins = Number(durationDraftMins);
                            if (Number.isFinite(mins) && mins >= 1) {
                              onUpdateSessionDuration(s.id, mins);
                            }
                            setEditingDurationId(null);
                          }}
                          className="flex flex-wrap items-center gap-1.5"
                        >
                          <label className="text-[10px] font-black uppercase tracking-wider text-accent">
                            Fix Duration:
                          </label>
                          <input
                            type="number"
                            min={1}
                            max={360}
                            value={durationDraftMins}
                            onChange={(e) => setDurationDraftMins(e.target.value)}
                            className="w-16 rounded-lg border border-accent/50 bg-[#0B0B10] px-2 py-1 font-mono-num text-xs font-black text-white focus:outline-none"
                            aria-label="Workout duration in minutes"
                            autoFocus
                          />
                          <span className="text-[11px] font-bold text-[#8E8E98]">min</span>
                          <button
                            type="submit"
                            className="rounded-lg bg-accent px-2.5 py-1 text-[11px] font-black uppercase text-accent-ink"
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingDurationId(null)}
                            className="rounded-lg bg-white/10 px-2.5 py-1 text-[11px] font-bold text-white"
                          >
                            Cancel
                          </button>
                        </form>
                      ) : (
                        <span className="font-mono-num text-[10px] text-[#6E6E78]">
                          Started{' '}
                          {new Date(s.startedAt).toLocaleTimeString([], {
                            hour: 'numeric',
                            minute: '2-digit',
                          })}{' '}
                          → Finished {timeStr}
                        </span>
                      )}

                      <div className="flex items-center gap-1.5">
                        {onUpdateSessionDuration &&
                          editingDurationId !== s.id &&
                          confirmDeleteId !== s.id && (
                            <button
                              type="button"
                              onClick={() => {
                                setConfirmDeleteId(null);
                                setEditingDurationId(s.id);
                                setDurationDraftMins(
                                  String(Math.max(1, Math.round((s.durationSeconds || 60) / 60)))
                                );
                              }}
                              className="inline-flex items-center gap-1 rounded-lg border border-white/12 bg-white/5 px-2.5 py-1.5 text-[11px] font-bold text-white/85 hover:border-accent/50 hover:text-accent"
                              title="Fix workout duration & recalculate active calories"
                            >
                              <Pencil className="w-3 h-3" />
                              Edit Time
                            </button>
                          )}

                        {confirmDeleteId === s.id ? (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded-lg bg-white/10 px-2.5 py-1.5 text-[11px] font-bold text-white"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setConfirmDeleteId(null);
                                setExpandedId(null);
                                onDeleteSession(s.id);
                              }}
                              className="rounded-lg bg-[#FF2A3C] px-3 py-1.5 text-[11px] font-black uppercase text-white"
                            >
                              Confirm Delete
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingDurationId(null);
                              setConfirmDeleteId(s.id);
                            }}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#FF2A3C]/12 px-3 py-1.5 text-[11px] font-bold text-[#FF6B6B] hover:bg-[#FF2A3C]/20"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Delete
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
