import {
  ArrowLeft,
  ArrowRight,
  Check,
  Cloud,
  Dumbbell,
  Eye,
  Flame,
  Pencil,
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
  isSignedIn?: boolean;
  onPreviewAccent?: (accent: AccentThemeId) => void;
  onChangeUnit?: (unit: WeightUnit) => void;
  onOpenPlateCalc?: (
    initialWeight?: number,
    onApply?: (weight: number) => void,
    initialBarId?: string
  ) => void;
  onOpenCloudSignIn?: () => void;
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

type DayCategory = 'strength' | 'class' | 'outdoor' | 'hiit' | 'custom' | 'repeat';

interface DaySlot {
  category: DayCategory;
  repeatOfIndex: number; // 0-based earlier day when category === 'repeat'
  weekday?: number; // 0=Sun..6=Sat
}

const BIG_TILES: Array<{
  id: DayCategory;
  label: string;
  sub: string;
  icon: typeof Dumbbell;
  accentBg: string;
  accentBorder: string;
  accentText: string;
}> = [
  {
    id: 'strength',
    label: 'Strength / Gym',
    sub: 'Preset lift split',
    icon: Dumbbell,
    accentBg: 'bg-accent/18',
    accentBorder: 'border-accent',
    accentText: 'text-accent',
  },
  {
    id: 'class',
    label: 'Group Class',
    sub: 'Pick class in Plan',
    icon: Sparkles,
    accentBg: 'bg-purple-500/18',
    accentBorder: 'border-purple-400',
    accentText: 'text-purple-300',
  },
  {
    id: 'outdoor',
    label: 'Outdoor / Run',
    sub: 'Run, walk, stairs',
    icon: Trees,
    accentBg: 'bg-emerald-500/18',
    accentBorder: 'border-emerald-400',
    accentText: 'text-emerald-300',
  },
  {
    id: 'hiit',
    label: 'HIIT / Core',
    sub: 'Conditioning & abs',
    icon: Flame,
    accentBg: 'bg-[#FF4D5E]/18',
    accentBorder: 'border-[#FF4D5E]',
    accentText: 'text-[#FF7582]',
  },
  {
    id: 'custom',
    label: 'Custom Lift',
    sub: 'Build your own',
    icon: Pencil,
    accentBg: 'bg-sky-500/18',
    accentBorder: 'border-sky-400',
    accentText: 'text-sky-300',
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

const STRENGTH_SPLITS: Array<{
  title: string;
  tag: RoutineTag;
  exerciseIds: string[];
}> = [
  {
    title: 'UPPER BODY',
    tag: 'POWER',
    exerciseIds: ['bench-press', 'pull-ups', 'overhead-press', 'bicep-curl', 'skull-crushers'],
  },
  {
    title: 'LEGS & CORE',
    tag: 'STRENGTH',
    exerciseIds: ['back-squat', 'deadlift', 'walking-lunges', 'calf-raise', 'crunches'],
  },
  {
    title: 'BACK & ARMS',
    tag: 'HYPERTROPHY',
    exerciseIds: ['barbell-row', 'pull-ups', 'incline-db-press', 'bicep-curl', 'forearm-curl'],
  },
  {
    title: 'FULL BODY',
    tag: 'STRENGTH',
    exerciseIds: ['back-squat', 'bench-press', 'pull-ups', 'push-press', 'crunches'],
  },
];

function defaultDaySlots(count: number): DaySlot[] {
  const byCount: Record<number, Array<{ cat: DayCategory; rep?: number }>> = {
    1: [{ cat: 'strength' }],
    2: [{ cat: 'strength' }, { cat: 'strength' }],
    3: [{ cat: 'strength' }, { cat: 'strength' }, { cat: 'outdoor' }],
    4: [
      { cat: 'strength' },
      { cat: 'strength' },
      { cat: 'repeat', rep: 0 },
      { cat: 'repeat', rep: 1 },
    ],
    5: [
      { cat: 'strength' },
      { cat: 'strength' },
      { cat: 'repeat', rep: 0 },
      { cat: 'repeat', rep: 1 },
      { cat: 'outdoor' },
    ],
    6: [
      { cat: 'strength' },
      { cat: 'strength' },
      { cat: 'class' },
      { cat: 'repeat', rep: 0 },
      { cat: 'repeat', rep: 1 },
      { cat: 'outdoor' },
    ],
    7: [
      { cat: 'strength' },
      { cat: 'strength' },
      { cat: 'class' },
      { cat: 'outdoor' },
      { cat: 'repeat', rep: 0 },
      { cat: 'repeat', rep: 1 },
      { cat: 'hiit' },
    ],
  };

  const pattern = byCount[count] ?? byCount[4];
  return Array.from({ length: 7 }, (_, i) => ({
    category: pattern[i]?.cat ?? 'strength',
    repeatOfIndex: pattern[i]?.rep ?? 0,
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
  isSignedIn = false,
  onOpenCloudSignIn,
  onComplete,
  onClose,
}: SetupWizardModalProps) {
  const [step, setStep] = useState<1 | 2>(1);
  const [weeklyDays, setWeeklyDays] = useState<number>(
    isPreviewMode ? 4 : Math.min(7, Math.max(1, initialWeeklyDays || 4))
  );
  const [planName, setPlanName] = useState<string>(() => {
    if (isPreviewMode) return 'My Workout Plan';
    if (isNewPlanMode) return '';
    return initialPlanName && initialPlanName !== 'MY GARAGE PLAN'
      ? initialPlanName
      : 'My Workout Plan';
  });
  const [daySlots, setDaySlots] = useState<DaySlot[]>(() =>
    defaultDaySlots(isPreviewMode ? 4 : Math.min(7, Math.max(1, initialWeeklyDays || 4)))
  );
  const [previewDone, setPreviewDone] = useState(false);

  const exMap = useMemo(
    () => new Map(exercises.map((e) => [e.id, e])),
    [exercises]
  );

  const handleSelectDays = (count: number) => {
    setWeeklyDays(count);
    setDaySlots(defaultDaySlots(count));
  };

  const updateSlot = (idx: number, patch: Partial<DaySlot>) => {
    setDaySlots((prev) =>
      prev.map((slot, i) => (i === idx ? { ...slot, ...patch } : slot))
    );
  };

  const buildRoutinesFromSlots = (): WorkoutRoutine[] => {
    const nowIso = new Date().toISOString();
    const stamp = Date.now().toString(36);
    const activeSlots = daySlots.slice(0, weeklyDays);

    // Count non-repeat strength days so 1 day = Full Body, 2+ days = Upper / Legs / Back / Full Body
    const uniqueStrengthCount = activeSlots.filter((s) => s.category === 'strength').length;
    const strengthSplitIndexBySlot = new Map<number, number>();
    let seenStrength = 0;
    activeSlots.forEach((slot, idx) => {
      if (slot.category === 'strength') {
        strengthSplitIndexBySlot.set(idx, seenStrength++);
      }
    });

    // Assign repeatGroupIds for any day that another day repeats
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
          subtitle: 'Tap Edit in Plan to pick exact class & length',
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
          subtitle: 'Outdoor Run — tweak distance or swap to Walk/Stairs in Plan',
          tag: 'RUN / CARDIO',
          accent: 'crimson',
          repeatGroupId,
          scheduledWeekday: slot.weekday,
          exercises: exList,
          createdAt: nowIso,
        };
      }

      if (effectiveSlot.category === 'hiit') {
        const ids = ['push-ups', 'walking-lunges', 'crunches', 'plank-hold'];
        const exList = buildExercisesForIds(ids, dayIdx);
        return {
          id: `rt-${stamp}-${dayIdx + 1}`,
          name: `${dayPrefix} — HIIT & CORE`,
          subtitle: 'Push-Ups, Lunges, Crunches, Plank',
          tag: 'METCON',
          accent: 'crimson',
          repeatGroupId,
          scheduledWeekday: slot.weekday,
          exercises: exList,
          createdAt: nowIso,
        };
      }

      if (effectiveSlot.category === 'custom') {
        const ids = ['bench-press', 'back-squat', 'pull-ups'];
        const exList = buildExercisesForIds(ids, dayIdx);
        return {
          id: `rt-${stamp}-${dayIdx + 1}`,
          name: `${dayPrefix} — CUSTOM WORKOUT`,
          subtitle: 'Tap Edit in Plan to add your own exercises & weights',
          tag: 'STRENGTH',
          accent: 'volt',
          repeatGroupId,
          scheduledWeekday: slot.weekday,
          exercises: exList,
          createdAt: nowIso,
        };
      }

      // Strength / Gym preset (auto-varied cleanly across days!)
      const splitIdx =
        uniqueStrengthCount <= 1
          ? 3 // Full Body
          : (strengthSplitIndexBySlot.get(sourceIdx) ?? 0) % STRENGTH_SPLITS.length;
      const split = STRENGTH_SPLITS[splitIdx];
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

  const handleFinish = () => {
    if (isPreviewMode) {
      setPreviewDone(true);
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

  return (
    <div className="fixed inset-0 z-[90] flex items-end sm:items-center justify-center bg-black/85 backdrop-blur-sm p-0 sm:p-4">
      <div className="flex max-h-[94dvh] w-full max-w-[520px] flex-col rounded-t-3xl sm:rounded-3xl border border-accent/40 bg-[#101015] shadow-2xl overflow-hidden">
        {/* Safe Preview Banner */}
        {isPreviewMode && (
          <div className="flex items-center justify-between gap-2 bg-sky-500/18 border-b border-sky-400/35 px-4 py-2 text-[11px] font-black text-sky-200">
            <span className="inline-flex items-center gap-1.5">
              <Eye className="w-3.5 h-3.5 shrink-0 text-sky-300" />
              PREVIEW MODE — Your real plan &amp; account will NOT be changed
            </span>
          </div>
        )}

        {/* Top Header */}
        <div className="flex items-center justify-between border-b border-white/10 bg-[#14141B] px-5 py-3.5">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.22em] text-accent">
              STEP {step} OF 2 • QUICK PLAN SETUP
            </p>
            <h2 className="font-display italic text-2xl font-black uppercase leading-none text-white">
              {step === 1 ? 'HOW MANY DAYS?' : 'TAP EACH DAY'}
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

        {/* Non-pushy guest notice */}
        {(!isSignedIn || isPreviewMode) && (
          <div className="flex items-center justify-between gap-2 border-b border-white/8 bg-[#121218] px-5 py-2 text-[11px] text-[#B4B4BE]">
            <span className="inline-flex items-center gap-1.5">
              <Cloud className="w-3.5 h-3.5 text-accent shrink-0" />
              No sign-in needed — sign in anytime to save your info.
            </span>
            {onOpenCloudSignIn && !isPreviewMode && (
              <button
                type="button"
                onClick={onOpenCloudSignIn}
                className="shrink-0 font-black uppercase text-accent hover:underline"
              >
                Sign In
              </button>
            )}
          </div>
        )}

        {/* Scrollable Mobile-First Body */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-5 space-y-5">
          {previewDone ? (
            <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-5 text-center space-y-3">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500 text-[#09090B]">
                <Check className="w-6 h-6 stroke-[3]" />
              </div>
              <h3 className="font-display italic text-2xl font-black uppercase text-white">
                PREVIEW COMPLETE!
              </h3>
              <p className="text-xs text-[#C4C4CC] leading-relaxed">
                A new user would now land straight on <strong className="text-white">PLAN</strong> with their{' '}
                <strong className="text-accent">{weeklyDays}-day plan</strong> ready to fine-tune classes, exercises &amp; weights. None of your real data was touched.
              </p>
              <div className="flex items-center justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setPreviewDone(false);
                    setStep(1);
                  }}
                  className="rounded-xl border border-white/15 bg-white/6 px-4 py-2 text-xs font-black uppercase tracking-wider text-white"
                >
                  Replay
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
          ) : step === 1 ? (
            <>
              {/* Big Mobile-First Day Selector (1–7) */}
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
                        onClick={() => handleSelectDays(n)}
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

              {/* Plan Name Input */}
              <div className="space-y-1.5">
                <label className="block text-xs font-black uppercase tracking-wider text-white">
                  2. Name your plan
                </label>
                <input
                  type="text"
                  maxLength={40}
                  value={planName}
                  onChange={(e) => setPlanName(e.target.value)}
                  placeholder="e.g. My Workout Plan, 4-Day Split, Classes + Lift"
                  className="w-full rounded-2xl border border-white/15 bg-[#0B0B10] px-4 py-3.5 text-sm font-bold text-white placeholder:text-[#5E5E6A] focus:border-accent focus:outline-none"
                />
                <p className="text-[11px] text-[#8E8E98]">
                  Next you&apos;ll tap a big category tile for each day — then fine-tune any classes or exercises on PLAN.
                </p>
              </div>
            </>
          ) : (
            /* STEP 2: 5–6 BIG VISUAL CATEGORY TILES PER DAY */
            <div className="space-y-3.5">
              <p className="text-xs text-[#A1A1AA] leading-relaxed">
                Tap a category for each day — you&apos;ll fine-tune exact classes, moves, and weights right on{' '}
                <strong className="text-white">PLAN</strong> next.
              </p>

              {Array.from({ length: weeklyDays }, (_, idx) => {
                const slot = daySlots[idx];
                const tilesForDay =
                  idx === 0 ? BIG_TILES.filter((t) => t.id !== 'repeat') : BIG_TILES;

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

                    {/* 5–6 Big Fire Category Tiles (Mobile-First 2x3 Grid) */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {tilesForDay.map((tile) => {
                        const Icon = tile.icon;
                        const active = slot.category === tile.id;
                        return (
                          <button
                            key={tile.id}
                            type="button"
                            onClick={() =>
                              updateSlot(idx, {
                                category: tile.id,
                                repeatOfIndex:
                                  tile.id === 'repeat'
                                    ? Math.min(idx - 1, Math.max(0, slot.repeatOfIndex))
                                    : slot.repeatOfIndex,
                              })
                            }
                            className={`flex items-center gap-2.5 rounded-2xl border px-3 py-2.5 text-left transition-all active:scale-95 ${
                              active
                                ? `${tile.accentBorder} ${tile.accentBg} ${tile.accentText} shadow-sm`
                                : 'border-white/8 bg-[#0C0C11] text-white/80 hover:border-white/25'
                            }`}
                          >
                            <Icon className="w-4 h-4 shrink-0 stroke-[2.3]" />
                            <div className="min-w-0">
                              <p className="truncate text-[11px] font-black uppercase leading-tight">
                                {tile.label}
                              </p>
                              <p
                                className={`truncate text-[9px] font-semibold leading-tight mt-0.5 ${
                                  active ? 'opacity-85' : 'text-[#7A7A86]'
                                }`}
                              >
                                {tile.sub}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {/* If Repeat Day is selected, show compact 1-tap Day 1 / Day 2 chips */}
                    {slot.category === 'repeat' && idx > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#8E8E98]">
                          Repeat:
                        </span>
                        {Array.from({ length: idx }, (_, earlierIdx) => {
                          const isRef = slot.repeatOfIndex === earlierIdx;
                          return (
                            <button
                              key={earlierIdx}
                              type="button"
                              onClick={() => updateSlot(idx, { repeatOfIndex: earlierIdx })}
                              className={`rounded-lg px-2.5 py-1 text-[10px] font-black uppercase tracking-wider transition ${
                                isRef
                                  ? 'bg-accent text-accent-ink'
                                  : 'border border-white/10 bg-[#0B0B10] text-white/75 hover:text-white'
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
            </div>
          )}
        </div>

        {/* Bottom Sticky Mobile-First Action Bar */}
        {!previewDone && (
          <div className="border-t border-white/10 bg-[#14141B] px-5 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] flex items-center gap-2.5">
            {step === 2 ? (
              <>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="inline-flex h-12 items-center justify-center gap-1.5 rounded-2xl border border-white/12 bg-white/5 px-4 text-xs font-black uppercase tracking-wider text-white active:scale-95"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Back
                </button>
                <button
                  type="button"
                  onClick={handleFinish}
                  className="flex-1 inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-accent px-5 font-display text-xl font-black uppercase tracking-wider text-accent-ink shadow-accent-soft active:scale-95"
                >
                  <Sparkles className="w-4 h-4" />
                  {isPreviewMode ? 'Finish Preview' : 'Go to My Plan'}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setStep(2)}
                className="w-full inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-accent px-5 font-display text-xl font-black uppercase tracking-wider text-accent-ink shadow-accent-soft active:scale-95"
              >
                Next: Tap Each Day
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
