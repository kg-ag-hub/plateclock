import {
  Activity,
  BarChart3,
  Dumbbell,
  Minus,
  Play,
  Search,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { calcEffectiveWeight, getEffectiveExerciseVolume } from '../lib/bodyweight';
import type { AppSettings, EffortRating, MuscleGroup, StickFigureKind, WorkoutRoutine, WorkoutSession } from '../types';
import { ExerciseStickFigure } from './ExerciseStickFigure';

interface AnalyticsViewProps {
  sessions: WorkoutSession[];
  routines: WorkoutRoutine[];
  settings: AppSettings;
  onStartSessionTab: () => void;
}

interface ExercisePoint {
  sessionId: string;
  dateIso: string;
  dateShort: string;
  volume: number; // total weight lifted in that session (or distance for cardio)
  setsCount: number;
  repsCount: number;
  topLoad: number;
  topReps: number;
  effort?: EffortRating;
}

interface PlannedTarget {
  volume: number;
  setsCount: number;
  repsCount: number;
  topLoad: number;
  topReps: number;
}

interface ExerciseSeries {
  exerciseId: string;
  exerciseName: string;
  muscle: MuscleGroup;
  figure?: StickFigureKind;
  isCardio: boolean;
  points: ExercisePoint[];
  latestVolume: number;
  plannedVolume: number; // reflects active Plan target (or flat at latest if not in active Plan)
  plannedTarget: PlannedTarget | null;
  bestVolume: number;
  deltaPct: number | null; // latest vs previous session
  overallDeltaPct: number | null; // latest vs first session
}

function formatCompactVal(val: number, isCardio: boolean): string {
  if (isCardio) return val.toFixed(1);
  if (val >= 10000) return `${(val / 1000).toFixed(1)}k`;
  return val.toLocaleString();
}

function getEffortVisual(effort?: EffortRating) {
  if (effort === 'easy') {
    return {
      fillTop: '#10B981',
      fillBottom: '#065F46',
      stroke: '#34D399',
      textClass: 'text-emerald-400',
      badgeClass: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
      barGradientClass: 'from-emerald-600/80 to-emerald-400',
      label: 'EASY',
      rank: 1,
    };
  }
  if (effort === 'medium') {
    return {
      fillTop: '#FFB800',
      fillBottom: '#B45309',
      stroke: '#FCD34D',
      textClass: 'text-accent',
      badgeClass: 'border-accent/40 bg-accent/15 text-accent',
      barGradientClass: 'from-amber-600/80 to-accent',
      label: 'MEDIUM',
      rank: 2,
    };
  }
  if (effort === 'challenging') {
    return {
      fillTop: '#FF4D5E',
      fillBottom: '#991B1B',
      stroke: '#FF8591',
      textClass: 'text-[#FF6B6B]',
      badgeClass: 'border-[#FF2A3C]/45 bg-[#FF2A3C]/18 text-[#FF6B6B]',
      barGradientClass: 'from-red-700/85 to-[#FF4D5E]',
      label: 'CHALLENGING',
      rank: 3,
    };
  }
  return {
    fillTop: '#7B879B',
    fillBottom: '#3B4252',
    stroke: '#A3B0C2',
    textClass: 'text-[#A8B3C5]',
    badgeClass: 'border-white/15 bg-white/8 text-[#B4BDCB]',
    barGradientClass: 'from-slate-600/80 to-slate-400',
    label: 'UNRATED',
    rank: 0,
  };
}

function getSessionEffortAverage(session: WorkoutSession): EffortRating | undefined {
  const scores: number[] = [];
  for (const ex of session.exercises) {
    if (ex.skipped || !ex.effort) continue;
    scores.push(ex.effort === 'easy' ? 1 : ex.effort === 'medium' ? 2 : 3);
  }
  if (scores.length === 0) return undefined;
  const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
  if (avg >= 2.4) return 'challenging';
  if (avg >= 1.6) return 'medium';
  return 'easy';
}

function ExerciseVolumeChart({
  series,
  unit,
}: {
  series: ExerciseSeries;
  unit: 'lbs' | 'kg';
}) {
  // Show up to the 7 most recent logged sessions + 5 projected future weeks so bars stay crisp & tappable
  const visibleActuals = series.points.slice(-7);
  const actualCount = visibleActuals.length;
  const lastActual = visibleActuals[actualCount - 1];
  const prevActual = actualCount >= 2 ? visibleActuals[actualCount - 2] : null;

  // Build 5 projected future weeks (+7d, +14d, +21d, +28d, +35d) from the latest logged date
  const projectedPoints: Array<ExercisePoint & { isProjected: true; weekAhead: number }> = (() => {
    const baseMs = lastActual ? new Date(lastActual.dateIso).getTime() : Date.now();
    const weekMs = 7 * 24 * 60 * 60 * 1000;
    const plan = series.plannedTarget;
    return [1, 2, 3, 4, 5].map((wk) => {
      const dt = new Date(baseMs + wk * weekMs);
      return {
        sessionId: `proj-${series.exerciseId}-w${wk}`,
        dateIso: dt.toISOString(),
        dateShort: dt.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
        volume: series.plannedVolume,
        setsCount: plan?.setsCount ?? lastActual?.setsCount ?? 3,
        repsCount: plan?.repsCount ?? lastActual?.repsCount ?? 0,
        topLoad: plan?.topLoad ?? lastActual?.topLoad ?? 0,
        topReps: plan?.topReps ?? lastActual?.topReps ?? 0,
        isProjected: true,
        weekAhead: wk,
      };
    });
  })();

  const allPoints: Array<ExercisePoint & { isProjected?: boolean; weekAhead?: number }> = [
    ...visibleActuals,
    ...projectedPoints,
  ];

  const [selectedIdx, setSelectedIdx] = useState<number>(actualCount - 1);
  const safeIdx = Math.min(Math.max(0, selectedIdx), allPoints.length - 1);
  const activePoint = allPoints[safeIdx];
  const unitLabel = series.isCardio ? (unit === 'kg' ? 'km' : 'mi') : unit;

  const W = 320;
  const H = 136;
  const PAD_L = 10;
  const PAD_R = 10;
  const PAD_T = 22;
  const PAD_B = 22;
  const plotW = W - PAD_L - PAD_R;
  const plotH = H - PAD_T - PAD_B;
  const baseY = PAD_T + plotH;

  // Scale bars honestly from 0 so flat volume stays visibly flat while effort colors shift!
  const rawMax = Math.max(...allPoints.map((p) => p.volume), 1);
  const maxVal = rawMax * 1.18;

  const slotW = plotW / allPoints.length;
  const barW = Math.min(28, Math.max(12, slotW * 0.66));

  const bars = allPoints.map((p, i) => {
    const cx = PAD_L + slotW * i + slotW / 2;
    const x = cx - barW / 2;
    const barH = Math.max(6, (p.volume / maxVal) * plotH);
    const y = baseY - barH;
    return { x, y, cx, width: barW, height: barH, point: p };
  });

  const volTol = series.isCardio ? 0.05 : 1;
  const isGoalRaised = series.plannedVolume > series.latestVolume + volTol;
  const isPlanAdjusted =
    Math.abs(series.plannedVolume - series.latestVolume) > volTol ||
    Boolean(
      series.plannedTarget &&
        lastActual &&
        (series.plannedTarget.topLoad !== lastActual.topLoad ||
          series.plannedTarget.topReps !== lastActual.topReps ||
          series.plannedTarget.setsCount !== lastActual.setsCount)
    );

  const isUp = series.deltaPct !== null && series.deltaPct > 0.5;
  const isDown = series.deltaPct !== null && series.deltaPct < -0.5;

  // Detect "flat weight but getting easier" (e.g. Red -> Yellow -> Green!)
  const prevRank = prevActual ? getEffortVisual(prevActual.effort).rank : 0;
  const lastRank = lastActual ? getEffortVisual(lastActual.effort).rank : 0;
  const gotEasierAtSameLoad =
    prevRank > 0 &&
    lastRank > 0 &&
    lastRank < prevRank &&
    series.deltaPct !== null &&
    Math.abs(series.deltaPct) <= 5;

  const activeEffortVis = getEffortVisual(activePoint.effort);
  const latestEffortVis = getEffortVisual(lastActual?.effort);
  const idPrefix = series.exerciseId.replace(/[^a-z0-9]/gi, '');

  // Divider line between actual logged bars and 5-week projected bars
  const dividerX =
    actualCount > 0 && actualCount < allPoints.length
      ? PAD_L + slotW * actualCount
      : null;

  return (
    <div className="rounded-2xl sm:rounded-3xl border border-white/10 bg-[#121216] p-3 sm:p-4 flex flex-col justify-between gap-2.5 sm:gap-3 hover:border-white/20 transition-colors">
      {/* Header Row: Stick Figure + Title + Effort/Trend Badge */}
      <div className="flex items-start justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          {series.figure && (
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-[#0B0B0F]">
              <ExerciseStickFigure kind={series.figure} className="w-8 h-8" />
            </div>
          )}
          <div className="min-w-0">
            <h3 className="truncate font-display italic text-xl font-black uppercase leading-tight text-white">
              {series.exerciseName}
            </h3>
            <p className="text-[9px] font-black uppercase tracking-[0.16em] text-[#7A7A86]">
              {series.muscle} • {series.points.length}{' '}
              {series.points.length === 1 ? 'SESSION' : 'SESSIONS'}
            </p>
          </div>
        </div>

        {/* Trend + Effort Pill */}
        <div className="flex flex-col items-end gap-1 shrink-0">
          {gotEasierAtSameLoad ? (
            <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/45 bg-emerald-500/18 px-2 py-1 text-[9px] font-black uppercase tracking-wider text-emerald-300">
              GETTING EASIER
            </span>
          ) : series.deltaPct === null ? (
            <span
              className={`rounded-lg border px-2 py-1 text-[9px] font-black uppercase tracking-wider ${latestEffortVis.badgeClass}`}
            >
              {lastActual?.effort ? latestEffortVis.label : 'BASELINE'}
            </span>
          ) : isUp ? (
            <span className="inline-flex items-center gap-0.5 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-2 py-1 font-mono-num text-[10px] font-black text-emerald-300">
              <TrendingUp className="w-3 h-3" />+{series.deltaPct.toFixed(1)}%
            </span>
          ) : isDown ? (
            <span className="inline-flex items-center gap-0.5 rounded-lg border border-[#FF2A3C]/40 bg-[#FF2A3C]/15 px-2 py-1 font-mono-num text-[10px] font-black text-[#FF6B6B]">
              <TrendingDown className="w-3 h-3" />
              {series.deltaPct.toFixed(1)}%
            </span>
          ) : (
            <span className="inline-flex items-center gap-0.5 rounded-lg border border-white/12 bg-white/6 px-2 py-1 font-mono-num text-[10px] font-black text-[#C4C4CC]">
              <Minus className="w-3 h-3" />
              FLAT VOL
            </span>
          )}
        </div>
      </div>

      {/* Selected / Latest Session Stat Bar */}
      <div className="grid grid-cols-3 gap-1.5 rounded-2xl border border-white/6 bg-[#0B0B10] px-3 py-2">
        <div>
          <p className="text-[8px] font-black uppercase tracking-wider text-[#7A7A86]">
            {activePoint.isProjected
              ? `PROJ • ${activePoint.dateShort}`
              : safeIdx === actualCount - 1
              ? 'LATEST VOL'
              : activePoint.dateShort}
          </p>
          <p
            className={`font-mono-num text-sm font-black leading-tight ${
              activePoint.isProjected ? 'text-white/85' : activeEffortVis.textClass
            }`}
          >
            {formatCompactVal(activePoint.volume, series.isCardio)}{' '}
            <span className="text-[10px] font-bold text-[#8E8E98]">{unitLabel}</span>
          </p>
        </div>
        <div>
          <p className="text-[8px] font-black uppercase tracking-wider text-[#7A7A86]">
            {activePoint.isProjected ? 'FORECAST' : 'EFFORT'}
          </p>
          <p
            className={`font-mono-num text-xs font-black uppercase leading-tight mt-0.5 ${
              activePoint.isProjected ? 'text-[#B4BDCB]' : activeEffortVis.textClass
            }`}
          >
            {activePoint.isProjected
              ? isGoalRaised
                ? 'PLAN UP'
                : isPlanAdjusted
                ? 'PLAN SET'
                : 'FLAT PLAN'
              : activeEffortVis.label}
          </p>
        </div>
        <div>
          <p className="text-[8px] font-black uppercase tracking-wider text-[#7A7A86]">
            {series.isCardio ? 'TIME' : 'TOP SET'}
          </p>
          <p className="font-mono-num text-sm font-black text-white leading-tight">
            {series.isCardio
              ? `${activePoint.repsCount}m`
              : `${activePoint.topLoad}×${activePoint.topReps}`}
          </p>
        </div>
      </div>

      {/* SVG Effort-Color-Coded Bar Graph (Actuals + 5-Week Plan Projection) */}
      <div className="rounded-2xl border border-white/6 bg-[#0A0A0E] px-2 pt-2 pb-1">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-[132px] overflow-visible">
          <defs>
            {(['easy', 'medium', 'challenging', 'unrated'] as const).map((tier) => {
              const vis = getEffortVisual(tier === 'unrated' ? undefined : tier);
              return (
                <linearGradient
                  key={tier}
                  id={`bar-${idPrefix}-${tier}`}
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop offset="0%" stopColor={vis.fillTop} stopOpacity="0.98" />
                  <stop offset="100%" stopColor={vis.fillBottom} stopOpacity="0.72" />
                </linearGradient>
              );
            })}
          </defs>

          {/* Subtle horizontal reference gridlines */}
          {[0, 0.5, 1].map((frac) => {
            const gy = PAD_T + plotH * frac;
            return (
              <line
                key={frac}
                x1={PAD_L}
                y1={gy}
                x2={W - PAD_R}
                y2={gy}
                stroke={frac === 1 ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.05)'}
                strokeDasharray={frac === 1 ? undefined : '3 3'}
              />
            );
          })}

          {/* Subtle vertical divider between Actual Sessions and +5w Projection */}
          {dividerX !== null && (
            <line
              x1={dividerX}
              y1={PAD_T - 2}
              x2={dividerX}
              y2={baseY}
              stroke="rgba(255,255,255,0.14)"
              strokeDasharray="2 3"
            />
          )}

          {/* Effort-Coded Bars */}
          {bars.map((b, idx) => {
            const isProj = Boolean(b.point.isProjected);
            const isActive = idx === safeIdx;
            const tierKey = b.point.effort ?? 'unrated';
            const vis = getEffortVisual(b.point.effort);
            const showDateLabel =
              allPoints.length <= 7 ||
              idx === 0 ||
              idx === actualCount - 1 ||
              idx === allPoints.length - 1 ||
              isActive;

            return (
              <g
                key={b.point.sessionId}
                onClick={() => setSelectedIdx(idx)}
                className="cursor-pointer"
              >
                {/* Generous invisible hit column for easy thumb tapping */}
                <rect
                  x={b.cx - slotW / 2}
                  y={PAD_T}
                  width={slotW}
                  height={plotH + PAD_B}
                  fill="transparent"
                />

                {isProj ? (
                  /* Projected future week: neutral dashed ghost bar (never effort-colored) */
                  <rect
                    x={b.x}
                    y={b.y}
                    width={b.width}
                    height={b.height}
                    rx="4"
                    fill={
                      isActive
                        ? 'rgba(255,255,255,0.14)'
                        : 'rgba(255,255,255,0.05)'
                    }
                    stroke={
                      isActive
                        ? 'rgba(255,255,255,0.82)'
                        : 'rgba(255,255,255,0.32)'
                    }
                    strokeWidth={isActive ? '1.8' : '1.2'}
                    strokeDasharray="3 2.5"
                  />
                ) : (
                  /* Actual logged session: solid effort-colored bar */
                  <>
                    <rect
                      x={b.x}
                      y={b.y}
                      width={b.width}
                      height={b.height}
                      rx="4"
                      fill={`url(#bar-${idPrefix}-${tierKey})`}
                      stroke={isActive ? '#FFFFFF' : vis.stroke}
                      strokeWidth={isActive ? '1.8' : '0.8'}
                      opacity={isActive ? 1 : 0.88}
                    />
                    {/* Crisp top cap bar for premium studio look */}
                    <rect
                      x={b.x + 1}
                      y={b.y + 1}
                      width={Math.max(2, b.width - 2)}
                      height="3"
                      rx="1.5"
                      fill={vis.stroke}
                      opacity="0.95"
                    />
                  </>
                )}

                {/* Value readout above selected bar */}
                {isActive && (
                  <text
                    x={Math.max(38, Math.min(W - 38, b.cx))}
                    y={Math.max(12, b.y - 7)}
                    textAnchor="middle"
                    fill={isProj ? '#D4D4DC' : '#FFFFFF'}
                    fontSize="9"
                    fontWeight="900"
                    fontFamily="monospace"
                  >
                    {isProj ? 'PLAN ' : ''}
                    {formatCompactVal(b.point.volume, series.isCardio)} {unitLabel}
                  </text>
                )}

                {/* Subtle plan target readout above middle forecast bar when plan differs from last session */}
                {!activePoint.isProjected &&
                  isPlanAdjusted &&
                  idx === actualCount + 2 && (
                    <text
                      x={Math.max(42, Math.min(W - 42, b.cx))}
                      y={Math.max(12, b.y - 7)}
                      textAnchor="middle"
                      fill="#9CA3AF"
                      fontSize="8.5"
                      fontWeight="800"
                      fontFamily="monospace"
                    >
                      PLAN {formatCompactVal(b.point.volume, series.isCardio)} {unitLabel}
                    </text>
                  )}

                {/* Date label below bar */}
                {showDateLabel && (
                  <text
                    x={Math.max(18, Math.min(W - 18, b.cx))}
                    y={H - 5}
                    textAnchor="middle"
                    fill={isActive ? '#FFFFFF' : isProj ? '#5E5E6B' : '#8E8E98'}
                    fontSize="8"
                    fontWeight={isActive ? '800' : '700'}
                    fontFamily="monospace"
                  >
                    {b.point.dateShort}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Micro Footer */}
      <div className="flex items-center justify-between gap-2 text-[10px] font-bold text-[#8E8E98]">
        <span className="truncate">
          {activePoint.isProjected
            ? `Week +${activePoint.weekAhead} (${activePoint.dateShort}) • Plan: ${activePoint.setsCount} sets • ${
                series.isCardio
                  ? `${activePoint.repsCount}m`
                  : `${activePoint.topLoad}×${activePoint.topReps}`
              }`
            : `${activePoint.dateShort} • ${activePoint.setsCount} sets • ${activePoint.repsCount} reps`}
        </span>
        {!activePoint.isProjected && activePoint.effort ? (
          <span className={`shrink-0 uppercase font-black ${activeEffortVis.textClass}`}>
            {activePoint.effort === 'easy'
              ? 'EASY • READY TO BUMP'
              : activePoint.effort === 'medium'
              ? 'MEDIUM • SOLID GROOVE'
              : 'CHALLENGING • HOLD & OWN'}
          </span>
        ) : (
          <span className="shrink-0 text-[#6E6E78]">
            {activePoint.isProjected ? '+5w forecast' : 'Rate effort next run'}
          </span>
        )}
      </div>
    </div>
  );
}

export function AnalyticsView({
  sessions,
  routines,
  settings,
  onStartSessionTab,
}: AnalyticsViewProps) {
  const [muscleFilter, setMuscleFilter] = useState<'ALL' | MuscleGroup>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const unit = settings.unit;
  const effBw = settings.bodyWeight > 0 ? settings.bodyWeight : 185;

  // Real sessions sorted oldest -> newest for chronological charts
  const chronologicalSessions = useMemo(
    () =>
      sessions
        .filter((s) => !s.id.startsWith('demo-'))
        .sort(
          (a, b) => new Date(a.completedAt).getTime() - new Date(b.completedAt).getTime()
        ),
    [sessions]
  );

  // Build per-exercise total weight (volume) series across all logged sessions
  const exerciseSeriesList = useMemo<ExerciseSeries[]>(() => {
    const map = new Map<
      string,
      {
        exerciseId: string;
        exerciseName: string;
        muscle: MuscleGroup;
        figure?: StickFigureKind;
        isCardio: boolean;
        points: ExercisePoint[];
      }
    >();

    for (const s of chronologicalSessions) {
      const dateShort = new Date(s.completedAt).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
      });

      for (const ex of s.exercises) {
        if (ex.skipped) continue;
        const doneSets = ex.sets.filter((st) => st.completed);
        if (doneSets.length === 0) continue;

        const isCardio = ex.trackingMode === 'distance_time';
        const volume = isCardio
          ? Number(doneSets.reduce((sum, st) => sum + (st.weight || 0), 0).toFixed(2))
          : getEffectiveExerciseVolume(ex, effBw, true);

        const repsCount = doneSets.reduce((sum, st) => sum + (st.reps || 0), 0);
        let topLoad = 0;
        let topReps = 0;
        for (const st of doneSets) {
          const load = isCardio
            ? st.weight
            : calcEffectiveWeight(st.weight, effBw, ex.bwPercent);
          if (load > topLoad || (load === topLoad && st.reps > topReps)) {
            topLoad = load;
            topReps = st.reps;
          }
        }

        const existing = map.get(ex.exerciseId) ?? {
          exerciseId: ex.exerciseId,
          exerciseName: ex.exerciseName,
          muscle: ex.muscle,
          figure: ex.figure,
          isCardio,
          points: [],
        };

        existing.points.push({
          sessionId: s.id,
          dateIso: s.completedAt,
          dateShort,
          volume,
          setsCount: doneSets.length,
          repsCount,
          topLoad,
          topReps,
          effort: ex.effort,
        });
        map.set(ex.exerciseId, existing);
      }
    }

    // Index current active Plan targets per exercise (volume, sets, reps, top set)
    // Forecast always tracks your live Workout Plan; falls back to flat at latest if removed from Plan.
    const plannedByExercise = new Map<string, PlannedTarget>();
    for (const rt of routines) {
      for (const re of rt.exercises) {
        if (re.sets.length === 0) continue;
        const seriesEntry = map.get(re.exerciseId);
        const isCardio = seriesEntry?.isCardio ?? rt.tag === 'RUN / CARDIO';
        const volume = isCardio
          ? Number(re.sets.reduce((sum, st) => sum + (st.weight || 0), 0).toFixed(2))
          : re.sets.reduce(
              (sum, st) =>
                sum + Math.round(calcEffectiveWeight(st.weight, effBw, re.bwPercent) * st.reps),
              0
            );
        const repsCount = re.sets.reduce((sum, st) => sum + (st.reps || 0), 0);
        let topLoad = 0;
        let topReps = 0;
        for (const st of re.sets) {
          const load = isCardio
            ? st.weight
            : calcEffectiveWeight(st.weight, effBw, re.bwPercent);
          if (load > topLoad || (load === topLoad && st.reps > topReps)) {
            topLoad = load;
            topReps = st.reps;
          }
        }
        const prevBest = plannedByExercise.get(re.exerciseId);
        if (!prevBest || volume > prevBest.volume) {
          plannedByExercise.set(re.exerciseId, {
            volume,
            setsCount: re.sets.length,
            repsCount,
            topLoad,
            topReps,
          });
        }
      }
    }

    return Array.from(map.values())
      .map((entry) => {
        const latest = entry.points[entry.points.length - 1]?.volume ?? 0;
        const planTarget = plannedByExercise.get(entry.exerciseId) ?? null;
        // Forecast always mirrors your active Workout Plan when the exercise is in your Plan,
        // whether you bumped weight, changed sets, or lowered volume; otherwise flat at latest.
        const plannedVolume =
          planTarget && planTarget.volume > 0 ? planTarget.volume : latest;
        const prev =
          entry.points.length >= 2
            ? entry.points[entry.points.length - 2].volume
            : null;
        const first = entry.points[0]?.volume ?? 0;
        const best = Math.max(...entry.points.map((p) => p.volume));
        const deltaPct =
          prev !== null && prev > 0 ? ((latest - prev) / prev) * 100 : null;
        const overallDeltaPct =
          entry.points.length >= 2 && first > 0 ? ((latest - first) / first) * 100 : null;

        return {
          ...entry,
          latestVolume: latest,
          plannedVolume,
          plannedTarget: planTarget,
          bestVolume: best,
          deltaPct,
          overallDeltaPct,
        };
      })
      .sort((a, b) => b.latestVolume - a.latestVolume);
  }, [chronologicalSessions, routines, effBw]);

  const liftingSessions = useMemo(
    () => chronologicalSessions.filter((s) => s.totalVolume > 0),
    [chronologicalSessions]
  );

  const avgSessionVol = useMemo(() => {
    if (liftingSessions.length === 0) return 0;
    return Math.round(
      liftingSessions.reduce((sum, s) => sum + s.totalVolume, 0) / liftingSessions.length
    );
  }, [liftingSessions]);

  const bestSessionVol = useMemo(
    () => liftingSessions.reduce((best, s) => Math.max(best, s.totalVolume), 0),
    [liftingSessions]
  );

  const availableMuscles = useMemo(() => {
    const set = new Set<MuscleGroup>();
    for (const s of exerciseSeriesList) set.add(s.muscle);
    return Array.from(set);
  }, [exerciseSeriesList]);

  // Cumulative tonnage breakdown by muscle group (moved from AI Coach -> Analytics)
  const muscleTotals = useMemo(() => {
    const map = new Map<MuscleGroup, number>();
    for (const s of chronologicalSessions) {
      for (const ex of s.exercises) {
        if (ex.skipped || ex.trackingMode === 'distance_time') continue;
        const vol = getEffectiveExerciseVolume(ex, effBw, true);
        if (vol > 0) {
          map.set(ex.muscle, (map.get(ex.muscle) ?? 0) + vol);
        }
      }
    }
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [chronologicalSessions, effBw]);

  const visibleSeries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return exerciseSeriesList.filter((s) => {
      if (muscleFilter !== 'ALL' && s.muscle !== muscleFilter) return false;
      if (q && !s.exerciseName.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [exerciseSeriesList, muscleFilter, searchQuery]);

  return (
    <div className="px-3 sm:px-4 md:px-6 pt-3 sm:pt-5 md:pt-7 pb-24 md:pb-12 max-w-[1080px] mx-auto space-y-3 sm:space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="hidden sm:flex items-center gap-2">
            <p className="text-[10px] font-black uppercase tracking-[0.22em] text-accent">
              PlateClock PRO • VOLUME ANALYTICS
            </p>
            <span className="rounded bg-accent/18 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-widest text-accent">
              PRO
            </span>
          </div>
          <h1 className="font-display italic text-2xl sm:text-3xl md:text-4xl font-black uppercase leading-none text-white">
            VOLUME GRAPHS
          </h1>
        </div>
        <button
          type="button"
          onClick={onStartSessionTab}
          className="inline-flex shrink-0 items-center gap-1 rounded-lg sm:rounded-xl bg-accent px-2.5 py-1.5 sm:px-3.5 sm:py-2 text-[10px] sm:text-[11px] font-black uppercase tracking-wider text-accent-ink shadow-accent-soft active:scale-95"
        >
          <Play className="w-3 h-3 sm:w-3.5 sm:h-3.5 fill-current" />
          Log Session
        </button>
      </div>

      {/* Compact Top KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-1.5 sm:gap-2.5">
        <div className="rounded-xl sm:rounded-2xl border border-white/10 bg-[#121216] p-2.5 sm:p-4">
          <p className="text-[8px] sm:text-[9px] font-black uppercase tracking-[0.14em] text-[#8E8E98]">
            EXERCISES
          </p>
          <p className="mt-0.5 sm:mt-1 font-display italic text-2xl sm:text-3xl font-black leading-none text-white">
            {exerciseSeriesList.length}
          </p>
          <p className="hidden sm:block mt-1 font-mono-num text-[10px] font-bold text-[#8E8E98]">
            individual volume charts
          </p>
        </div>

        <div className="rounded-xl sm:rounded-2xl border border-accent/25 bg-[#121216] p-2.5 sm:p-4">
          <p className="text-[8px] sm:text-[9px] font-black uppercase tracking-[0.14em] text-[#8E8E98]">
            AVG SESSION VOL
          </p>
          <p className="mt-0.5 sm:mt-1 font-display italic text-2xl sm:text-3xl font-black leading-none text-accent">
            {avgSessionVol.toLocaleString()}
          </p>
          <p className="mt-0.5 sm:mt-1 font-mono-num text-[9px] sm:text-[10px] font-bold text-[#8E8E98]">
            {unit} / session
          </p>
        </div>

        <div className="rounded-xl sm:rounded-2xl border border-white/10 bg-[#121216] p-2.5 sm:p-4">
          <p className="text-[8px] sm:text-[9px] font-black uppercase tracking-[0.14em] text-[#8E8E98]">
            PEAK SESSION
          </p>
          <p className="mt-0.5 sm:mt-1 font-display italic text-2xl sm:text-3xl font-black leading-none text-emerald-400">
            {bestSessionVol.toLocaleString()}
          </p>
          <p className="mt-0.5 sm:mt-1 font-mono-num text-[9px] sm:text-[10px] font-bold text-[#8E8E98]">
            {unit} record
          </p>
        </div>

        <div className="rounded-xl sm:rounded-2xl border border-white/10 bg-[#121216] p-2.5 sm:p-4">
          <p className="text-[8px] sm:text-[9px] font-black uppercase tracking-[0.14em] text-[#8E8E98]">
            LIFT SESSIONS
          </p>
          <p className="mt-0.5 sm:mt-1 font-display italic text-2xl sm:text-3xl font-black leading-none text-white">
            {liftingSessions.length}
          </p>
          <p className="hidden sm:block mt-1 font-mono-num text-[10px] font-bold text-[#8E8E98]">
            {liftingSessions.length < 2
              ? 'log 1 more to chart trends'
              : 'trending over time'}
          </p>
        </div>
      </div>

      {/* Overall Total Session Weight Trend (swipeable single row on mobile so it never stacks tall!) */}
      {liftingSessions.length > 0 && (
        <div className="rounded-2xl sm:rounded-3xl border border-white/10 bg-[#121216] p-3 sm:p-5 space-y-2.5 sm:space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="inline-flex items-center gap-1.5 text-[9px] sm:text-[10px] font-black uppercase tracking-[0.2em] text-accent">
                <Activity className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                SESSION TONNAGE
              </p>
              <h2 className="font-display italic text-lg sm:text-2xl font-black uppercase text-white leading-tight">
                TOTAL WEIGHT PER SESSION
              </h2>
            </div>
            <span className="font-mono-num text-[10px] sm:text-xs font-bold text-[#8E8E98]">
              Last {Math.min(12, liftingSessions.length)}
            </span>
          </div>

          <div className="flex flex-nowrap overflow-x-auto sm:grid sm:grid-cols-4 md:grid-cols-6 gap-2 items-end pt-1 pb-0.5">
            {liftingSessions.slice(-12).map((s) => {
              const pct = bestSessionVol > 0 ? Math.max(18, Math.round((s.totalVolume / bestSessionVol) * 100)) : 20;
              const dateShort = new Date(s.completedAt).toLocaleDateString(undefined, {
                month: 'short',
                day: 'numeric',
              });
              const sessEffort = getSessionEffortAverage(s);
              const sessVis = getEffortVisual(sessEffort);
              return (
                <div
                  key={s.id}
                  className="min-w-[110px] sm:min-w-0 shrink-0 rounded-xl sm:rounded-2xl border border-white/8 bg-[#0C0C11] p-2 sm:p-2.5 flex flex-col justify-between gap-1.5 sm:gap-2"
                >
                  <div className="flex items-center justify-between text-[9px] font-bold text-[#8E8E98]">
                    <span>{dateShort}</span>
                    <span className={`font-mono-num ${sessEffort ? sessVis.textClass : 'text-accent'}`}>
                      {formatCompactVal(s.totalVolume, false)}
                    </span>
                  </div>
                  <div className="h-12 w-full rounded-lg bg-white/5 flex items-end overflow-hidden p-0.5">
                    <div
                      className={`w-full rounded-md bg-gradient-to-t ${
                        sessEffort ? sessVis.barGradientClass : 'from-accent/70 to-accent'
                      }`}
                      style={{ height: `${pct}%` }}
                    />
                  </div>
                  <p className="truncate text-[10px] font-black uppercase text-white/85">
                    {s.routineName.replace(/^DAY\s+\d+\s*(?:\/\/|—|-)\s*/i, '')}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tonnage by Muscle Group */}
      {muscleTotals.length > 0 && (
        <div className="rounded-3xl border border-white/10 bg-[#121216] p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-accent">
                MUSCLE DISTRIBUTION
              </p>
              <h2 className="font-display italic text-xl sm:text-2xl font-black uppercase text-white">
                TONNAGE BY MUSCLE GROUP
              </h2>
            </div>
            <span className="font-mono-num text-xs font-bold text-[#8E8E98]">
              {muscleTotals.length} groups hit
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5">
            {muscleTotals.map(([muscle, vol]) => {
              const maxMuscle = muscleTotals[0]?.[1] ?? 1;
              const pct = Math.max(8, Math.round((vol / maxMuscle) * 100));
              return (
                <div key={muscle} className="space-y-1">
                  <div className="flex justify-between text-xs font-bold">
                    <span className="text-white">{muscle}</span>
                    <span className="font-mono-num text-accent">
                      {vol.toLocaleString()} {unit}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-white/8">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-accent to-accent-end"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Muscle Filter + Search Bar + Single-Row Effort Bar Color Key */}
      {exerciseSeriesList.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center gap-2.5 overflow-x-auto rounded-xl sm:rounded-2xl border border-white/8 bg-[#101015] px-3 py-1.5 text-[9px] sm:text-[10px] font-extrabold uppercase tracking-wider text-[#9A9AA6]">
            <span className="shrink-0 text-white/75">KEY:</span>
            <span className="inline-flex shrink-0 items-center gap-1 text-emerald-400">
              <span className="h-2 w-2 rounded-sm bg-emerald-400" />
              Easy
            </span>
            <span className="inline-flex shrink-0 items-center gap-1 text-accent">
              <span className="h-2 w-2 rounded-sm bg-accent" />
              Med
            </span>
            <span className="inline-flex shrink-0 items-center gap-1 text-[#FF6B6B]">
              <span className="h-2 w-2 rounded-sm bg-[#FF4D5E]" />
              Hard
            </span>
            <span className="inline-flex shrink-0 items-center gap-1 text-[#A8B3C5]">
              <span className="h-2 w-2 rounded-sm bg-[#7B879B]" />
              Unrated
            </span>
            <span className="inline-flex shrink-0 items-center gap-1 text-[#8E8E98]">
              <span className="h-2 w-2 rounded-sm border border-dashed border-white/45" />
              5-Wk Plan
            </span>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex w-full sm:w-auto overflow-x-auto rounded-xl border border-white/10 bg-[#121216] p-1 gap-1">
              <button
                type="button"
                onClick={() => setMuscleFilter('ALL')}
                className={`shrink-0 rounded-lg px-2.5 py-1.5 text-[10px] font-black uppercase tracking-wider transition-all ${
                  muscleFilter === 'ALL'
                    ? 'bg-accent text-accent-ink'
                    : 'text-[#8E8E98] hover:text-white'
                }`}
              >
                ALL ({exerciseSeriesList.length})
              </button>
              {availableMuscles.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMuscleFilter(m)}
                  className={`shrink-0 rounded-lg px-2.5 py-1.5 text-[10px] font-black uppercase tracking-wider transition-all ${
                    muscleFilter === m
                      ? 'bg-accent text-accent-ink'
                      : 'text-[#8E8E98] hover:text-white'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>

            <div className="relative sm:w-[220px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#7A7A86]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter exercise..."
                className="w-full rounded-xl border border-white/10 bg-[#121216] py-2 pl-8 pr-3 text-xs font-bold text-white placeholder:text-[#5C5C68] focus:border-accent focus:outline-none"
              />
            </div>
          </div>
        </div>
      )}

      {/* Individual Exercise Total Volume Graphs Grid */}
      {exerciseSeriesList.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-white/15 bg-[#121216] p-10 text-center space-y-3">
          <BarChart3 className="w-9 h-9 text-accent mx-auto" />
          <h2 className="font-display italic text-2xl font-black uppercase text-white">
            NO EXERCISE DATA YET
          </h2>
          <p className="text-xs text-[#8E8E98] max-w-sm mx-auto">
            Complete your first workout session to automatically generate an individual total-weight volume graph for every exercise you train.
          </p>
          <button
            type="button"
            onClick={onStartSessionTab}
            className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-5 py-2.5 font-display text-lg font-black uppercase text-accent-ink"
          >
            <Dumbbell className="w-4 h-4" />
            Start a Session
          </button>
        </div>
      ) : visibleSeries.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-[#121216] p-8 text-center text-xs text-[#8E8E98]">
          No exercises match &ldquo;{searchQuery}&rdquo;.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {visibleSeries.map((series) => (
            <ExerciseVolumeChart key={series.exerciseId} series={series} unit={unit} />
          ))}
        </div>
      )}
    </div>
  );
}
