import {
  Calculator,
  Calendar,
  Check,
  Clock,
  Copy,
  Download,
  FolderPlus,
  Layers,
  Pencil,
  Play,
  Plus,
  Repeat,
  SlidersHorizontal,
  Sparkles,
  Timer,
  Trash2,
  Weight,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { calcEffectiveWeight } from '../lib/bodyweight';
import { getGroupClassById } from '../data/groupClasses';
import {
  estimateRoutineMinutes,
  formatDurationMinutes,
  getActualAverageDuration,
} from '../lib/duration';
import type { AthleteProfile } from '../lib/progression';
import type {
  AppSettings,
  ExerciseDef,
  WorkoutPlanProfile,
  WorkoutRoutine,
  WorkoutSession,
} from '../types';
import { ExerciseStickFigure } from './ExerciseStickFigure';

interface WorkoutsHomeViewProps {
  routines: WorkoutRoutine[];
  sessions: WorkoutSession[];
  savedPlans: WorkoutPlanProfile[];
  activePlanId: string;
  exercisesCatalog: ExerciseDef[];
  settings: AppSettings;
  profile: AthleteProfile;
  onSelectPlan: (planId: string) => void;
  onCreateNewPlan: () => void;
  onDuplicateActivePlan: () => void;
  onRenameActivePlan: (newName: string) => void;
  onDeletePlan: (planId: string) => void;
  onCreateRoutine: () => void;
  onStartRoutine: (routine: WorkoutRoutine) => void;
  onEditRoutine: (routine: WorkoutRoutine) => void;
  onChangeRoutineWeekday: (routineId: string, weekday: number | undefined) => void;
  onDuplicateRoutine: (routine: WorkoutRoutine) => void;
  onDeleteRoutine: (routineId: string) => void;
  onExportBackup: () => void;
  onOpenSettings: () => void;
  onOpenSetupWizard: () => void;
  onAssessWorkout: () => void;
  onOpenPlateCalc: () => void;
  onSyncMatchingDays: (pairs: Array<{ sourceId: string; targetId: string }>) => void;
}

export function WorkoutsHomeView({
  routines,
  sessions,
  savedPlans,
  activePlanId,
  exercisesCatalog,
  settings,
  onSelectPlan,
  onCreateNewPlan,
  onDuplicateActivePlan,
  onRenameActivePlan,
  onDeletePlan,
  onCreateRoutine,
  onStartRoutine,
  onEditRoutine,
  onChangeRoutineWeekday,
  onDuplicateRoutine,
  onDeleteRoutine,
  onExportBackup,
  onOpenSettings: _onOpenSettings,
  onOpenSetupWizard,
  onAssessWorkout,
  onOpenPlateCalc,
  onSyncMatchingDays,
}: WorkoutsHomeViewProps) {
  const unit = settings.unit;
  const effBw = settings.bodyWeight > 0 ? settings.bodyWeight : 185;
  const exMap = new Map(exercisesCatalog.map((e) => [e.id, e]));
  const [renamingPlan, setRenamingPlan] = useState(false);
  const [renameDraft, setRenameDraft] = useState('');
  const [confirmDeletePlanId, setConfirmDeletePlanId] = useState<string | null>(null);

  // Detect days that share the same focus title or exact exercise lineup but aren't synced yet
  const unlinkedMatchingPairs = (() => {
    const normalizeFocus = (name: string) =>
      name
        .replace(/^DAY\s+\d+\s*(?:\/\/|—|-|:)\s*/i, '')
        .replace(/\s*\(CUSTOM\)\s*$/i, '')
        .trim()
        .toUpperCase();
    const pairs: Array<{
      sourceIdx: number;
      targetIdx: number;
      sourceId: string;
      targetId: string;
    }> = [];
    for (let j = 1; j < routines.length; j++) {
      const target = routines[j];
      const targetFocus = normalizeFocus(target.name);
      const targetIds = target.exercises.map((e) => e.exerciseId).join('|');
      for (let i = 0; i < j; i++) {
        const source = routines[i];
        if (source.repeatGroupId && source.repeatGroupId === target.repeatGroupId) {
          break; // already synced
        }
        const sourceFocus = normalizeFocus(source.name);
        const sourceIds = source.exercises.map((e) => e.exerciseId).join('|');
        const sameFocus = targetFocus.length > 0 && sourceFocus === targetFocus;
        const sameMoves = target.exercises.length >= 2 && sourceIds === targetIds;
        if (sameFocus || sameMoves) {
          pairs.push({
            sourceIdx: i,
            targetIdx: j,
            sourceId: source.id,
            targetId: target.id,
          });
          break;
        }
      }
    }
    return pairs;
  })();

  const locationLabel =
    settings.workoutLocation === 'gym'
      ? 'COMMERCIAL GYM'
      : settings.workoutLocation === 'garage'
      ? 'HOME / GARAGE GYM'
      : settings.workoutLocation === 'home'
      ? 'NO / LIMITED WEIGHTS'
      : 'OUTDOOR & RUN';

  return (
    <div className="px-4 md:px-6 pt-4 md:pt-6 pb-28 md:pb-12 space-y-4">
      {/* Workout Plan Header (Stacks cleanly on narrow mobile screens so title never gets crushed!) */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded bg-accent/15 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-widest text-accent">
              {locationLabel}
            </span>
            <p className="truncate text-[10px] font-bold uppercase tracking-[0.18em] text-[#8E8E98]">
              {settings.displayName
                ? `${settings.displayName}${settings.userId ? ` • @${settings.userId}` : ''}`
                : 'WORKOUT PLAN'}
            </p>
          </div>
          {renamingPlan ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const cleaned = renameDraft.trim();
                if (cleaned) onRenameActivePlan(cleaned);
                setRenamingPlan(false);
              }}
              className="mt-1.5 flex flex-wrap items-center gap-2"
            >
              <input
                type="text"
                autoFocus
                maxLength={40}
                value={renameDraft}
                onChange={(e) => setRenameDraft(e.target.value)}
                placeholder="Enter new plan name..."
                className="flex-1 min-w-[180px] max-w-[300px] rounded-xl border border-accent bg-[#141419] px-3 py-2 font-display italic text-xl font-black uppercase text-white focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex h-10 items-center gap-1 rounded-xl bg-accent px-3 text-xs font-black uppercase tracking-wider text-accent-ink active:scale-95"
                title="Save plan name"
              >
                <Check className="w-4 h-4 stroke-[3]" />
                Save
              </button>
              <button
                type="button"
                onClick={() => setRenamingPlan(false)}
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-white active:scale-95"
                title="Cancel"
              >
                <X className="w-4 h-4" />
              </button>
            </form>
          ) : (
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setRenameDraft(settings.planName || 'MY WORKOUT PLAN');
                  setRenamingPlan(true);
                }}
                className="group flex items-center gap-2 text-left min-w-0"
                title="Tap to rename this plan"
              >
                <h1 className="truncate font-display italic text-3xl md:text-4xl font-black uppercase leading-none text-white group-hover:text-accent transition-colors">
                  {settings.planName || 'WORKOUT PLAN'}
                </h1>
                <span className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-accent/35 bg-accent/12 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-accent group-hover:bg-accent group-hover:text-accent-ink transition-colors">
                  <Pencil className="w-3 h-3" />
                  Rename
                </span>
              </button>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={onAssessWorkout}
            className="flex flex-1 sm:flex-initial items-center justify-center gap-1.5 rounded-xl bg-accent px-3 py-2 text-[11px] font-black uppercase tracking-wider text-accent-ink shadow-accent-soft hover:brightness-110 active:scale-95 transition-all"
            title="Let AI Coach review and assess your workout plan"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Assess Plan</span>
          </button>
          <button
            type="button"
            onClick={onOpenSetupWizard}
            className="flex items-center gap-1.5 rounded-xl border border-accent/35 bg-accent/10 px-3 py-2 text-[11px] font-black uppercase tracking-wider text-accent hover:bg-accent/20 active:scale-95"
            title="Edit your full Workout Plan in Setup Wizard"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Wizard</span>
          </button>
          <button
            type="button"
            onClick={onOpenPlateCalc}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-[#141419] text-accent hover:border-accent/50 active:scale-95"
            title="Barbell & Plate Calculator"
          >
            <Calculator className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onExportBackup}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-[#141419] text-white/80 hover:border-accent/50 hover:text-accent active:scale-95"
            title="Save Workout Plan & Sessions backup"
          >
            <Download className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Saved Plans Switcher Bar (Create, Duplicate, Switch between multiple plans) */}
      <div className="rounded-2xl border border-white/10 bg-[#111116] p-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.2em] text-[#8E8E98]">
            <Layers className="w-3.5 h-3.5 text-accent" />
            MY PLANS ({savedPlans.length})
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={onDuplicateActivePlan}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-white/5 px-2.5 py-1.5 text-[10px] font-black uppercase tracking-wider text-white/85 hover:border-accent/45 hover:text-accent active:scale-95"
              title="Clone your current plan to experiment safely"
            >
              <Copy className="w-3 h-3" />
              Duplicate Plan
            </button>
            <button
              type="button"
              onClick={onCreateNewPlan}
              className="inline-flex items-center gap-1.5 rounded-xl bg-accent/15 border border-accent/40 px-2.5 py-1.5 text-[10px] font-black uppercase tracking-wider text-accent hover:bg-accent hover:text-accent-ink active:scale-95 transition-colors"
              title="Build an additional plan from scratch"
            >
              <FolderPlus className="w-3 h-3" />
              New Plan
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {savedPlans.map((plan) => {
            const isActive = plan.id === activePlanId;
            return (
              <div
                key={plan.id}
                className={`inline-flex items-center rounded-xl border transition-all ${
                  isActive
                    ? 'border-accent bg-accent text-accent-ink shadow-accent-soft'
                    : 'border-white/10 bg-[#17171E] text-white/80 hover:border-white/25 hover:text-white'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    if (!isActive) {
                      setConfirmDeletePlanId(null);
                      setRenamingPlan(false);
                      onSelectPlan(plan.id);
                    }
                  }}
                  className="flex items-center gap-2 px-3 py-1.5 text-xs font-black uppercase tracking-wider"
                >
                  <span className="truncate max-w-[180px]">{plan.name}</span>
                  <span
                    className={`rounded px-1.5 py-0.5 font-mono-num text-[10px] font-extrabold ${
                      isActive ? 'bg-black/20 text-accent-ink' : 'bg-white/8 text-[#9A9AA6]'
                    }`}
                  >
                    {plan.routines.length}d
                  </span>
                </button>
                {savedPlans.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      setConfirmDeletePlanId(confirmDeletePlanId === plan.id ? null : plan.id)
                    }
                    className={`pr-2.5 pl-1 py-1.5 ${
                      isActive
                        ? 'text-accent-ink/70 hover:text-accent-ink'
                        : 'text-white/35 hover:text-[#FF4D5E]'
                    }`}
                    title={`Delete ${plan.name}`}
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {confirmDeletePlanId && savedPlans.length > 1 && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#FF2A3C]/45 bg-[#241016] px-3 py-2 text-xs">
            <span className="text-white/90">
              Delete{' '}
              <strong className="text-white">
                {savedPlans.find((p) => p.id === confirmDeletePlanId)?.name}
              </strong>
              ? (Past workout history stays safe.)
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setConfirmDeletePlanId(null)}
                className="rounded-lg bg-white/10 px-2.5 py-1 text-[10px] font-bold uppercase text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = confirmDeletePlanId;
                  setConfirmDeletePlanId(null);
                  onDeletePlan(target);
                }}
                className="rounded-lg bg-[#FF2A3C] px-2.5 py-1 text-[10px] font-black uppercase text-white"
              >
                Delete Plan
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Plan Info & Add Day Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/8 bg-[#121216] px-4 py-3">
        <div className="min-w-0">
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-accent">
            {routines.length}-DAY WEEKLY PLAN
          </p>
          <p className="mt-0.5 text-xs text-[#8E8E98]">
            Update your days, exercises, classes &amp; weights here — or hit Start right on any day.
          </p>
        </div>
        <button
          type="button"
          onClick={onCreateRoutine}
          className="flex shrink-0 items-center gap-1.5 rounded-xl border border-accent/40 bg-accent/12 px-3 py-2 text-[11px] font-black uppercase tracking-wider text-accent hover:bg-accent hover:text-accent-ink active:scale-95 transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Day
        </button>
      </div>

      {/* Auto-detect Unlinked Matching Repeat Days Banner */}
      {unlinkedMatchingPairs.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-accent/45 bg-accent/10 px-4 py-3 studio-stripes">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.2em] text-accent">
              <Repeat className="w-3.5 h-3.5" />
              MATCHING DAYS AREN&apos;T SYNCED YET
            </div>
            <p className="mt-0.5 text-xs text-white/90">
              {unlinkedMatchingPairs
                .map((p) => `Day ${p.targetIdx + 1} matches Day ${p.sourceIdx + 1}`)
                .join(' • ')}
              . Sync them now to match weights, sets &amp; rest timers and keep them linked.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              onSyncMatchingDays(
                unlinkedMatchingPairs.map((p) => ({
                  sourceId: p.sourceId,
                  targetId: p.targetId,
                }))
              )
            }
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-accent px-3.5 py-2 text-[11px] font-black uppercase tracking-wider text-accent-ink shadow-accent-soft active:scale-95"
          >
            <Repeat className="w-3.5 h-3.5" />
            Sync Matching Days
          </button>
        </div>
      )}

      {/* Clean Empty Plan State when user skipped planning */}
      {routines.length === 0 && (
        <div className="rounded-3xl border border-dashed border-white/15 bg-[#121216] p-8 text-center space-y-3">
          <h2 className="font-display italic text-2xl font-black uppercase text-white">
            NO WEEKLY PLAN YET
          </h2>
          <p className="text-xs text-[#8E8E98] max-w-sm mx-auto">
            Build a clean custom schedule in 2 quick steps, or add a single workout day from scratch.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={onOpenSetupWizard}
              className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-4 py-2.5 text-xs font-black uppercase tracking-wider text-accent-ink shadow-accent-soft active:scale-95"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Quick 2-Step Setup
            </button>
            <button
              type="button"
              onClick={onCreateRoutine}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/6 px-4 py-2.5 text-xs font-black uppercase tracking-wider text-white hover:border-accent/50"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Single Day
            </button>
          </div>
        </div>
      )}

      {/* Equal-Height Workout Plan Days Grid (auto-rows-fr matches ALL squares to the tallest day) */}
      <div className="grid grid-cols-1 md:grid-cols-2 md:auto-rows-fr gap-3.5 md:gap-4">
        {routines.map((routine, rIdx) => {
          const linkedSiblings = routine.repeatGroupId
            ? routines
                .map((other, oi) => ({ other, oi }))
                .filter(
                  ({ other, oi }) =>
                    oi !== rIdx && other.repeatGroupId === routine.repeatGroupId
                )
                .map(({ oi }) => `Day ${oi + 1}`)
            : [];
          const totalSets = routine.exercises.reduce((s, e) => s + e.sets.length, 0);
          const estVol = routine.exercises.reduce((s, e) => {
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
                (sv, st) => sv + Math.round(calcEffectiveWeight(st.weight, effBw, bwPct) * st.reps),
                0
              )
            );
          }, 0);
          const estDist = routine.exercises.reduce((s, e) => {
            const def = exMap.get(e.exerciseId);
            if (def?.trackingMode !== 'distance_time') return s;
            return s + e.sets.reduce((sv, st) => sv + st.weight, 0);
          }, 0);
          const estMins = estimateRoutineMinutes(routine, exMap);
          const actualAvg = getActualAverageDuration(routine, routines, sessions);
          const distUnit = unit === 'kg' ? 'km' : 'mi';
          const accentBar =
            routine.accent === 'crimson'
              ? 'bg-[#FF2A3C]'
              : routine.accent === 'chalk'
              ? 'bg-[#F5F5F7]'
              : 'bg-accent';

          return (
            <article
              key={routine.id}
              className="relative flex h-full flex-col overflow-hidden rounded-3xl border border-white/10 bg-[#121216] transition-colors hover:border-white/20"
            >
              <div className={`absolute left-0 top-0 bottom-0 w-1.5 ${accentBar}`} />

              <div className="flex flex-1 flex-col pl-5 pr-4 py-4 gap-3">
                {/* Card Header */}
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span
                        className={`shrink-0 rounded px-1.5 py-0.5 text-[9px] font-black uppercase tracking-widest ${
                          routine.accent === 'crimson'
                            ? 'bg-[#FF2A3C]/20 text-[#FF2A3C]'
                            : 'bg-accent/15 text-accent'
                        }`}
                      >
                        {routine.tag}
                      </span>
                      {linkedSiblings.length > 0 && (
                        <span
                          className="inline-flex shrink-0 items-center gap-1 rounded bg-white/8 px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-accent"
                          title={`Weights & sets stay synced with ${linkedSiblings.join(', ')}`}
                        >
                          <Repeat className="w-2.5 h-2.5" />
                          Synced {linkedSiblings.join(' & ')}
                        </span>
                      )}
                      <span className="whitespace-nowrap font-mono-num text-[11px] font-bold text-[#8E8E98]">
                        {routine.tag === 'GROUP CLASS'
                          ? `${routine.classMeta?.durationMinutes ?? estMins} MIN CLASS`
                          : `${routine.exercises.length} ${routine.exercises.length === 1 ? 'MOVE' : 'MOVES'} • ${totalSets} ${estDist > 0 && estVol === 0 ? 'BLOCKS' : 'SETS'}`}
                      </span>
                    </div>
                    <h3 className="mt-1 font-display italic text-2xl font-black uppercase leading-tight text-white">
                      {routine.name.replace(/\s*\/\/\s*/g, ' — ')}
                    </h3>
                    <div className="mt-2 inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#0B0B0F] px-2.5 py-1">
                      <Calendar className="w-3 h-3 text-accent shrink-0" />
                      <select
                        aria-label={`Weekly calendar day for ${routine.name}`}
                        value={
                          routine.scheduledWeekday !== undefined
                            ? String(routine.scheduledWeekday)
                            : ''
                        }
                        onChange={(e) => {
                          const v = e.target.value;
                          onChangeRoutineWeekday(
                            routine.id,
                            v === '' ? undefined : parseInt(v, 10)
                          );
                        }}
                        className="bg-transparent text-[11px] font-extrabold uppercase tracking-wider text-white/90 focus:outline-none cursor-pointer"
                      >
                        <option value="" className="bg-[#121216] text-white">
                          Any Day (Unscheduled)
                        </option>
                        <option value="0" className="bg-[#121216] text-white">
                          Every Sunday
                        </option>
                        <option value="1" className="bg-[#121216] text-white">
                          Every Monday
                        </option>
                        <option value="2" className="bg-[#121216] text-white">
                          Every Tuesday
                        </option>
                        <option value="3" className="bg-[#121216] text-white">
                          Every Wednesday
                        </option>
                        <option value="4" className="bg-[#121216] text-white">
                          Every Thursday
                        </option>
                        <option value="5" className="bg-[#121216] text-white">
                          Every Friday
                        </option>
                        <option value="6" className="bg-[#121216] text-white">
                          Every Saturday
                        </option>
                      </select>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onDuplicateRoutine(routine)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/5 text-white/70 hover:text-white"
                      title="Duplicate day"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    {routines.length > 1 && (
                      <button
                        type="button"
                        onClick={() => onDeleteRoutine(routine.id)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/5 text-white/45 hover:text-[#FF2A3C]"
                        title="Delete day"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* ALL Exercises List OR Group Class Card — flex-1 leaves clean blank space below shorter days so every card matches height */}
                <div className="flex-1 rounded-2xl bg-[#0D0D11] p-3 border border-white/5">
                  {routine.tag === 'GROUP CLASS' && routine.classMeta ? (() => {
                    const cls = getGroupClassById(routine.classMeta.classTypeId);
                    return (
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1 rounded bg-accent/15 px-2 py-0.5 text-[10px] font-black uppercase text-accent">
                            <Sparkles className="w-3 h-3" />
                            {cls.category}
                          </span>
                          <span className="font-mono-num text-xs font-black text-white">
                            {routine.classMeta.durationMinutes} min
                          </span>
                        </div>
                        <p className="text-sm font-extrabold text-white">{cls.name}</p>
                        <p className="text-[11px] text-[#8E8E98] leading-snug">{cls.shortDesc}</p>
                        <div className="flex flex-wrap gap-1 pt-0.5">
                          {cls.muscles.map((m) => (
                            <span
                              key={m.label}
                              className="rounded-md border border-white/8 bg-[#15151C] px-2 py-0.5 text-[10px] font-bold text-white/85"
                            >
                              {m.label}{' '}
                              <span className="font-mono-num text-accent">{m.weight}%</span>
                            </span>
                          ))}
                        </div>
                      </div>
                    );
                  })() : routine.exercises.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-6 text-center space-y-2.5">
                      <p className="text-xs font-bold text-[#8E8E98]">
                        Blank day — zero junk added.
                      </p>
                      <button
                        type="button"
                        onClick={() => onEditRoutine(routine)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-3.5 py-2 text-[11px] font-black uppercase tracking-wider text-accent-ink active:scale-95"
                      >
                        <Plus className="w-3.5 h-3.5 stroke-[2.8]" />
                        Add Exercises
                      </button>
                    </div>
                  ) : (
                  <div className="space-y-2">
                    {routine.exercises.map((re, idx) => {
                      const def = exMap.get(re.exerciseId);
                      const first = re.sets[0];
                      const isCardio = def?.trackingMode === 'distance_time';
                      const bwPct =
                        re.bwPercent !== undefined
                          ? re.bwPercent
                          : def?.isBodyweight
                          ? def.defaultBwPercent ?? 100
                          : undefined;
                      const effW = calcEffectiveWeight(first?.weight ?? 0, effBw, bwPct);
                      return (
                        <div
                          key={re.id}
                          className="flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="font-mono-num text-[10px] font-bold text-[#6E6E78] w-4 shrink-0">
                              {idx + 1}.
                            </span>
                            {def?.figure && (
                              <ExerciseStickFigure
                                kind={def.figure}
                                className="w-5 h-5 shrink-0 opacity-90"
                              />
                            )}
                            <span className="truncate font-semibold text-white/90">
                              {def?.name ?? re.exerciseId}
                            </span>
                          </div>
                          <div className="flex shrink-0 items-center gap-2 font-mono-num text-[11px] text-[#8E8E98]">
                            <span>
                              {isCardio
                                ? `${first?.weight ?? 0} ${distUnit} • ${first?.reps ?? 0}m`
                                : bwPct !== undefined
                                ? `${re.sets.length}×${first?.reps ?? 0} @ ${effW}${unit} (${bwPct}% BW)`
                                : `${re.sets.length}×${first?.reps ?? 0} @ ${first?.weight ?? 0}${unit}`}
                            </span>
                            <span className="inline-flex items-center gap-0.5 text-accent/80">
                              <Timer className="w-3 h-3" />
                              {re.restSeconds}s
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  )}
                </div>

                {/* Bottom Pinned Footer: Total Weight + Expected Time Summary & Update Day Button */}
                <div className="mt-auto space-y-2.5 pt-1">
                  <div className="grid grid-cols-2 gap-2 rounded-2xl border border-white/8 bg-[#0B0B0F] px-3 py-2.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <Weight className="w-3.5 h-3.5 shrink-0 text-accent" />
                      <div className="min-w-0">
                        <p className="text-[9px] font-black uppercase tracking-[0.18em] text-[#7A7A86]">
                          {routine.tag === 'GROUP CLASS'
                            ? 'WORKOUT TYPE'
                            : estDist > 0 && estVol === 0
                            ? 'TOTAL DISTANCE'
                            : 'TOTAL WEIGHT'}
                        </p>
                        <p className="truncate font-mono-num text-xs font-extrabold text-white">
                          {routine.tag === 'GROUP CLASS'
                            ? 'GROUP CLASS'
                            : estDist > 0 && estVol === 0
                            ? `${estDist.toFixed(1)} ${distUnit}`
                            : estVol > 0
                            ? `${estVol.toLocaleString()} ${unit}`
                            : 'BODYWEIGHT'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 min-w-0 border-l border-white/8 pl-2.5">
                      <Clock className="w-3.5 h-3.5 shrink-0 text-accent" />
                      <div className="min-w-0">
                        <p className="text-[9px] font-black uppercase tracking-[0.18em] text-[#7A7A86]">
                          {actualAvg ? 'TARGET / REAL AVG' : 'EXPECTED TIME'}
                        </p>
                        <p className="truncate font-mono-num text-xs font-extrabold text-accent">
                          {formatDurationMinutes(estMins)}
                          {actualAvg && (
                            <span className="text-emerald-400">
                              {' '}
                              • {formatDurationMinutes(actualAvg.avgMinutes, false)} avg
                            </span>
                          )}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => onEditRoutine(routine)}
                      className="flex items-center justify-center gap-1.5 rounded-2xl border border-white/15 bg-white/6 py-3 font-display text-lg font-black uppercase tracking-wider text-white hover:border-accent/50 hover:text-accent active:scale-[0.98] transition-colors"
                    >
                      <Pencil className="w-4 h-4" />
                      EDIT
                    </button>
                    <button
                      type="button"
                      onClick={() => onStartRoutine(routine)}
                      className="flex items-center justify-center gap-1.5 rounded-2xl bg-accent py-3 font-display text-lg font-black uppercase tracking-wider text-accent-ink shadow-accent-soft hover:brightness-110 active:scale-[0.98] transition-all"
                    >
                      <Play className="w-4 h-4 fill-current" />
                      {routine.tag === 'GROUP CLASS' ? 'LOG CLASS' : 'START'}
                    </button>
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
