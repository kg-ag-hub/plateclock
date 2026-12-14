import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  Cloud,
  Dumbbell,
  Eye,
  Home,
  Sparkles,
  Trees,
  Warehouse,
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

type DaySelectionKey =
  | 'preset:full-body'
  | 'preset:upper'
  | 'preset:lower'
  | 'preset:push'
  | 'preset:pull'
  | 'preset:legs-core'
  | 'preset:chest-arms'
  | 'custom:lift'
  | 'class:hiit-full-body'
  | 'class:strength-barbell'
  | 'class:cycle-spin'
  | 'class:yoga-flow'
  | 'class:pilates-core'
  | 'class:boxing-cardio'
  | 'outdoor:run'
  | 'outdoor:walk'
  | 'outdoor:stairs'
  | `repeat:${number}`;

interface DaySlot {
  selection: DaySelectionKey;
  customTitle: string;
  classMinutes: number;
  weekday?: number; // 0=Sun..6=Sat
}

interface PresetOptionDef {
  key: DaySelectionKey;
  label: string;
  dayTitle: string;
  tag: RoutineTag;
  exerciseIds: string[];
  preview: string;
}

const PRESET_WORKOUTS: PresetOptionDef[] = [
  {
    key: 'preset:full-body',
    label: 'Preset — Full Body Strength',
    dayTitle: 'FULL BODY',
    tag: 'STRENGTH',
    exerciseIds: ['back-squat', 'bench-press', 'pull-ups', 'overhead-press', 'crunches'],
    preview: 'Squats, Bench Press, Pull-Ups, Overhead Press, Crunches',
  },
  {
    key: 'preset:upper',
    label: 'Preset — Upper Body',
    dayTitle: 'UPPER BODY',
    tag: 'HYPERTROPHY',
    exerciseIds: ['bench-press', 'pull-ups', 'overhead-press', 'bicep-curl', 'skull-crushers'],
    preview: 'Bench Press, Pull-Ups, Overhead Press, Bicep Curls, Skull Crushers',
  },
  {
    key: 'preset:lower',
    label: 'Preset — Lower Body & Core',
    dayTitle: 'LEGS & CORE',
    tag: 'STRENGTH',
    exerciseIds: ['back-squat', 'deadlift', 'walking-lunges', 'calf-raise', 'crunches'],
    preview: 'Squats, Deadlift, Lunges, Toe Lifts, Crunches',
  },
  {
    key: 'preset:push',
    label: 'Preset — Push (Chest, Shoulders, Tris)',
    dayTitle: 'PUSH DAY',
    tag: 'POWER',
    exerciseIds: ['bench-press', 'incline-db-press', 'overhead-press', 'lateral-raise', 'skull-crushers'],
    preview: 'Bench Press, Incline Press, Overhead Press, Lateral Raises, Skull Crushers',
  },
  {
    key: 'preset:pull',
    label: 'Preset — Pull (Back & Biceps)',
    dayTitle: 'PULL DAY',
    tag: 'STRENGTH',
    exerciseIds: ['deadlift', 'pull-ups', 'barbell-row', 'bicep-curl', 'forearm-curl'],
    preview: 'Deadlift, Pull-Ups, Rows, Bicep Curls, Forearm Curls',
  },
  {
    key: 'preset:chest-arms',
    label: 'Preset — Chest & Arms',
    dayTitle: 'CHEST & ARMS',
    tag: 'POWER',
    exerciseIds: ['bench-press', 'weighted-dips', 'skull-crushers', 'bicep-curl', 'forearm-curl'],
    preview: 'Bench Press, Dips, Skull Crushers, Bicep Curls, Forearm Curls',
  },
  {
    key: 'preset:legs-core',
    label: 'Preset — Legs, Core & Shoulders',
    dayTitle: 'LEGS, CORE & SHOULDERS',
    tag: 'STRENGTH',
    exerciseIds: ['back-squat', 'pull-ups', 'deadlift', 'push-press', 'calf-raise', 'crunches'],
    preview: 'Squats, Pull-Ups, Deadlift, Push Press, Toe Lifts, Crunches',
  },
];

const GYM_CLASS_OPTIONS: Array<{
  key: DaySelectionKey;
  classTypeId: string;
  label: string;
  dayTitle: string;
  defaultMinutes: number;
}> = [
  {
    key: 'class:hiit-full-body',
    classTypeId: 'hiit-bootcamp',
    label: 'Gym Class — HIIT / Bootcamp',
    dayTitle: 'HIIT / BOOTCAMP CLASS',
    defaultMinutes: 45,
  },
  {
    key: 'class:strength-barbell',
    classTypeId: 'strength-barbell',
    label: 'Gym Class — Barbell / Sculpt Strength',
    dayTitle: 'STRENGTH CLASS',
    defaultMinutes: 45,
  },
  {
    key: 'class:cycle-spin',
    classTypeId: 'indoor-cycle',
    label: 'Gym Class — Indoor Cycle / Spin',
    dayTitle: 'CYCLE CLASS',
    defaultMinutes: 45,
  },
  {
    key: 'class:yoga-flow',
    classTypeId: 'yoga-vinyasa',
    label: 'Gym Class — Yoga / Flow',
    dayTitle: 'YOGA CLASS',
    defaultMinutes: 60,
  },
  {
    key: 'class:pilates-core',
    classTypeId: 'pilates-sculpt',
    label: 'Gym Class — Pilates / Core',
    dayTitle: 'PILATES / CORE CLASS',
    defaultMinutes: 45,
  },
  {
    key: 'class:boxing-cardio',
    classTypeId: 'boxing-kickboxing',
    label: 'Gym Class — Boxing / Kickboxing',
    dayTitle: 'BOXING CLASS',
    defaultMinutes: 45,
  },
];

const OUTDOOR_OPTIONS: PresetOptionDef[] = [
  {
    key: 'outdoor:run',
    label: 'Outdoor — Run Day',
    dayTitle: 'RUN DAY',
    tag: 'RUN / CARDIO',
    exerciseIds: ['outdoor-run'],
    preview: 'Outdoor Run (tracks distance, time & active calories)',
  },
  {
    key: 'outdoor:walk',
    label: 'Outdoor — Brisk Walk / Recovery',
    dayTitle: 'OUTDOOR WALK',
    tag: 'RUN / CARDIO',
    exerciseIds: ['power-walk'],
    preview: 'Brisk Outdoor Walk (steady low-impact cardio)',
  },
  {
    key: 'outdoor:stairs',
    label: 'Outdoor — Stairs / Sprints + Core',
    dayTitle: 'STAIRS & CORE',
    tag: 'RUN / CARDIO',
    exerciseIds: ['stairs', 'plank-hold'],
    preview: 'Stairs / Sprints + Plank Hold',
  },
];

const LOCATION_PILLS: Array<{
  id: WorkoutLocation;
  label: string;
  icon: typeof Building2;
}> = [
  { id: 'gym', label: 'Commercial Gym', icon: Building2 },
  { id: 'garage', label: 'Home Gym', icon: Warehouse },
  { id: 'home', label: 'Limited Weights', icon: Home },
  { id: 'outdoor', label: 'Outdoor / Run', icon: Trees },
];

const WEEKDAY_OPTIONS: Array<{ value: string; label: string }> = [
  { value: '', label: 'Flexible day' },
  { value: '0', label: 'Every Sun' },
  { value: '1', label: 'Every Mon' },
  { value: '2', label: 'Every Tue' },
  { value: '3', label: 'Every Wed' },
  { value: '4', label: 'Every Thu' },
  { value: '5', label: 'Every Fri' },
  { value: '6', label: 'Every Sat' },
];

function defaultDaySlots(count: number, location: WorkoutLocation): DaySlot[] {
  const presetsByCount: Record<number, DaySelectionKey[]> = {
    1: ['preset:full-body'],
    2: ['preset:upper', 'preset:lower'],
    3: ['preset:push', 'preset:pull', 'preset:lower'],
    4: ['preset:upper', 'preset:lower', 'repeat:0', 'repeat:1'],
    5: ['preset:upper', 'preset:lower', 'repeat:0', 'repeat:1', 'outdoor:run'],
    6: ['preset:push', 'preset:pull', 'preset:lower', 'repeat:0', 'repeat:1', 'repeat:2'],
    7: ['preset:push', 'preset:pull', 'preset:lower', 'outdoor:run', 'repeat:0', 'repeat:1', 'class:yoga-flow'],
  };

  const outdoorDefaults: DaySelectionKey[] = [
    'outdoor:run',
    'preset:full-body',
    'outdoor:walk',
    'outdoor:run',
    'outdoor:stairs',
    'preset:full-body',
    'outdoor:walk',
  ];

  const base =
    location === 'outdoor'
      ? outdoorDefaults
      : presetsByCount[count] ?? presetsByCount[4];

  return Array.from({ length: 7 }, (_, i) => ({
    selection: base[i] ?? 'preset:full-body',
    customTitle: '',
    classMinutes: 45,
    weekday: undefined,
  }));
}

function getSlotSummary(slot: DaySlot, allSlots: DaySlot[]): string {
  if (slot.selection.startsWith('repeat:')) {
    const refIdx = Number(slot.selection.split(':')[1] ?? 0);
    const target = allSlots[refIdx];
    const targetDesc = target ? getSlotSummary(target, allSlots) : 'Same workout';
    return `Synced with Day ${refIdx + 1} — ${targetDesc}`;
  }
  if (slot.selection === 'custom:lift') {
    return 'Blank custom day — add your exact exercises & weights on the PLAN tab.';
  }
  const preset = [...PRESET_WORKOUTS, ...OUTDOOR_OPTIONS].find(
    (p) => p.key === slot.selection
  );
  if (preset) return preset.preview;
  const cls = GYM_CLASS_OPTIONS.find((c) => c.key === slot.selection);
  if (cls) return `${cls.dayTitle} • ${slot.classMinutes} min group class`;
  return '';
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
  const [location, setLocation] = useState<WorkoutLocation>(
    isPreviewMode ? 'gym' : initialLocation || 'gym'
  );
  const [planName, setPlanName] = useState<string>(() => {
    if (isPreviewMode) return 'My Workout Plan';
    if (isNewPlanMode) return '';
    return initialPlanName && initialPlanName !== 'MY GARAGE PLAN'
      ? initialPlanName
      : 'My Workout Plan';
  });
  const [daySlots, setDaySlots] = useState<DaySlot[]>(() =>
    defaultDaySlots(
      isPreviewMode ? 4 : Math.min(7, Math.max(1, initialWeeklyDays || 4)),
      isPreviewMode ? 'gym' : initialLocation || 'gym'
    )
  );
  const [previewDone, setPreviewDone] = useState(false);

  const exMap = useMemo(
    () => new Map(exercises.map((e) => [e.id, e])),
    [exercises]
  );

  const handleSelectDays = (count: number) => {
    setWeeklyDays(count);
    setDaySlots(defaultDaySlots(count, location));
  };

  const handleSelectLocation = (nextLoc: WorkoutLocation) => {
    setLocation(nextLoc);
    if (nextLoc === 'outdoor' || location === 'outdoor') {
      setDaySlots(defaultDaySlots(weeklyDays, nextLoc));
    }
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

    // Assign repeatGroupIds for any day that another day repeats
    const repeatGroupBySourceIdx = new Map<number, string>();
    activeSlots.forEach((slot) => {
      if (slot.selection.startsWith('repeat:')) {
        const srcIdx = Number(slot.selection.split(':')[1] ?? 0);
        if (srcIdx >= 0 && srcIdx < weeklyDays && !repeatGroupBySourceIdx.has(srcIdx)) {
          repeatGroupBySourceIdx.set(srcIdx, `grp-${stamp}-${srcIdx + 1}`);
        }
      }
    });

    const buildExercisesForIds = (ids: string[], dayIdx: number) => {
      return ids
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
    };

    const makeRoutineForSlot = (
      slot: DaySlot,
      dayIdx: number,
      repeatGroupId?: string
    ): WorkoutRoutine => {
      const dayPrefix = `DAY ${dayIdx + 1}`;
      // Resolve repeated source if needed
      let effectiveSlot = slot;
      if (slot.selection.startsWith('repeat:')) {
        const srcIdx = Number(slot.selection.split(':')[1] ?? 0);
        if (srcIdx >= 0 && srcIdx < dayIdx) {
          effectiveSlot = activeSlots[srcIdx];
        }
      }

      if (effectiveSlot.selection.startsWith('class:')) {
        const clsOpt =
          GYM_CLASS_OPTIONS.find((c) => c.key === effectiveSlot.selection) ??
          GYM_CLASS_OPTIONS[0];
        const catalogCls = getGroupClassById(clsOpt.classTypeId);
        const title = effectiveSlot.customTitle.trim() || clsOpt.dayTitle;
        return {
          id: `rt-${stamp}-${dayIdx + 1}`,
          name: `${dayPrefix} — ${title.toUpperCase()}`,
          subtitle: `${catalogCls.name} • ${effectiveSlot.classMinutes || clsOpt.defaultMinutes} min`,
          tag: 'GROUP CLASS',
          accent: 'chalk',
          repeatGroupId,
          scheduledWeekday: slot.weekday,
          classMeta: {
            classTypeId: catalogCls.id,
            durationMinutes: effectiveSlot.classMinutes || clsOpt.defaultMinutes,
            customLabel: effectiveSlot.customTitle.trim() || undefined,
          },
          exercises: [],
          createdAt: nowIso,
        };
      }

      if (effectiveSlot.selection === 'custom:lift') {
        const title = effectiveSlot.customTitle.trim() || 'CUSTOM WORKOUT';
        // Give 3 versatile starter moves they can swap/edit immediately on PLAN
        const starterIds =
          location === 'home'
            ? ['push-ups', 'back-squat', 'crunches']
            : ['bench-press', 'back-squat', 'pull-ups'];
        const exList = buildExercisesForIds(starterIds, dayIdx);
        return {
          id: `rt-${stamp}-${dayIdx + 1}`,
          name: `${dayPrefix} — ${title.toUpperCase()}`,
          subtitle: 'Tap Edit on Plan to customize exercises & weights',
          tag: 'STRENGTH',
          accent: 'volt',
          repeatGroupId,
          scheduledWeekday: slot.weekday,
          exercises: exList,
          createdAt: nowIso,
        };
      }

      const preset =
        [...PRESET_WORKOUTS, ...OUTDOOR_OPTIONS].find(
          (p) => p.key === effectiveSlot.selection
        ) ?? PRESET_WORKOUTS[0];
      const title = effectiveSlot.customTitle.trim() || preset.dayTitle;
      const exList = buildExercisesForIds(preset.exerciseIds, dayIdx);
      const subtitleNames = preset.exerciseIds
        .slice(0, 4)
        .map((id) => exMap.get(id)?.name ?? id)
        .join(', ');

      return {
        id: `rt-${stamp}-${dayIdx + 1}`,
        name: `${dayPrefix} — ${title.toUpperCase()}`,
        subtitle: subtitleNames || preset.preview,
        tag: preset.tag,
        accent: preset.tag === 'RUN / CARDIO' ? 'crimson' : 'volt',
        repeatGroupId,
        scheduledWeekday: slot.weekday,
        exercises: exList,
        createdAt: nowIso,
      };
    };

    return activeSlots.map((slot, idx) => {
      let grpId = repeatGroupBySourceIdx.get(idx);
      if (!grpId && slot.selection.startsWith('repeat:')) {
        const srcIdx = Number(slot.selection.split(':')[1] ?? 0);
        grpId = repeatGroupBySourceIdx.get(srcIdx);
      }
      return makeRoutineForSlot(slot, idx, grpId);
    });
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
      location,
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
        {/* Safe Preview Banner when Chris tests the onboarding flow while logged in */}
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
              {step === 1 ? 'HOW MANY DAYS?' : 'PICK EACH DAY'}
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

        {/* Non-pushy guest notice (never forces login!) */}
        {(!isSignedIn || isPreviewMode) && (
          <div className="flex items-center justify-between gap-2 border-b border-white/8 bg-[#121218] px-5 py-2 text-[11px] text-[#B4B4BE]">
            <span className="inline-flex items-center gap-1.5">
              <Cloud className="w-3.5 h-3.5 text-accent shrink-0" />
              No sign-in needed — sign in anytime to save your info across devices.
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
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
          {previewDone ? (
            <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-5 text-center space-y-3">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500 text-[#09090B]">
                <Check className="w-6 h-6 stroke-[3]" />
              </div>
              <h3 className="font-display italic text-2xl font-black uppercase text-white">
                PREVIEW COMPLETE!
              </h3>
              <p className="text-xs text-[#C4C4CC] leading-relaxed">
                A new user would now land straight on the <strong className="text-white">PLAN</strong> tab with their{' '}
                <strong className="text-accent">{weeklyDays}-day plan</strong> ready to customize or start. None of your real account data was touched.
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
          ) : step === 1 ? (
            <>
              {/* Big Mobile-First Day Selector (1–7) */}
              <div className="space-y-2.5">
                <p className="text-xs font-black uppercase tracking-wider text-white">
                  1. How many days per week do you want to train?
                </p>
                <div className="grid grid-cols-7 gap-1.5">
                  {[1, 2, 3, 4, 5, 6, 7].map((n) => {
                    const active = weeklyDays === n;
                    return (
                      <button
                        key={n}
                        type="button"
                        onClick={() => handleSelectDays(n)}
                        className={`flex h-14 flex-col items-center justify-center rounded-2xl border font-display italic text-2xl font-black transition-all active:scale-95 ${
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
                <p className="text-[11px] text-[#8E8E98]">
                  You can always add, remove, or edit days later on the PLAN tab.
                </p>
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
                  placeholder="e.g. Summer Split, 4-Day Strength, Gym + Classes"
                  className="w-full rounded-2xl border border-white/15 bg-[#0B0B10] px-4 py-3 text-sm font-bold text-white placeholder:text-[#5E5E6A] focus:border-accent focus:outline-none"
                />
              </div>

              {/* Where do you mostly train? (Compact 2x2 mobile grid) */}
              <div className="space-y-2">
                <p className="text-xs font-black uppercase tracking-wider text-white">
                  3. Where do you mostly work out?
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {LOCATION_PILLS.map(({ id, label, icon: Icon }) => {
                    const active = location === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => handleSelectLocation(id)}
                        className={`flex items-center gap-2.5 rounded-2xl border px-3.5 py-3 text-left text-xs font-extrabold transition-all active:scale-95 ${
                          active
                            ? 'border-accent bg-accent/15 text-accent'
                            : 'border-white/10 bg-[#17171F] text-white/80 hover:border-white/25'
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        <span className="leading-tight">{label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          ) : (
            /* STEP 2: SIMPLE PER-DAY DROPDOWNS */
            <div className="space-y-3">
              <p className="text-xs text-[#A1A1AA] leading-relaxed">
                Pick what you do on each day below — presets, custom workouts, gym classes, or outdoor cardio. You&apos;ll fine-tune exercises &amp; weights right on the{' '}
                <strong className="text-white">PLAN</strong> tab next.
              </p>

              {Array.from({ length: weeklyDays }, (_, idx) => {
                const slot = daySlots[idx];
                const isClass = slot.selection.startsWith('class:');
                const isCustom = slot.selection === 'custom:lift';
                const summary = getSlotSummary(slot, daySlots);

                return (
                  <div
                    key={idx}
                    className="rounded-2xl border border-white/10 bg-[#15151C] p-3.5 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-display italic text-lg font-black uppercase text-accent">
                        <Dumbbell className="w-4 h-4" />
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
                        className="rounded-xl border border-white/10 bg-[#0C0C11] px-2.5 py-1.5 text-[11px] font-bold text-white/85 focus:border-accent focus:outline-none"
                      >
                        {WEEKDAY_OPTIONS.map((w) => (
                          <option key={w.value} value={w.value}>
                            {w.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Primary What-Do-You-Do Dropdown */}
                    <select
                      value={slot.selection}
                      onChange={(e) =>
                        updateSlot(idx, {
                          selection: e.target.value as DaySelectionKey,
                        })
                      }
                      aria-label={`Day ${idx + 1} workout type`}
                      className="w-full rounded-xl border border-accent/35 bg-[#0B0B10] px-3.5 py-3 text-sm font-bold text-white focus:border-accent focus:outline-none"
                    >
                      <optgroup label="Preset Workouts">
                        {PRESET_WORKOUTS.map((p) => (
                          <option key={p.key} value={p.key}>
                            {p.label}
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="Custom Workout">
                        <option value="custom:lift">
                          Custom Workout — Build my own in Plan
                        </option>
                      </optgroup>
                      <optgroup label="Gym / Group Class">
                        {GYM_CLASS_OPTIONS.map((c) => (
                          <option key={c.key} value={c.key}>
                            {c.label}
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="Outdoor / Cardio">
                        {OUTDOOR_OPTIONS.map((o) => (
                          <option key={o.key} value={o.key}>
                            {o.label}
                          </option>
                        ))}
                      </optgroup>
                      {idx > 0 && (
                        <optgroup label="Repeat an Earlier Day">
                          {Array.from({ length: idx }, (_, earlierIdx) => (
                            <option
                              key={`repeat:${earlierIdx}`}
                              value={`repeat:${earlierIdx}`}
                            >
                              Repeat Day {earlierIdx + 1} (stays synced)
                            </option>
                          ))}
                        </optgroup>
                      )}
                    </select>

                    {/* Optional quick duration pills for Gym Classes */}
                    {isClass && (
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#8E8E98]">
                          Class Length
                        </span>
                        <div className="inline-flex gap-1">
                          {[30, 45, 60].map((mins) => (
                            <button
                              key={mins}
                              type="button"
                              onClick={() => updateSlot(idx, { classMinutes: mins })}
                              className={`rounded-lg px-2.5 py-1 text-[11px] font-black transition ${
                                slot.classMinutes === mins
                                  ? 'bg-accent text-accent-ink'
                                  : 'border border-white/10 bg-[#0B0B10] text-white/75'
                              }`}
                            >
                              {mins}m
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Optional quick custom label if Custom Workout chosen */}
                    {isCustom && (
                      <input
                        type="text"
                        maxLength={32}
                        value={slot.customTitle}
                        onChange={(e) => updateSlot(idx, { customTitle: e.target.value })}
                        placeholder="Optional day name (e.g. Chest & Arms, Glutes)"
                        className="w-full rounded-xl border border-white/10 bg-[#0B0B10] px-3 py-2 text-xs font-bold text-white placeholder:text-[#5E5E6A] focus:border-accent focus:outline-none"
                      />
                    )}

                    <p className="text-[11px] text-[#8E8E98] leading-snug">
                      {summary}
                    </p>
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
                Next: Pick Each Day
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
