import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Check,
  Cloud,
  Dumbbell,
  Eye,
  LogIn,
  Repeat,
  Sparkles,
  Trees,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { getGroupClassById } from '../data/groupClasses';
import type { AccentThemeId } from '../lib/theme';
import type {
  ExerciseDef,
  GenderOption,
  RoutineTag,
  WeightUnit,
  WorkoutLocation,
  WorkoutRoutine,
} from '../types';

export interface SetupWizardModalProps {
  exercises: ExerciseDef[];
  existingRoutines: WorkoutRoutine[];
  initialPlanName: string;
  initialEmail: string;
  initialDisplayName: string;
  initialUserId: string;
  initialLocation: WorkoutLocation;
  initialWeeklyDays: number;
  initialBodyWeight: number;
  initialHeightFeet: number;
  initialHeightInches: number;
  initialHeightCm: number;
  initialGender: GenderOption;
  initialAccentTheme: AccentThemeId;
  unit: WeightUnit;
  canDismiss: boolean;
  isNewPlanMode?: boolean;
  isPreviewMode?: boolean;
  startAtWelcome?: boolean;
  isSignedIn?: boolean;
  onPreviewAccent?: (accent: AccentThemeId) => void;
  onChangeUnit?: (unit: WeightUnit) => void;
  onOpenPlateCalc?: (
    initialWeight?: number,
    onApply?: (weight: number) => void,
    initialBarId?: string
  ) => void;
  onOpenCloudSignIn?: () => void;
  onSkipPlan?: () => void;
  onComplete: (result: {
    planName: string;
    email: string;
    displayName: string;
    userId: string;
    location: WorkoutLocation;
    weeklyGoalDays: number;
    bodyWeight: number;
    heightFeet?: number;
    heightInches?: number;
    heightCm?: number;
    gender: GenderOption;
    accentTheme: AccentThemeId;
    unit: WeightUnit;
    routines: WorkoutRoutine[];
  }) => void;
  onClose: () => void;
}

type DayCategory = 'weights' | 'class' | 'outdoor' | 'repeat';

interface DaySlot {
  category: DayCategory;
  repeatOfIndex: number; // 0-based earlier day when category === 'repeat'
  weekday?: number; // 0=Sun..6=Sat
}

const DAY_TILES: Array<{
  id: DayCategory;
  label: string;
  sub: string;
  icon: typeof Dumbbell;
  accentBg: string;
  accentBorder: string;
  accentText: string;
}> = [
  {
    id: 'weights',
    label: 'Weights / Gym',
    sub: 'Blank lifting day',
    icon: Dumbbell,
    accentBg: 'bg-accent/18',
    accentBorder: 'border-accent',
    accentText: 'text-accent',
  },
  {
    id: 'class',
    label: 'Group Class',
    sub: 'HIIT, Yoga, Cycle…',
    icon: Sparkles,
    accentBg: 'bg-purple-500/18',
    accentBorder: 'border-purple-400',
    accentText: 'text-purple-300',
  },
  {
    id: 'outdoor',
    label: 'Outdoor / Run',
    sub: 'Run, walk, cardio',
    icon: Trees,
    accentBg: 'bg-emerald-500/18',
    accentBorder: 'border-emerald-400',
    accentText: 'text-emerald-300',
  },
  {
    id: 'repeat',
    label: 'Repeat Day',
    sub: 'Sync earlier day',
    icon: Repeat,
    accentBg: 'bg-amber-500/18',
    accentBorder: 'border-amber-400',
    accentText: 'text-amber-300',
  },
];

const WEEKDAY_OPTIONS: Array<{ value: string; label: string }> = [
  { value: '', label: 'Any day' },
  { value: '0', label: 'Sun' },
  { value: '1', label: 'Mon' },
  { value: '2', label: 'Tue' },
  { value: '3', label: 'Wed' },
  { value: '4', label: 'Thu' },
  { value: '5', label: 'Fri' },
  { value: '6', label: 'Sat' },
];

const OPTIONAL_STARTER_SPLITS: Array<{
  title: string;
  tag: RoutineTag;
  exerciseIds: string[];
}> = [
  {
    title: 'UPPER BODY',
    tag: 'POWER',
    exerciseIds: ['bench-press', 'pull-ups', 'overhead-press', 'bicep-curl'],
  },
  {
    title: 'LEGS & CORE',
    tag: 'STRENGTH',
    exerciseIds: ['back-squat', 'deadlift', 'walking-lunges', 'crunches'],
  },
  {
    title: 'BACK & ARMS',
    tag: 'HYPERTROPHY',
    exerciseIds: ['barbell-row', 'pull-ups', 'incline-db-press', 'bicep-curl'],
  },
  {
    title: 'FULL BODY',
    tag: 'STRENGTH',
    exerciseIds: ['back-squat', 'bench-press', 'pull-ups', 'push-press'],
  },
];

function defaultDaySlots(): DaySlot[] {
  return Array.from({ length: 7 }, () => ({
    category: 'weights' as DayCategory,
    repeatOfIndex: 0,
    weekday: undefined,
  }));
}

export function SetupWizardModal({
  exercises,
  initialPlanName,
  initialEmail,
  initialDisplayName,
  initialUserId,
  initialLocation,
  initialWeeklyDays,
  initialBodyWeight,
  initialHeightFeet,
  initialHeightInches,
  initialHeightCm,
  initialGender,
  initialAccentTheme,
  unit,
  canDismiss,
  isNewPlanMode = false,
  isPreviewMode = false,
  startAtWelcome = false,
  isSignedIn = false,
  onOpenCloudSignIn,
  onSkipPlan,
  onComplete,
  onClose,
}: SetupWizardModalProps) {
  const [step, setStep] = useState<0 | 1 | 2>(startAtWelcome ? 0 : 1);
  const [weeklyDays, setWeeklyDays] = useState<number>(
    isPreviewMode ? 3 : Math.min(7, Math.max(1, initialWeeklyDays || 3))
  );
  const [planName, setPlanName] = useState<string>(() => {
    if (isPreviewMode) return 'My Plan';
    if (isNewPlanMode) return '';
    return initialPlanName && initialPlanName !== 'MY GARAGE PLAN'
      ? initialPlanName
      : 'My Plan';
  });
  const [daySlots, setDaySlots] = useState<DaySlot[]>(defaultDaySlots);
  // OFF by default so ZERO unwanted exercises are dumped into a user's plan!
  const [fillStarterMoves, setFillStarterMoves] = useState<boolean>(false);
  const [previewResult, setPreviewResult] = useState<'plan' | 'skip' | null>(null);

  const exMap = useMemo(
    () => new Map(exercises.map((e) => [e.id, e])),
    [exercises]
  );

  const updateSlot = (idx: number, patch: Partial<DaySlot>) => {
    setDaySlots((prev) =>
      prev.map((slot, i) => (i === idx ? { ...slot, ...patch } : slot))
    );
  };

  const buildRoutinesFromSlots = (): WorkoutRoutine[] => {
    const nowIso = new Date().toISOString();
    const stamp = Date.now().toString(36);
    const activeSlots = daySlots.slice(0, weeklyDays);

    const uniqueWeightsCount = activeSlots.filter((s) => s.category === 'weights').length;
    const weightsSplitIdxBySlot = new Map<number, number>();
    let seenWeights = 0;
    activeSlots.forEach((slot, idx) => {
      if (slot.category === 'weights') {
        weightsSplitIdxBySlot.set(idx, seenWeights++);
      }
    });

    const repeatGroupBySourceIdx = new Map<number, string>();
    activeSlots.forEach((slot, idx) => {
      if (slot.category === 'repeat' && idx > 0) {
        const srcIdx = Math.min(idx - 1, Math.max(0, slot.repeatOfIndex));
        if (!repeatGroupBySourceIdx.has(srcIdx)) {
          repeatGroupBySourceIdx.set(srcIdx, `grp-${stamp}-${srcIdx + 1}`);
        }
      }
    });

    const buildExercisesForIds = (ids: string[], dayIdx: number) =>
      ids
        .map((id, eIdx) => {
          const def = exMap.get(id);
          if (!def) return null;
          const setsCount = def.trackingMode === 'distance_time' ? 1 : 3;
          const defWeight =
            unit === 'kg' && def.trackingMode !== 'distance_time'
              ? Math.round((def.defaultWeight || 0) / 2.20462 / 2.5) * 2.5
              : def.defaultWeight || 0;
          return {
            id: `rex-${stamp}-${dayIdx}-${eIdx}`,
            exerciseId: def.id,
            restSeconds: def.defaultRest ?? 90,
            bwPercent: def.isBodyweight ? def.defaultBwPercent ?? 100 : undefined,
            sets: Array.from({ length: setsCount }, () => ({
              weight: defWeight,
              reps: def.defaultReps ?? 10,
            })),
          };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null);

    const makeRoutineForSlot = (
      slot: DaySlot,
      dayIdx: number,
      repeatGroupId?: string
    ): WorkoutRoutine => {
      const dayPrefix = `DAY ${dayIdx + 1}`;
      let sourceIdx = dayIdx;
      let effectiveSlot = slot;
      if (slot.category === 'repeat' && dayIdx > 0) {
        sourceIdx = Math.min(dayIdx - 1, Math.max(0, slot.repeatOfIndex));
        effectiveSlot = activeSlots[sourceIdx] ?? slot;
      }

      if (effectiveSlot.category === 'class') {
        const catalogCls = getGroupClassById('hiit-bootcamp');
        return {
          id: `rt-${stamp}-${dayIdx + 1}`,
          name: `${dayPrefix} — GROUP CLASS`,
          subtitle: 'Pick exact class & length in Plan or at check-in',
          tag: 'GROUP CLASS',
          accent: 'chalk',
          repeatGroupId,
          scheduledWeekday: slot.weekday,
          classMeta: {
            classTypeId: catalogCls.id,
            durationMinutes: 45,
          },
          exercises: [],
          createdAt: nowIso,
        };
      }

      if (effectiveSlot.category === 'outdoor') {
        const exList = buildExercisesForIds(['outdoor-run'], dayIdx);
        return {
          id: `rt-${stamp}-${dayIdx + 1}`,
          name: `${dayPrefix} — OUTDOOR / RUN`,
          subtitle: 'Run, walk, or outdoor cardio',
          tag: 'RUN / CARDIO',
          accent: 'crimson',
          repeatGroupId,
          scheduledWeekday: slot.weekday,
          exercises: exList,
          createdAt: nowIso,
        };
      }

      // Weights / Gym: BLANK by default (zero junk!) unless user explicitly opted into starter suggestions
      if (!fillStarterMoves) {
        return {
          id: `rt-${stamp}-${dayIdx + 1}`,
          name: `${dayPrefix} — WEIGHTS / GYM`,
          subtitle: 'Tap Add Exercises to pick your moves',
          tag: 'STRENGTH',
          accent: 'volt',
          repeatGroupId,
          scheduledWeekday: slot.weekday,
          exercises: [],
          createdAt: nowIso,
        };
      }

      const splitIdx =
        uniqueWeightsCount <= 1
          ? 3
          : (weightsSplitIdxBySlot.get(sourceIdx) ?? 0) % OPTIONAL_STARTER_SPLITS.length;
      const split = OPTIONAL_STARTER_SPLITS[splitIdx];
      const exList = buildExercisesForIds(split.exerciseIds, dayIdx);
      const subtitleNames = split.exerciseIds
        .slice(0, 4)
        .map((id) => exMap.get(id)?.name ?? id)
        .join(', ');

      return {
        id: `rt-${stamp}-${dayIdx + 1}`,
        name: `${dayPrefix} — ${split.title}`,
        subtitle: subtitleNames,
        tag: split.tag,
        accent: 'volt',
        repeatGroupId,
        scheduledWeekday: slot.weekday,
        exercises: exList,
        createdAt: nowIso,
      };
    };

    return activeSlots.map((slot, idx) => {
      let grpId = repeatGroupBySourceIdx.get(idx);
      if (!grpId && slot.category === 'repeat' && idx > 0) {
        const srcIdx = Math.min(idx - 1, Math.max(0, slot.repeatOfIndex));
        grpId = repeatGroupBySourceIdx.get(srcIdx);
      }
      return makeRoutineForSlot(slot, idx, grpId);
    });
  };

  const inferLocationFromSlots = (): WorkoutLocation => {
    const active = daySlots.slice(0, weeklyDays);
    if (active.every((s) => s.category === 'outdoor')) return 'outdoor';
    if (active.some((s) => s.category === 'class')) return 'gym';
    return initialLocation || 'gym';
  };

  const handleFinishPlan = () => {
    if (isPreviewMode) {
      setPreviewResult('plan');
      return;
    }

    const routines = buildRoutinesFromSlots();
    const cleanName = (planName.trim() || `${weeklyDays}-Day Plan`).toUpperCase();

    onComplete({
      planName: cleanName,
      email: initialEmail,
      displayName: initialDisplayName,
      userId: initialUserId,
      location: inferLocationFromSlots(),
      weeklyGoalDays: weeklyDays,
      bodyWeight: initialBodyWeight,
      heightFeet: initialHeightFeet || undefined,
      heightInches: initialHeightInches || undefined,
      heightCm: initialHeightCm || undefined,
      gender: initialGender,
      accentTheme: initialAccentTheme,
      unit,
      routines,
    });
  };

  const handleSkipPlan = () => {
    if (isPreviewMode) {
      setPreviewResult('skip');
      return;
    }
    if (onSkipPlan) {
      onSkipPlan();
    } else {
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-[90] flex items-end sm:items-center justify-center bg-black/85 backdrop-blur-sm p-0 sm:p-4">
      <div className="flex max-h-[94dvh] w-full max-w-[500px] flex-col rounded-t-3xl sm:rounded-3xl border border-accent/40 bg-[#101015] shadow-2xl overflow-hidden">
        {/* Safe Preview Banner */}
        {isPreviewMode && (
          <div className="flex items-center gap-1.5 bg-sky-500/18 border-b border-sky-400/35 px-4 py-2 text-[11px] font-black text-sky-200">
            <Eye className="w-3.5 h-3.5 shrink-0 text-sky-300" />
            <span>PREVIEW MODE — Your real plan &amp; account won&apos;t be changed</span>
          </div>
        )}

        {/* Top Header */}
        <div className="flex items-center justify-between border-b border-white/10 bg-[#14141B] px-5 py-3.5">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.22em] text-accent">
              {step === 0
                ? 'WELCOME TO PLATECLOCK'
                : `CREATE A PLAN • STEP ${step} OF 2`}
            </p>
            <h2 className="font-display italic text-2xl font-black uppercase leading-none text-white">
              {step === 0
                ? 'GET STARTED'
                : step === 1
                ? 'HOW MANY DAYS?'
                : 'PICK EACH DAY'}
            </h2>
          </div>
          {canDismiss && (
            <button
              type="button"
              onClick={onClose}
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white hover:bg-white/15"
              aria-label="Close setup"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Scrollable Mobile-First Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
          {previewResult ? (
            <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-5 text-center space-y-3">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500 text-[#09090B]">
                <Check className="w-6 h-6 stroke-[3]" />
              </div>
              <h3 className="font-display italic text-2xl font-black uppercase text-white">
                PREVIEW COMPLETE!
              </h3>
              <p className="text-xs text-[#C4C4CC] leading-relaxed">
                {previewResult === 'skip' ? (
                  <>
                    A new user who taps <strong className="text-white">No — Just Log Workouts</strong> lands straight on a clean <strong className="text-accent">WORKOUT</strong> screen with zero fake days — just big buttons for <strong className="text-white">Log Group Class</strong> and <strong className="text-white">Quick Lift</strong>.
                  </>
                ) : (
                  <>
                    A new user now lands on <strong className="text-white">PLAN</strong> with ONLY their{' '}
                    <strong className="text-accent">{weeklyDays} chosen days</strong>
                    {fillStarterMoves
                      ? ' (with suggested starter exercises).'
                      : ' — clean & blank with zero unwanted exercises dumped in!'}
                  </>
                )}
              </p>
              <div className="flex items-center justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setPreviewResult(null);
                    setStep(startAtWelcome ? 0 : 1);
                  }}
                  className="rounded-xl border border-white/15 bg-white/6 px-4 py-2 text-xs font-black uppercase tracking-wider text-white"
                >
                  Replay Preview
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl bg-accent px-4 py-2 text-xs font-black uppercase tracking-wider text-accent-ink"
                >
                  Back to My App
                </button>
              </div>
            </div>
          ) : step === 0 ? (
            /* SCREEN 1: SIMPLE YES/NO QUESTION — DO YOU WANT A WEEKLY PLAN? */
            <div className="space-y-4 py-1">
              <div className="space-y-1.5 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-accent text-accent-ink shadow-accent-soft">
                  <Dumbbell className="w-6 h-6 stroke-[2.5]" />
                </div>
                <h3 className="pt-2 font-display italic text-3xl font-black uppercase leading-tight text-white">
                  DO YOU WANT TO SET UP A WEEKLY PLAN?
                </h3>
                <p className="text-xs text-[#9A9AA6] max-w-sm mx-auto leading-relaxed">
                  Zero junk pre-loaded. Build a simple weekly schedule in 15 seconds, or skip straight to logging classes &amp; workouts.
                </p>
              </div>

              <div className="space-y-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="flex w-full items-center justify-between gap-3 rounded-2xl bg-accent px-5 py-4 text-left text-accent-ink shadow-accent-soft active:scale-[0.98] transition-all"
                >
                  <div>
                    <p className="font-display italic text-2xl font-black uppercase leading-none">
                      YES — SET UP MY PLAN
                    </p>
                    <p className="mt-1 text-[11px] font-bold opacity-85">
                      Pick how many days &amp; what you do each day
                    </p>
                  </div>
                  <ArrowRight className="w-6 h-6 shrink-0 stroke-[2.8]" />
                </button>

                <button
                  type="button"
                  onClick={handleSkipPlan}
                  className="flex w-full items-center justify-between gap-3 rounded-2xl border border-white/15 bg-[#16161F] px-5 py-4 text-left text-white hover:border-accent/45 active:scale-[0.98] transition-all"
                >
                  <div>
                    <p className="font-display italic text-2xl font-black uppercase leading-none">
                      NO — JUST LOG WORKOUTS
                    </p>
                    <p className="mt-1 text-[11px] text-[#9A9AA6]">
                      Skip planning — log a class or workout anytime
                    </p>
                  </div>
                  <Activity className="w-5 h-5 shrink-0 text-accent" />
                </button>
              </div>

              {/* Non-pushy sign-in footer */}
              <div className="pt-2 border-t border-white/8 text-center space-y-2">
                <p className="inline-flex items-center justify-center gap-1.5 text-[11px] text-[#8E8E98]">
                  <Cloud className="w-3.5 h-3.5 text-accent shrink-0" />
                  No account needed to start — sign in anytime to save your info.
                </p>
                {(!isSignedIn || isPreviewMode) && onOpenCloudSignIn && !isPreviewMode && (
                  <div>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenCloudSignIn();
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-accent hover:underline"
                    >
                      <LogIn className="w-3.5 h-3.5" />
                      Already have an account? Sign In
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : step === 1 ? (
            /* SCREEN 2: HOW MANY DAYS PER WEEK? */
            <>
              <div className="space-y-2.5">
                <p className="text-xs font-black uppercase tracking-wider text-white">
                  1. How many days per week do you train?
                </p>
                <div className="grid grid-cols-7 gap-1.5">
                  {[1, 2, 3, 4, 5, 6, 7].map((n) => {
                    const active = weeklyDays === n;
                    return (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setWeeklyDays(n)}
                        className={`flex h-14 items-center justify-center rounded-2xl border font-display italic text-2xl font-black transition-all active:scale-95 ${
                          active
                            ? 'border-accent bg-accent text-accent-ink shadow-accent-soft'
                            : 'border-white/10 bg-[#17171F] text-white/80 hover:border-white/25'
                        }`}
                      >
                        {n}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-black uppercase tracking-wider text-white">
                  2. Plan name
                </label>
                <input
                  type="text"
                  maxLength={40}
                  value={planName}
                  onChange={(e) => setPlanName(e.target.value)}
                  placeholder="e.g. My Plan, Gym + Classes, 3-Day Split"
                  className="w-full rounded-2xl border border-white/15 bg-[#0B0B10] px-4 py-3.5 text-sm font-bold text-white placeholder:text-[#5E5E6A] focus:border-accent focus:outline-none"
                />
              </div>
            </>
          ) : (
            /* SCREEN 3: SIMPLE 3-4 TILE PICKER PER DAY — BLANK BY DEFAULT! */
            <div className="space-y-3.5">
              <p className="text-xs text-[#A1A1AA] leading-relaxed">
                Tap what kind of day each one is. Weights days start <strong className="text-white">clean &amp; blank</strong> so you only add what you actually do.
              </p>

              {Array.from({ length: weeklyDays }, (_, idx) => {
                const slot = daySlots[idx];
                const primaryTiles = DAY_TILES.filter((t) => t.id !== 'repeat');
                const isRepeat = slot.category === 'repeat' && idx > 0;

                return (
                  <div
                    key={idx}
                    className="rounded-2xl border border-white/10 bg-[#15151C] p-3.5 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display italic text-xl font-black uppercase text-accent">
                        DAY {idx + 1}
                      </span>

                      <select
                        value={slot.weekday !== undefined ? String(slot.weekday) : ''}
                        onChange={(e) =>
                          updateSlot(idx, {
                            weekday: e.target.value === '' ? undefined : Number(e.target.value),
                          })
                        }
                        aria-label={`Day ${idx + 1} weekday`}
                        className="rounded-xl border border-white/10 bg-[#0C0C11] px-2.5 py-1 text-[11px] font-bold text-white/85 focus:border-accent focus:outline-none"
                      >
                        {WEEKDAY_OPTIONS.map((w) => (
                          <option key={w.value} value={w.value}>
                            {w.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Uniform 3-Tile Row on EVERY Day (Weights | Class | Outdoor) */}
                    <div className="grid grid-cols-3 gap-2">
                      {primaryTiles.map((tile) => {
                        const Icon = tile.icon;
                        const active = !isRepeat && slot.category === tile.id;
                        const shortLabel =
                          tile.id === 'weights'
                            ? 'Weights'
                            : tile.id === 'class'
                            ? 'Class'
                            : 'Outdoor';
                        return (
                          <button
                            key={tile.id}
                            type="button"
                            onClick={() => updateSlot(idx, { category: tile.id })}
                            className={`flex flex-col items-center justify-center gap-1 rounded-2xl border py-3 px-2 text-center transition-all active:scale-95 ${
                              active
                                ? `${tile.accentBorder} ${tile.accentBg} ${tile.accentText}`
                                : 'border-white/8 bg-[#0C0C11] text-white/75 hover:border-white/25 hover:text-white'
                            }`}
                          >
                            <Icon className="w-4 h-4 shrink-0 stroke-[2.3]" />
                            <span className="text-[11px] font-black uppercase tracking-wider leading-none">
                              {shortLabel}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Uniform Compact Repeat Strip on Day 2+ */}
                    {idx > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                        <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-[#7A7A86]">
                          <Repeat className="w-3 h-3" />
                          Or repeat:
                        </span>
                        {Array.from({ length: idx }, (_, earlierIdx) => {
                          const isRef = isRepeat && slot.repeatOfIndex === earlierIdx;
                          return (
                            <button
                              key={earlierIdx}
                              type="button"
                              onClick={() =>
                                updateSlot(idx, {
                                  category: 'repeat',
                                  repeatOfIndex: earlierIdx,
                                })
                              }
                              className={`rounded-lg px-2.5 py-1 text-[10px] font-black uppercase tracking-wider transition active:scale-95 ${
                                isRef
                                  ? 'bg-accent text-accent-ink shadow-accent-soft'
                                  : 'border border-white/10 bg-[#0B0B10] text-[#9A9AA6] hover:border-white/25 hover:text-white'
                              }`}
                            >
                              Day {earlierIdx + 1}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Clean Studio Toggle Switch for Optional Starter Moves (OFF by default) */}
              <button
                type="button"
                onClick={() => setFillStarterMoves((v) => !v)}
                className="flex w-full items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#14141B] px-4 py-3 text-left transition hover:border-white/20"
              >
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-white">
                    Suggest starter exercises
                  </p>
                  <p className="text-[10px] text-[#8E8E98]">
                    Off = start Weights days blank so you add only your own
                  </p>
                </div>
                <span
                  className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
                    fillStarterMoves ? 'bg-accent' : 'bg-white/15'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 h-5 w-5 rounded-full bg-[#09090B] transition-transform ${
                      fillStarterMoves ? 'left-5' : 'left-0.5'
                    }`}
                  />
                </span>
              </button>
            </div>
          )}
        </div>

        {/* Bottom Sticky Action Bar (Steps 1 & 2 only) */}
        {!previewResult && step !== 0 && (
          <div className="border-t border-white/10 bg-[#14141B] px-5 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] flex items-center gap-2.5">
            {step === 1 ? (
              <>
                {startAtWelcome && (
                  <button
                    type="button"
                    onClick={() => setStep(0)}
                    className="inline-flex h-12 items-center justify-center gap-1 rounded-2xl border border-white/12 bg-white/5 px-4 text-xs font-black uppercase tracking-wider text-white active:scale-95"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    Back
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="flex-1 inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-accent px-5 font-display text-xl font-black uppercase tracking-wider text-accent-ink shadow-accent-soft active:scale-95"
                >
                  Next
                  <ArrowRight className="w-4 h-4" />
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="inline-flex h-12 items-center justify-center gap-1 rounded-2xl border border-white/12 bg-white/5 px-4 text-xs font-black uppercase tracking-wider text-white active:scale-95"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Back
                </button>
                <button
                  type="button"
                  onClick={handleFinishPlan}
                  className="flex-1 inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-accent px-5 font-display text-xl font-black uppercase tracking-wider text-accent-ink shadow-accent-soft active:scale-95"
                >
                  {isPreviewMode ? 'Finish Preview' : 'Go to My Plan'}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
