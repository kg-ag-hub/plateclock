import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Building2,
  Calculator,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Dices,
  Dumbbell,
  Flame,
  Footprints,
  GripVertical,
  Home,
  Mail,
  Palette,
  Repeat,
  RotateCcw,
  Sparkles,
  Timer,
  Trees,
  User,
  Warehouse,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { MUSCLE_SECTIONS } from '../data/catalog';
import {
  getGroupClassById,
  GROUP_CLASS_CATALOG,
  GROUP_CLASS_CATEGORIES,
} from '../data/groupClasses';
import { calcBodyweightPortion, calcEffectiveWeight } from '../lib/bodyweight';
import { ACCENT_THEMES, type AccentThemeId } from '../lib/theme';
import type {
  ExerciseDef,
  GenderOption,
  MuscleGroup,
  RoutineTag,
  WeightUnit,
  WorkoutLocation,
  WorkoutRoutine,
} from '../types';
import { ExerciseStickFigure } from './ExerciseStickFigure';

const WIZARD_DRAFT_KEY = 'plateclock_wizard_draft_v3';

interface SetupWizardModalProps {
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
  onPreviewAccent: (accent: AccentThemeId) => void;
  onChangeUnit: (unit: WeightUnit) => void;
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

interface DayDraft {
  name: string;
  mode: 'lift' | 'run' | 'class' | 'repeat';
  repeatOfIndex?: number; // 0-based index of an earlier day
  exerciseIds: string[];
  classTypeId?: string;
  classDurationMinutes?: number;
}

interface ExerciseBaselineOverride {
  sets: number;
  weight: number;
  reps: number;
  restSeconds: number;
  bwPercent?: number;
}

interface WizardDraftSnapshot {
  step: 1 | 2 | 3 | 4 | 5;
  planName?: string;
  email?: string;
  displayName: string;
  userId: string;
  userIdTouched: boolean;
  location: WorkoutLocation;
  weeklyDays: number;
  bodyWeight: number;
  heightFeet?: number;
  heightInches?: number;
  heightCm?: number;
  gender?: GenderOption;
  accentTheme: AccentThemeId;
  dayPool: DayDraft[]; // always 7 slots so shrinking/growing days NEVER erases edits
  exerciseOverrides?: Record<string, ExerciseBaselineOverride>;
  dayExerciseOverrides?: Record<number, Record<string, ExerciseBaselineOverride>>;
  detachedRepeatDays?: number[];
  activeDayIdx: number;
  step5DayIdx?: number;
  showProAll: boolean;
}

const DAY_PRESETS: Array<{
  label: string;
  desc: string;
  nameSuffix: string;
  mode: 'lift' | 'run';
  exerciseIds: string[];
}> = [
  {
    label: 'Push Day',
    desc: 'Chest & Triceps + Shoulders',
    nameSuffix: 'PUSH DAY',
    mode: 'lift',
    exerciseIds: ['bench-press', 'incline-db-press', 'overhead-press', 'skull-crushers'],
  },
  {
    label: 'Pull Day',
    desc: 'Back + Biceps & Forearms',
    nameSuffix: 'PULL DAY',
    mode: 'lift',
    exerciseIds: ['deadlift', 'pull-ups', 'bicep-curl', 'forearm-curl'],
  },
  {
    label: 'Leg Day',
    desc: 'Squats + Lunges + Toe Lifts + Core',
    nameSuffix: 'LEG DAY',
    mode: 'lift',
    exerciseIds: ['back-squat', 'walking-lunges', 'calf-raise', 'sit-ups'],
  },
  {
    label: 'Upper Body',
    desc: 'Bench + Pull-Ups + Press + Curls',
    nameSuffix: 'UPPER BODY',
    mode: 'lift',
    exerciseIds: ['bench-press', 'pull-ups', 'overhead-press', 'bicep-curl', 'forearm-curl'],
  },
  {
    label: 'Full Body',
    desc: 'Balanced head-to-toe',
    nameSuffix: 'FULL BODY',
    mode: 'lift',
    exerciseIds: ['back-squat', 'bench-press', 'pull-ups', 'push-press', 'sit-ups'],
  },
  {
    label: 'Cardio + Core',
    desc: 'Run / Walk / Stairs + Abs',
    nameSuffix: 'RUN DAY',
    mode: 'run',
    exerciseIds: ['outdoor-run', 'sit-ups'],
  },
];

const LOCATION_OPTIONS: Array<{
  id: WorkoutLocation;
  title: string;
  subtitle: string;
  icon: typeof Warehouse;
}> = [
  {
    id: 'gym',
    title: 'COMMERCIAL GYM',
    subtitle: 'Full gym with machines, cables, barbells & dumbbells',
    icon: Building2,
  },
  {
    id: 'garage',
    title: 'HOME / GARAGE GYM',
    subtitle: 'Barbell, bench, rack, dumbbells & pull-up bar at home',
    icon: Warehouse,
  },
  {
    id: 'home',
    title: 'NO / LIMITED WEIGHTS',
    subtitle: 'Bodyweight, light dumbbells, bands & floor mat',
    icon: Home,
  },
  {
    id: 'outdoor',
    title: 'OUTDOOR & RUN',
    subtitle: 'Running, sprints, stairs, pull-up bars & outdoor conditioning',
    icon: Trees,
  },
];

interface SchedulePattern {
  id: string;
  label: string;
  sublabel: string;
  apply: (pool: DayDraft[]) => DayDraft[];
}

function getSmartPatternsForCount(count: number): SchedulePattern[] {
  if (count === 5) {
    return [
      {
        id: 'ab-ab-run',
        label: '2 Workouts Repeated + Run',
        sublabel: 'Day 1, Day 2, Repeat 1, Repeat 2, Run Day (only 3 to build!)',
        apply: (pool) =>
          pool.map((d, i) => {
            if (i === 0) return { ...d, mode: 'lift', repeatOfIndex: undefined, name: d.name || 'DAY 1 // WORKOUT A' };
            if (i === 1) return { ...d, mode: 'lift', repeatOfIndex: undefined, name: d.name || 'DAY 2 // WORKOUT B' };
            if (i === 2) return { ...d, mode: 'repeat', repeatOfIndex: 0 };
            if (i === 3) return { ...d, mode: 'repeat', repeatOfIndex: 1 };
            if (i === 4)
              return {
                ...d,
                mode: 'run',
                repeatOfIndex: undefined,
                name: 'DAY 5 // RUN DAY',
                exerciseIds: d.mode === 'run' && d.exerciseIds.length > 0 ? d.exerciseIds : ['outdoor-run', 'sit-ups'],
              };
            return d;
          }),
      },
      {
        id: 'ppl-2run',
        label: '3 Lifts + 2 Cardio Days',
        sublabel: 'Push, Pull, Legs + 2 Run / Walk days',
        apply: (pool) =>
          pool.map((d, i) => {
            if (i < 3) return { ...d, mode: 'lift', repeatOfIndex: undefined };
            if (i === 3)
              return {
                ...d,
                mode: 'run',
                repeatOfIndex: undefined,
                name: 'DAY 4 // RUN DAY',
                exerciseIds: ['outdoor-run', 'crunches'],
              };
            if (i === 4) return { ...d, mode: 'repeat', repeatOfIndex: 3 };
            return d;
          }),
      },
      {
        id: 'all-custom',
        label: '5 Separate Workouts',
        sublabel: 'Customize every single day independently',
        apply: (pool) =>
          pool.map((d, i) => (i < 5 ? { ...d, mode: d.mode === 'repeat' ? 'lift' : d.mode, repeatOfIndex: undefined } : d)),
      },
    ];
  }

  if (count === 4) {
    return [
      {
        id: 'ab-ab',
        label: '2 Workouts Repeated (A / B / A / B)',
        sublabel: 'Build Day 1 & Day 2 — repeated on Day 3 & Day 4',
        apply: (pool) =>
          pool.map((d, i) => {
            if (i === 0 || i === 1) return { ...d, mode: 'lift', repeatOfIndex: undefined };
            if (i === 2) return { ...d, mode: 'repeat', repeatOfIndex: 0 };
            if (i === 3) return { ...d, mode: 'repeat', repeatOfIndex: 1 };
            return d;
          }),
      },
      {
        id: '3lift-1run',
        label: '3 Lifts + 1 Run Day',
        sublabel: 'Push, Pull, Legs + Run Day',
        apply: (pool) =>
          pool.map((d, i) => {
            if (i < 3) return { ...d, mode: 'lift', repeatOfIndex: undefined };
            if (i === 3)
              return {
                ...d,
                mode: 'run',
                repeatOfIndex: undefined,
                name: 'DAY 4 // RUN DAY',
                exerciseIds: ['outdoor-run', 'sit-ups'],
              };
            return d;
          }),
      },
      {
        id: '4-custom',
        label: '4 Separate Workouts',
        sublabel: 'Pick exercises for each day individually',
        apply: (pool) =>
          pool.map((d, i) => (i < 4 ? { ...d, mode: d.mode === 'repeat' ? 'lift' : d.mode, repeatOfIndex: undefined } : d)),
      },
    ];
  }

  if (count === 6) {
    return [
      {
        id: 'ppl-x2',
        label: '3 Workouts Repeated Twice',
        sublabel: 'Build Days 1–3, auto-repeat on Days 4–6',
        apply: (pool) =>
          pool.map((d, i) => {
            if (i < 3) return { ...d, mode: 'lift', repeatOfIndex: undefined };
            if (i < 6) return { ...d, mode: 'repeat', repeatOfIndex: i - 3 };
            return d;
          }),
      },
      {
        id: 'ab-ab-2run',
        label: '2 Lifts Repeated + 2 Runs',
        sublabel: 'A, B, Repeat A, Repeat B, Run, Repeat Run',
        apply: (pool) =>
          pool.map((d, i) => {
            if (i === 0 || i === 1) return { ...d, mode: 'lift', repeatOfIndex: undefined };
            if (i === 2) return { ...d, mode: 'repeat', repeatOfIndex: 0 };
            if (i === 3) return { ...d, mode: 'repeat', repeatOfIndex: 1 };
            if (i === 4)
              return {
                ...d,
                mode: 'run',
                repeatOfIndex: undefined,
                name: 'DAY 5 // RUN DAY',
                exerciseIds: ['outdoor-run', 'sit-ups'],
              };
            if (i === 5) return { ...d, mode: 'repeat', repeatOfIndex: 4 };
            return d;
          }),
      },
      {
        id: '6-custom',
        label: '6 Separate Workouts',
        sublabel: 'Customize all 6 days individually',
        apply: (pool) =>
          pool.map((d, i) => (i < 6 ? { ...d, mode: d.mode === 'repeat' ? 'lift' : d.mode, repeatOfIndex: undefined } : d)),
      },
    ];
  }

  return [
    {
      id: 'lift-plus-run',
      label: `${Math.max(1, count - 1)} Lifts + 1 Run Day`,
      sublabel: 'Strength splits plus a dedicated cardio day',
      apply: (pool) =>
        pool.map((d, i) => {
          if (i < count - 1) return { ...d, mode: 'lift', repeatOfIndex: undefined };
          if (i === count - 1)
            return {
              ...d,
              mode: 'run',
              repeatOfIndex: undefined,
              name: `DAY ${count} // RUN DAY`,
              exerciseIds: ['outdoor-run', 'sit-ups'],
            };
          return d;
        }),
    },
    {
      id: 'repeat-day1',
      label: 'Repeat Day 1 + Variety',
      sublabel: 'Link Day 2/3 back to Day 1 cleanly',
      apply: (pool) =>
        pool.map((d, i) => {
          if (i === 0) return { ...d, mode: 'lift', repeatOfIndex: undefined };
          if (i === 1 && count >= 3) return { ...d, mode: 'lift', repeatOfIndex: undefined };
          if (i === 2) return { ...d, mode: 'repeat', repeatOfIndex: 0 };
          return d;
        }),
    },
  ];
}

function stripDayPrefix(raw: string): string {
  return raw.replace(/^DAY\s+\d+\s*(?:\/\/|—|-|:)\s*/i, '').trim();
}

function buildDefaultDayPool(location: WorkoutLocation): DayDraft[] {
  if (location === 'outdoor') {
    return [
      { name: 'RUN DAY', mode: 'run', exerciseIds: ['outdoor-run', 'sit-ups'] },
      { name: 'STRENGTH', mode: 'lift', exerciseIds: ['pull-ups', 'push-ups', 'back-squat', 'calf-raise'] },
      { name: 'REPEAT DAY 1', mode: 'repeat', repeatOfIndex: 0, exerciseIds: ['outdoor-run', 'sit-ups'] },
      { name: 'REPEAT DAY 2', mode: 'repeat', repeatOfIndex: 1, exerciseIds: ['pull-ups', 'push-ups', 'back-squat', 'calf-raise'] },
      { name: 'STAIRS & CORE', mode: 'run', exerciseIds: ['stairs', 'plank-hold'] },
      { name: 'LEGS & CORE', mode: 'lift', exerciseIds: ['back-squat', 'walking-lunges', 'calf-raise', 'crunches'] },
      { name: 'EASY WALK', mode: 'run', exerciseIds: ['power-walk'] },
    ];
  }

  return [
    { name: 'BENCH & ARMS', mode: 'lift', exerciseIds: ['bench-press', 'overhead-press', 'bicep-curl', 'forearm-curl'] },
    { name: 'PULL, LEGS & CORE', mode: 'lift', exerciseIds: ['deadlift', 'pull-ups', 'back-squat', 'sit-ups'] },
    { name: 'LEG DAY', mode: 'lift', exerciseIds: ['back-squat', 'walking-lunges', 'calf-raise', 'crunches'] },
    { name: 'RUN DAY', mode: 'run', exerciseIds: ['outdoor-run', 'sit-ups'] },
    { name: 'UPPER PRESS', mode: 'lift', exerciseIds: ['bench-press', 'pull-ups', 'push-press', 'bicep-curl'] },
    { name: 'CARDIO & CORE', mode: 'run', exerciseIds: ['stairs', 'sit-ups', 'plank-hold'] },
    { name: 'LIGHT WALK', mode: 'run', exerciseIds: ['power-walk'] },
  ];
}

function routinesToDayPool(routines: WorkoutRoutine[], fallbackLocation: WorkoutLocation): DayDraft[] {
  const base = buildDefaultDayPool(fallbackLocation);
  if (!routines || routines.length === 0) return base;

  const firstIndexByGroup = new Map<string, number>();

  return base.map((def, idx) => {
    const existing = routines[idx];
    if (!existing) return def;

    if (existing.repeatGroupId) {
      const earlierIdx = firstIndexByGroup.get(existing.repeatGroupId);
      if (earlierIdx !== undefined) {
        return {
          name: stripDayPrefix(existing.name),
          mode: 'repeat',
          repeatOfIndex: earlierIdx,
          exerciseIds: existing.exercises.map((e) => e.exerciseId),
        };
      }
      firstIndexByGroup.set(existing.repeatGroupId, idx);
    }

    if (existing.tag === 'GROUP CLASS' && existing.classMeta) {
      return {
        name: stripDayPrefix(existing.name),
        mode: 'class',
        exerciseIds: [],
        classTypeId: existing.classMeta.classTypeId,
        classDurationMinutes: existing.classMeta.durationMinutes,
      };
    }

    const isRun = existing.tag === 'RUN / CARDIO';
    return {
      name: stripDayPrefix(existing.name),
      mode: isRun ? 'run' : 'lift',
      exerciseIds: existing.exercises.map((e) => e.exerciseId),
    };
  });
}

function sanitizeUserId(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/^@+/, '')
    .replace(/[^a-z0-9_-]/g, '')
    .slice(0, 24);
}

const ADJECTIVES = ['iron', 'gold', 'heavy', 'plate', 'forge', 'tempo', 'power', 'steel'];
const NOUNS = ['lifter', 'clock', 'bar', 'rep', 'engine', 'rack', 'titan', 'grinder'];

function generateUsername(emailSeed?: string): string {
  const num = Math.floor(100 + Math.random() * 900);
  if (emailSeed && emailSeed.includes('@')) {
    const prefix = sanitizeUserId(emailSeed.split('@')[0]).slice(0, 14);
    if (prefix.length >= 2) return `${prefix}_${num}`;
  }
  const adj = ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)];
  const noun = NOUNS[Math.floor(Math.random() * NOUNS.length)];
  return `${adj}${noun}_${num}`;
}

function isValidEmail(val: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val.trim());
}

function loadSavedDraft(): WizardDraftSnapshot | null {
  try {
    const raw = localStorage.getItem(WIZARD_DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<WizardDraftSnapshot>;
    if (!Array.isArray(parsed.dayPool) || parsed.dayPool.length < 7) return null;
    return parsed as WizardDraftSnapshot;
  } catch {
    return null;
  }
}

interface SectionCarouselRowProps {
  items: ExerciseDef[];
  pickedIds: string[];
  showAllGrid: boolean;
  onToggle: (exerciseId: string) => void;
}

function SectionCarouselRow({
  items,
  pickedIds,
  showAllGrid,
  onToggle,
}: SectionCarouselRowProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [canLeft, setCanLeft] = useState(false);
  const [canRight, setCanRight] = useState(items.length > 4);

  const syncEdges = () => {
    const el = scrollerRef.current;
    if (!el) return;
    setCanLeft(el.scrollLeft > 4);
    setCanRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  };

  useEffect(() => {
    syncEdges();
    window.addEventListener('resize', syncEdges);
    return () => window.removeEventListener('resize', syncEdges);
  }, [items.length, showAllGrid]);

  const stepByOneTile = (dir: -1 | 1) => {
    const el = scrollerRef.current;
    if (!el) return;
    const firstCard = el.querySelector<HTMLElement>('[data-exercise-tile]');
    const gap = 10; // gap-2.5 = 10px
    const step = (firstCard?.offsetWidth ?? 200) + gap;
    el.scrollBy({ left: dir * step, behavior: 'smooth' });
  };

  if (showAllGrid) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
        {items.map((ex) => {
          const picked = pickedIds.includes(ex.id);
          return (
            <button
              key={ex.id}
              type="button"
              onClick={() => onToggle(ex.id)}
              className={`relative flex flex-col items-center justify-between rounded-2xl border p-3.5 text-center transition-all active:scale-95 ${
                picked
                  ? 'border-accent bg-accent text-accent-ink shadow-accent-soft'
                  : 'border-white/10 bg-[#131318] text-white hover:border-accent/50'
              }`}
            >
              <span
                className={`absolute right-2.5 top-2.5 flex h-5 w-5 items-center justify-center rounded-full ${
                  picked
                    ? 'bg-[#09090B] text-accent'
                    : 'border border-white/20 bg-white/5 text-transparent'
                }`}
              >
                <Check className="w-3 h-3 stroke-[3.2]" />
              </span>

              <ExerciseStickFigure
                kind={ex.figure}
                active={picked}
                className="w-14 h-14 my-1"
              />

              <div className="mt-1">
                <p
                  className={`font-display text-lg font-black uppercase leading-tight ${
                    picked ? 'text-accent-ink' : 'text-white'
                  }`}
                >
                  {ex.name}
                </p>
                <p
                  className={`mt-0.5 text-[10px] font-semibold leading-tight ${
                    picked ? 'text-accent-ink/75' : 'text-[#8E8E98]'
                  }`}
                >
                  {ex.shortHint ?? ex.muscle}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div className="relative group/row">
      {/* Left Arrow Button */}
      {canLeft && (
        <button
          type="button"
          onClick={() => stepByOneTile(-1)}
          aria-label="Show previous exercise"
          className="absolute left-1 top-1/2 z-20 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-[#09090B]/92 text-white shadow-xl backdrop-blur-sm hover:border-accent hover:text-accent active:scale-90 transition-all"
        >
          <ChevronLeft className="w-5 h-5 stroke-[2.8]" />
        </button>
      )}

      {/* Horizontal 4-Across (2-Across Mobile) Sliding Track */}
      <div
        ref={scrollerRef}
        onScroll={syncEdges}
        className="flex gap-2.5 overflow-x-auto snap-x snap-mandatory scroll-smooth no-scrollbar py-0.5"
      >
        {items.map((ex) => {
          const picked = pickedIds.includes(ex.id);
          return (
            <button
              key={ex.id}
              data-exercise-tile="true"
              type="button"
              onClick={() => onToggle(ex.id)}
              className={`relative flex shrink-0 snap-start flex-col items-center justify-between rounded-2xl border p-3.5 text-center transition-all active:scale-95 w-[calc((100%-10px)/2)] md:w-[calc((100%-30px)/4)] ${
                picked
                  ? 'border-accent bg-accent text-accent-ink shadow-accent-soft'
                  : 'border-white/10 bg-[#131318] text-white hover:border-accent/50'
              }`}
            >
              <span
                className={`absolute right-2.5 top-2.5 flex h-5 w-5 items-center justify-center rounded-full ${
                  picked
                    ? 'bg-[#09090B] text-accent'
                    : 'border border-white/20 bg-white/5 text-transparent'
                }`}
              >
                <Check className="w-3 h-3 stroke-[3.2]" />
              </span>

              <ExerciseStickFigure
                kind={ex.figure}
                active={picked}
                className="w-14 h-14 my-1"
              />

              <div className="mt-1">
                <p
                  className={`font-display text-lg font-black uppercase leading-tight ${
                    picked ? 'text-accent-ink' : 'text-white'
                  }`}
                >
                  {ex.name}
                </p>
                <p
                  className={`mt-0.5 text-[10px] font-semibold leading-tight ${
                    picked ? 'text-accent-ink/75' : 'text-[#8E8E98]'
                  }`}
                >
                  {ex.shortHint ?? ex.muscle}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Right Arrow Button — slides 1 tile at a time (reveals 5th, 6th, 7th, 8th...) */}
      {canRight && (
        <button
          type="button"
          onClick={() => stepByOneTile(1)}
          aria-label="Show next exercise"
          title="Slide for more exercises"
          className="absolute right-1 top-1/2 z-20 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full border border-accent/60 bg-[#09090B]/92 text-accent shadow-accent-glow backdrop-blur-sm hover:bg-accent hover:text-accent-ink active:scale-90 transition-all"
        >
          <ChevronRight className="w-5 h-5 stroke-[2.8]" />
        </button>
      )}
    </div>
  );
}

export function SetupWizardModal({
  exercises,
  existingRoutines,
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
  onPreviewAccent,
  onChangeUnit,
  onOpenPlateCalc,
  onOpenCloudSignIn,
  onComplete,
  onClose,
}: SetupWizardModalProps) {
  const saved = useMemo(() => (isNewPlanMode ? null : loadSavedDraft()), [isNewPlanMode]);

  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(
    isNewPlanMode ? 2 : saved?.step ?? 1
  );
  const [planName, setPlanName] = useState(
    saved?.planName ?? (initialPlanName || 'MY WORKOUT PLAN')
  );
  const [email, setEmail] = useState(saved?.email ?? initialEmail);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState(saved?.displayName ?? initialDisplayName);
  const [userId, setUserId] = useState(
    () => saved?.userId || initialUserId || generateUsername(saved?.email ?? initialEmail)
  );
  const [userIdTouched, setUserIdTouched] = useState(
    saved?.userIdTouched ?? Boolean(initialUserId)
  );
  const [location, setLocation] = useState<WorkoutLocation>(saved?.location ?? initialLocation);
  const [weeklyDays, setWeeklyDays] = useState<number>(
    Math.max(2, Math.min(7, saved?.weeklyDays ?? initialWeeklyDays))
  );
  const [bodyWeight, setBodyWeight] = useState<number>(
    saved?.bodyWeight ?? (initialBodyWeight || 185)
  );
  const [heightFeet, setHeightFeet] = useState<number>(saved?.heightFeet ?? initialHeightFeet);
  const [heightInches, setHeightInches] = useState<number>(saved?.heightInches ?? initialHeightInches);
  const [heightCm, setHeightCm] = useState<number>(saved?.heightCm ?? initialHeightCm);
  const [gender, setGender] = useState<GenderOption>(saved?.gender ?? initialGender);
  const [accentTheme, setAccentTheme] = useState<AccentThemeId>(
    saved?.accentTheme ?? initialAccentTheme
  );
  const [dayPool, setDayPool] = useState<DayDraft[]>(() =>
    saved?.dayPool ??
    (isNewPlanMode
      ? buildDefaultDayPool(initialLocation)
      : routinesToDayPool(existingRoutines, initialLocation))
  );
  const [exerciseOverrides, setExerciseOverrides] = useState<
    Record<string, ExerciseBaselineOverride>
  >(() => {
    if (saved?.exerciseOverrides) return saved.exerciseOverrides;
    if (isNewPlanMode) return {};
    const seeded: Record<string, ExerciseBaselineOverride> = {};
    for (const r of existingRoutines) {
      for (const re of r.exercises) {
        if (!seeded[re.exerciseId]) {
          seeded[re.exerciseId] = {
            sets: re.sets.length,
            weight: re.sets[0]?.weight ?? 0,
            reps: re.sets[0]?.reps ?? 10,
            restSeconds: re.restSeconds,
            bwPercent: re.bwPercent,
          };
        }
      }
    }
    return seeded;
  });
  const [dayExerciseOverrides, setDayExerciseOverrides] = useState<
    Record<number, Record<string, ExerciseBaselineOverride>>
  >(() => saved?.dayExerciseOverrides ?? {});
  const [detachedRepeatDays, setDetachedRepeatDays] = useState<number[]>(
    () => saved?.detachedRepeatDays ?? []
  );
  const [activeDayIdx, setActiveDayIdx] = useState<number>(saved?.activeDayIdx ?? 0);
  const [step5DayIdx, setStep5DayIdx] = useState<number>(saved?.step5DayIdx ?? 0);
  const [showProAll, setShowProAll] = useState<boolean>(saved?.showProAll ?? false);
  const [sectionFilter, setSectionFilter] = useState<MuscleGroup | 'ALL'>('ALL');
  const [patternFeedback, setPatternFeedback] = useState<string | null>(null);
  const [draggingIdx, setDraggingIdx] = useState<number | null>(null);
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null);
  const pointerDragIdxRef = useRef<number | null>(null);
  const [pendingRepeatDisconnect, setPendingRepeatDisconnect] = useState<{
    dayIdx: number;
    sourceDayNum: number;
    actionLabel: string;
    apply: () => void;
  } | null>(null);

  const exMap = useMemo(() => new Map(exercises.map((e) => [e.id, e])), [exercises]);

  // Reorder days cleanly while remapping all REPEAT links & "DAY N //" prefixes
  const reorderDay = (fromIdx: number, toIdx: number) => {
    if (
      fromIdx === toIdx ||
      fromIdx < 0 ||
      toIdx < 0 ||
      fromIdx >= weeklyDays ||
      toIdx >= weeklyDays
    ) {
      return;
    }

    setDayPool((prev) => {
      const active = prev.slice(0, weeklyDays).map((d, oldIdx) => ({ d, oldIdx }));
      const rest = prev.slice(weeklyDays);

      const [moved] = active.splice(fromIdx, 1);
      active.splice(toIdx, 0, moved);

      const oldToNew = new Map<number, number>();
      active.forEach((item, newIdx) => oldToNew.set(item.oldIdx, newIdx));

      const remappedActive: DayDraft[] = active.map(({ d }, newIdx) => {
        const updatedName = d.name.replace(/^DAY\s+\d+\s*\/\//i, `DAY ${newIdx + 1} //`);

        if (d.mode === 'repeat' && d.repeatOfIndex !== undefined) {
          const mappedSource = oldToNew.get(d.repeatOfIndex);
          // Valid repeat only if source still sits earlier in the week
          if (mappedSource !== undefined && mappedSource < newIdx) {
            return {
              ...d,
              name: updatedName,
              repeatOfIndex: mappedSource,
            };
          }
          // If dragged above its source (or into Day 1), smoothly materialize its exercises!
          const sourceSnapshot = prev[d.repeatOfIndex];
          const focus = sourceSnapshot?.name.includes('//')
            ? sourceSnapshot.name.split('//').slice(1).join('//').trim()
            : sourceSnapshot?.name;
          return {
            name: focus ? `DAY ${newIdx + 1} // ${focus}` : `DAY ${newIdx + 1}`,
            mode: sourceSnapshot?.mode === 'run' ? 'run' : 'lift',
            repeatOfIndex: undefined,
            exerciseIds: [...(sourceSnapshot?.exerciseIds ?? d.exerciseIds)],
          };
        }

        return { ...d, name: updatedName };
      });

      return [...remappedActive, ...rest];
    });
  };

  // Unified mouse + Android touch pointer drag on the GripVertical handle
  const handleGripPointerDown = (idx: number, e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    pointerDragIdxRef.current = idx;
    setDraggingIdx(idx);
    setDragOverIdx(idx);
  };

  const handleGripPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const currentFrom = pointerDragIdxRef.current;
    if (currentFrom === null) return;
    const el = document.elementFromPoint(e.clientX, e.clientY);
    const row = el?.closest('[data-day-row-idx]') as HTMLElement | null;
    if (!row) return;
    const targetIdx = parseInt(row.dataset.dayRowIdx ?? '-1', 10);
    if (targetIdx >= 0 && targetIdx < weeklyDays && targetIdx !== currentFrom) {
      reorderDay(currentFrom, targetIdx);
      pointerDragIdxRef.current = targetIdx;
      setDraggingIdx(targetIdx);
      setDragOverIdx(targetIdx);
    }
  };

  const handleGripPointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (pointerDragIdxRef.current !== null) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }
    pointerDragIdxRef.current = null;
    setDraggingIdx(null);
    setDragOverIdx(null);
  };

  // Active days slice (length === weeklyDays)
  const days = useMemo(() => dayPool.slice(0, weeklyDays), [dayPool, weeklyDays]);

  // Unique (non-repeated) day indices that actually need exercises picked in Step 4!
  const editableDayIndices = useMemo(() => {
    const idxs: number[] = [];
    for (let i = 0; i < weeklyDays; i++) {
      const d = dayPool[i];
      if (!d || d.mode !== 'repeat' || d.repeatOfIndex === undefined || d.repeatOfIndex >= i) {
        idxs.push(i);
      }
    }
    return idxs.length > 0 ? idxs : [0];
  }, [dayPool, weeklyDays]);

  // Ensure activeDayIdx always points to an editable day when on Step 4
  const safeActiveDayIdx = editableDayIndices.includes(activeDayIdx)
    ? activeDayIdx
    : editableDayIndices[0];
  const safeStep5DayIdx = Math.max(0, Math.min(weeklyDays - 1, step5DayIdx));

  // Auto-save EVERY edit to localStorage so going Back or closing NEVER wipes work!
  useEffect(() => {
    try {
      const snapshot: WizardDraftSnapshot = {
        step,
        planName,
        email,
        displayName,
        userId,
        userIdTouched,
        location,
        weeklyDays,
        bodyWeight,
        heightFeet,
        heightInches,
        heightCm,
        gender,
        accentTheme,
        dayPool,
        exerciseOverrides,
        dayExerciseOverrides,
        detachedRepeatDays,
        activeDayIdx: safeActiveDayIdx,
        step5DayIdx: safeStep5DayIdx,
        showProAll,
      };
      localStorage.setItem(WIZARD_DRAFT_KEY, JSON.stringify(snapshot));
    } catch {
      // ignore storage errors
    }
  }, [
    step,
    planName,
    email,
    displayName,
    userId,
    userIdTouched,
    location,
    weeklyDays,
    bodyWeight,
    heightFeet,
    heightInches,
    heightCm,
    gender,
    accentTheme,
    dayPool,
    exerciseOverrides,
    dayExerciseOverrides,
    detachedRepeatDays,
    safeActiveDayIdx,
    safeStep5DayIdx,
    showProAll,
  ]);

  const handleSelectLocation = (loc: WorkoutLocation) => {
    // NEVER wipe the user's days when changing location!
    setLocation(loc);
  };

  const handleSelectDaysCount = (count: number) => {
    setWeeklyDays(count);
    // Clean up any repeat links pointing out-of-range
    setDayPool((prev) =>
      prev.map((d, i) => {
        if (d.mode === 'repeat' && (d.repeatOfIndex === undefined || d.repeatOfIndex >= i || d.repeatOfIndex >= count)) {
          return { ...d, mode: 'lift', repeatOfIndex: undefined };
        }
        return d;
      })
    );
    setDetachedRepeatDays((prev) => prev.filter((idx) => idx < count));
  };

  const updateDay = (idx: number, patch: Partial<DayDraft>) => {
    setDayPool((prev) => prev.map((d, i) => (i === idx ? { ...d, ...patch } : d)));
    if (patch.repeatOfIndex !== undefined) {
      setDetachedRepeatDays((prev) => prev.filter((i) => i !== idx));
    }
  };

  const setDayMode = (idx: number, mode: 'lift' | 'run' | 'class' | 'repeat') => {
    setDetachedRepeatDays((prev) => prev.filter((i) => i !== idx));
    setDayPool((prev) =>
      prev.map((d, i) => {
        if (i !== idx) return d;
        if (mode === 'repeat') {
          const defaultSource =
            d.repeatOfIndex !== undefined && d.repeatOfIndex < idx
              ? d.repeatOfIndex
              : Math.max(0, idx - 2);
          return { ...d, mode: 'repeat', repeatOfIndex: defaultSource };
        }
        if (mode === 'class') {
          const cls = getGroupClassById(d.classTypeId ?? GROUP_CLASS_CATALOG[0].id);
          return {
            ...d,
            mode: 'class',
            repeatOfIndex: undefined,
            classTypeId: cls.id,
            classDurationMinutes: d.classDurationMinutes ?? cls.defaultMinutes,
            name: cls.name.toUpperCase(),
          };
        }
        if (mode === 'run') {
          const hasCardio = d.exerciseIds.some(
            (id) => exMap.get(id)?.trackingMode === 'distance_time'
          );
          return {
            ...d,
            mode: 'run',
            repeatOfIndex: undefined,
            name: d.name.toLowerCase().includes('run') || d.name.toLowerCase().includes('cardio')
              ? stripDayPrefix(d.name)
              : 'RUN DAY',
            exerciseIds: hasCardio ? d.exerciseIds : ['outdoor-run', 'sit-ups'],
          };
        }
        return { ...d, mode: 'lift', repeatOfIndex: undefined };
      })
    );
  };

  const applySmartPattern = (pattern: SchedulePattern) => {
    setDayPool((prev) => pattern.apply(prev));
    setDetachedRepeatDays([]);
    setDayExerciseOverrides({});
    setPatternFeedback(`Applied: ${pattern.label}`);
    window.setTimeout(() => setPatternFeedback(null), 2400);
  };

  const toggleExerciseOnDay = (dayIdx: number, exId: string) => {
    setDayPool((prev) =>
      prev.map((d, i) => {
        if (i !== dayIdx) return d;
        const exists = d.exerciseIds.includes(exId);
        return {
          ...d,
          exerciseIds: exists
            ? d.exerciseIds.filter((id) => id !== exId)
            : [...d.exerciseIds, exId],
        };
      })
    );
  };

  const applyPresetToActiveDay = (preset: (typeof DAY_PRESETS)[number]) => {
    const validIds = preset.exerciseIds.filter((id) => exMap.has(id));
    updateDay(safeActiveDayIdx, {
      name: `DAY ${safeActiveDayIdx + 1} // ${preset.nameSuffix}`,
      mode: preset.mode,
      repeatOfIndex: undefined,
      exerciseIds: validIds,
    });
  };

  const handleResetDraft = () => {
    const fresh = buildDefaultDayPool(location);
    setDayPool(fresh);
    setDetachedRepeatDays([]);
    setDayExerciseOverrides({});
    setActiveDayIdx(0);
    setStep5DayIdx(0);
    setPatternFeedback('Reset day templates');
    window.setTimeout(() => setPatternFeedback(null), 2000);
  };

  const visibleExercises = useMemo(() => {
    // Always order Essentials (first 4 per section) ahead of Pro extras (5th..8th)
    // so Basic sliding rows start with your 4 Essentials and the right arrow reveals 5th..8th!
    return [...exercises].sort((a, b) => {
      if (a.tier === b.tier) return 0;
      return a.tier === 'essentials' ? -1 : 1;
    });
  }, [exercises]);

  const currentDay = dayPool[safeActiveDayIdx] ?? dayPool[0];

  const groupedSections = useMemo(() => {
    const isCardio = currentDay?.mode === 'run';
    const ordered = isCardio
      ? [
          ...MUSCLE_SECTIONS.filter((s) => s.id === 'CARDIO' || s.id === 'CORE'),
          ...MUSCLE_SECTIONS.filter((s) => s.id !== 'CARDIO' && s.id !== 'CORE'),
        ]
      : MUSCLE_SECTIONS;

    return ordered
      .filter((sec) => sectionFilter === 'ALL' || sec.id === sectionFilter)
      .map((sec) => ({
        ...sec,
        items: visibleExercises.filter((ex) => ex.muscle === sec.id),
      }))
      .filter((sec) => sec.items.length > 0);
  }, [visibleExercises, sectionFilter, currentDay]);

  // Helper: which later days repeat a given editable day?
  const getRepeatedOnDays = (sourceIdx: number): number[] => {
    const list: number[] = [];
    for (let i = 0; i < weeklyDays; i++) {
      if (dayPool[i]?.mode === 'repeat' && dayPool[i]?.repeatOfIndex === sourceIdx) {
        list.push(i + 1);
      }
    }
    return list;
  };

  const isSyncedRepeatDay = (dayIdx: number): boolean => {
    const d = dayPool[dayIdx];
    return Boolean(
      d &&
        d.mode === 'repeat' &&
        d.repeatOfIndex !== undefined &&
        d.repeatOfIndex < dayIdx &&
        !detachedRepeatDays.includes(dayIdx)
    );
  };

  const getEffectiveDayExerciseIds = (dayIdx: number): string[] => {
    const d = dayPool[dayIdx];
    if (!d) return [];
    if (isSyncedRepeatDay(dayIdx) && d.repeatOfIndex !== undefined) {
      return dayPool[d.repeatOfIndex]?.exerciseIds ?? [];
    }
    return d.exerciseIds;
  };

  const getBaselineForDayExercise = (
    dayIdx: number,
    exId: string
  ): ExerciseBaselineOverride => {
    const d = dayPool[dayIdx];
    const lookupDayIdx =
      isSyncedRepeatDay(dayIdx) && d?.repeatOfIndex !== undefined
        ? d.repeatOfIndex
        : dayIdx;
    const dayOv = dayExerciseOverrides[lookupDayIdx]?.[exId];
    const globalOv = exerciseOverrides[exId];
    const def = exMap.get(exId);
    const chosen = dayOv ?? globalOv;

    if (chosen) {
      return {
        ...chosen,
        bwPercent:
          chosen.bwPercent !== undefined
            ? chosen.bwPercent
            : def?.isBodyweight
            ? def.defaultBwPercent ?? 100
            : undefined,
      };
    }
    const isCardioEx = def?.trackingMode === 'distance_time';
    return {
      sets: isCardioEx ? 1 : 3,
      weight: def?.defaultWeight ?? (unit === 'kg' ? 40 : 95),
      reps: def?.defaultReps ?? 10,
      restSeconds: def?.defaultRest ?? 90,
      bwPercent: def?.isBodyweight ? def.defaultBwPercent ?? 100 : undefined,
    };
  };

  // Detach a repeat day cleanly into its own separate customized day when the user edits it on Step 5
  const ensureDetachedIfRepeat = (dayIdx: number) => {
    const d = dayPool[dayIdx];
    if (!isSyncedRepeatDay(dayIdx) || !d || d.repeatOfIndex === undefined) return;
    const srcIdx = d.repeatOfIndex;
    const srcDay = dayPool[srcIdx];
    const srcIds = [...(srcDay?.exerciseIds ?? [])];

    // Snapshot source exerciseIds & current baselines into this day
    setDayPool((prev) =>
      prev.map((item, i) => (i === dayIdx ? { ...item, exerciseIds: srcIds } : item))
    );
    setDayExerciseOverrides((prev) => {
      const copy: Record<string, ExerciseBaselineOverride> = {};
      for (const id of srcIds) {
        copy[id] = { ...getBaselineForDayExercise(srcIdx, id) };
      }
      return { ...prev, [dayIdx]: { ...copy, ...(prev[dayIdx] ?? {}) } };
    });
    setDetachedRepeatDays((prev) => (prev.includes(dayIdx) ? prev : [...prev, dayIdx]));
  };

  const resyncRepeatDay = (dayIdx: number) => {
    setDetachedRepeatDays((prev) => prev.filter((i) => i !== dayIdx));
    setDayExerciseOverrides((prev) => {
      const next = { ...prev };
      delete next[dayIdx];
      return next;
    });
  };

  const moveExerciseOnStep5Day = (dayIdx: number, fromIdx: number, toIdx: number) => {
    const currentIds = getEffectiveDayExerciseIds(dayIdx);
    if (
      fromIdx === toIdx ||
      fromIdx < 0 ||
      toIdx < 0 ||
      fromIdx >= currentIds.length ||
      toIdx >= currentIds.length
    ) {
      return;
    }

    const doMove = () => {
      setDayPool((prev) =>
        prev.map((d, i) => {
          if (i !== dayIdx) return d;
          const baseIds =
            d.mode === 'repeat' && d.repeatOfIndex !== undefined && !detachedRepeatDays.includes(dayIdx)
              ? [...(prev[d.repeatOfIndex]?.exerciseIds ?? [])]
              : [...d.exerciseIds];
          const [moved] = baseIds.splice(fromIdx, 1);
          baseIds.splice(toIdx, 0, moved);
          return { ...d, exerciseIds: baseIds };
        })
      );
    };

    if (isSyncedRepeatDay(dayIdx)) {
      const sourceDayNum = (dayPool[dayIdx]?.repeatOfIndex ?? 0) + 1;
      setPendingRepeatDisconnect({
        dayIdx,
        sourceDayNum,
        actionLabel: 'reorder exercises',
        apply: () => {
          ensureDetachedIfRepeat(dayIdx);
          doMove();
        },
      });
      return;
    }

    doMove();
  };

  const updateDayExerciseBaseline = (
    dayIdx: number,
    exId: string,
    patch: Partial<ExerciseBaselineOverride>
  ) => {
    const cur = getBaselineForDayExercise(dayIdx, exId);
    const nextVal: ExerciseBaselineOverride = {
      sets: patch.sets !== undefined ? Math.max(1, Math.min(10, patch.sets)) : cur.sets,
      weight: patch.weight !== undefined ? Math.max(0, patch.weight) : cur.weight,
      reps: patch.reps !== undefined ? Math.max(1, patch.reps) : cur.reps,
      restSeconds: patch.restSeconds ?? cur.restSeconds,
      bwPercent:
        patch.bwPercent !== undefined
          ? Math.max(0, Math.min(100, patch.bwPercent))
          : cur.bwPercent,
    };

    if (isSyncedRepeatDay(dayIdx)) {
      const sourceDayNum = (dayPool[dayIdx]?.repeatOfIndex ?? 0) + 1;
      const moveName = exMap.get(exId)?.name ?? 'this exercise';
      setPendingRepeatDisconnect({
        dayIdx,
        sourceDayNum,
        actionLabel: `change ${moveName}`,
        apply: () => {
          ensureDetachedIfRepeat(dayIdx);
          setDayExerciseOverrides((prev) => ({
            ...prev,
            [dayIdx]: {
              ...(prev[dayIdx] ?? {}),
              [exId]: nextVal,
            },
          }));
        },
      });
      return;
    }

    setDayExerciseOverrides((prev) => ({
      ...prev,
      [dayIdx]: {
        ...(prev[dayIdx] ?? {}),
        [exId]: nextVal,
      },
    }));
    // Also update shared default when editing a non-detached primary day so synced siblings inherit it
    if (dayPool[dayIdx]?.mode !== 'repeat') {
      setExerciseOverrides((prev) => ({
        ...prev,
        [exId]: nextVal,
      }));
    }
  };

  const handleFinish = () => {
    const stamp = Date.now().toString(36);
    // Assign a shared repeatGroupId ONLY for repeat days that stayed synced (not detached!)
    const groupIdsBySource = new Map<number, string>();
    days.forEach((rawDay, idx) => {
      if (isSyncedRepeatDay(idx) && rawDay.repeatOfIndex !== undefined) {
        if (!groupIdsBySource.has(rawDay.repeatOfIndex)) {
          groupIdsBySource.set(rawDay.repeatOfIndex, `grp-${rawDay.repeatOfIndex + 1}-${stamp}`);
        }
      }
    });

    const builtRoutines: WorkoutRoutine[] = days.map((rawDay, idx) => {
      const syncedRepeat = isSyncedRepeatDay(idx);
      const wasDetachedRepeat =
        rawDay.mode === 'repeat' &&
        rawDay.repeatOfIndex !== undefined &&
        detachedRepeatDays.includes(idx);

      const sourceIdx = syncedRepeat ? rawDay.repeatOfIndex! : idx;
      const repeatGroupId = wasDetachedRepeat ? undefined : groupIdsBySource.get(sourceIdx);
      const sourceDay = syncedRepeat
        ? dayPool[sourceIdx]
        : wasDetachedRepeat
        ? dayPool[rawDay.repeatOfIndex!]
        : rawDay;

      const sourceFocus = stripDayPrefix(sourceDay?.name ?? '');
      const ownFocus = stripDayPrefix(rawDay.name ?? '');

      const resolvedName =
        syncedRepeat || wasDetachedRepeat
          ? `DAY ${idx + 1} — ${sourceFocus || `REPEAT DAY ${(rawDay.repeatOfIndex ?? 0) + 1}`}${
              wasDetachedRepeat ? ' (CUSTOM)' : ''
            }`
          : ownFocus
          ? `DAY ${idx + 1} — ${ownFocus}`
          : `DAY ${idx + 1}`;

      // Group Class day -> build clean GROUP CLASS routine with classMeta
      if (sourceDay?.mode === 'class') {
        const cls = getGroupClassById(sourceDay.classTypeId ?? GROUP_CLASS_CATALOG[0].id);
        const mins = Math.max(5, Math.min(240, sourceDay.classDurationMinutes ?? cls.defaultMinutes));
        return {
          id: `routine-setup-${idx + 1}-${stamp}`,
          name: resolvedName.toUpperCase(),
          subtitle: `${cls.name} • ${mins} min`,
          tag: 'GROUP CLASS' as RoutineTag,
          accent: 'volt',
          repeatGroupId,
          classMeta: {
            classTypeId: cls.id,
            durationMinutes: mins,
          },
          createdAt: new Date().toISOString(),
          exercises: [],
        };
      }

      const pickedIds = getEffectiveDayExerciseIds(idx);
      const finalIds = pickedIds.length > 0 ? pickedIds : ['bench-press'];
      const hasCardio =
        sourceDay?.mode === 'run' ||
        finalIds.some((id) => exMap.get(id)?.trackingMode === 'distance_time');
      const tag: RoutineTag = hasCardio
        ? 'RUN / CARDIO'
        : idx % 2 === 0
        ? 'STRENGTH'
        : 'POWER';

      return {
        id: `routine-setup-${idx + 1}-${stamp}`,
        name: resolvedName.toUpperCase(),
        subtitle: finalIds
          .slice(0, 4)
          .map((id) => exMap.get(id)?.name ?? id)
          .join(', '),
        tag,
        accent: hasCardio ? 'crimson' : idx % 2 === 0 ? 'volt' : 'chalk',
        repeatGroupId,
        createdAt: new Date().toISOString(),
        exercises: finalIds.map((exId, exIdx) => {
          const base = getBaselineForDayExercise(idx, exId);

          return {
            id: `re-setup-${idx}-${exIdx}-${stamp}`,
            exerciseId: exId,
            restSeconds: base.restSeconds,
            bwPercent: base.bwPercent,
            sets: Array.from({ length: base.sets }, () => ({
              weight: base.weight,
              reps: base.reps,
            })),
          };
        }),
      };
    });

    // Clear draft cleanly upon finishing
    try {
      localStorage.removeItem(WIZARD_DRAFT_KEY);
    } catch {
      // ignore
    }

    if (email.trim() && !isValidEmail(email)) {
      setStep(1);
      setEmailError('Please enter a valid email address, or leave it blank to explore locally first.');
      return;
    }

    const cleanName = displayName.trim();
    const cleanId = sanitizeUserId(userId) || generateUsername(email);
    const cleanPlanName = (planName.trim() || `${location.toUpperCase()} ${weeklyDays}-DAY PLAN`).toUpperCase();

    onComplete({
      planName: cleanPlanName,
      email: email.trim().toLowerCase(),
      displayName: cleanName,
      userId: cleanId,
      location,
      weeklyGoalDays: weeklyDays,
      bodyWeight: Math.max(0, bodyWeight),
      heightFeet,
      heightInches,
      heightCm,
      gender,
      accentTheme,
      unit,
      routines: builtRoutines,
    });
  };

  const smartPatterns = useMemo(() => getSmartPatternsForCount(weeklyDays), [weeklyDays]);
  const posInEditable = editableDayIndices.indexOf(safeActiveDayIdx);
  const hasNextEditableDay = posInEditable >= 0 && posInEditable < editableDayIndices.length - 1;

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#09090B]">
      {/* Top Wizard Header */}
      <div className="border-b border-white/10 bg-[#0E0E13] px-4 md:px-8 py-4">
        <div className="mx-auto flex max-w-[920px] items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-ink">
              <Sparkles className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <p className="text-[10px] font-black tracking-[0.22em] text-accent">
                  {step === 1
                    ? 'WELCOME TO PlateClock • STEP 1 OF 5'
                    : `SETUP WIZARD • STEP ${step} OF 5`}
                </p>
                <span className="hidden sm:inline rounded bg-white/8 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white/60">
                  AUTO-SAVED
                </span>
              </div>
              <h1 className="truncate font-display italic text-2xl md:text-3xl font-black uppercase leading-none text-white">
                {step === 1
                  ? 'ENTER YOUR ATHLETE INFO'
                  : step === 2
                  ? 'WHERE DO YOU WORK OUT?'
                  : step === 3
                  ? 'BUILD YOUR WEEKLY SCHEDULE'
                  : step === 4
                  ? 'PICK YOUR EXERCISES'
                  : 'REVIEW DAY: ORDER & WEIGHTS'}
              </h1>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => {
                try {
                  localStorage.removeItem(WIZARD_DRAFT_KEY);
                } catch {
                  // ignore
                }
                setPlanName('MY WORKOUT PLAN');
                setEmail('');
                setEmailError(null);
                setDisplayName('');
                setUserId(generateUsername());
                setUserIdTouched(false);
                setLocation('gym');
                setWeeklyDays(4);
                setBodyWeight(185);
                setHeightFeet(5);
                setHeightInches(10);
                setHeightCm(178);
                setGender('');
                setAccentTheme('gold');
                onPreviewAccent('gold');
                setDayPool(buildDefaultDayPool('gym'));
                setExerciseOverrides({});
                setDayExerciseOverrides({});
                setDetachedRepeatDays([]);
                setActiveDayIdx(0);
                setStep5DayIdx(0);
                setStep(1);
              }}
              className="flex items-center gap-1.5 rounded-xl border border-[#FF2A3C]/35 bg-[#FF2A3C]/10 px-2.5 py-2 text-[11px] font-extrabold uppercase text-[#FF2A3C] hover:bg-[#FF2A3C]/20"
              title="Clear draft and start setup over from Step 1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Start Over</span>
            </button>
            {canDismiss && (
              <button
                type="button"
                onClick={onClose}
                className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-bold uppercase text-white/80 hover:text-white"
                title="Save draft and exit wizard"
              >
                <X className="w-4 h-4" />
                <span className="hidden sm:inline">Save &amp; Exit</span>
              </button>
            )}
          </div>
        </div>

        {/* Clickable 5-Step Jump Bar (never lose work!) */}
        <div className="mx-auto mt-3 grid max-w-[920px] grid-cols-5 gap-2">
          {(
            [
              { num: 1, label: '1. Profile' },
              { num: 2, label: '2. Space' },
              { num: 3, label: '3. Schedule' },
              { num: 4, label: '4. Moves' },
              { num: 5, label: '5. Weights' },
            ] as const
          ).map((item) => (
            <button
              key={item.num}
              type="button"
              onClick={() => {
                if (item.num > 1 && email.trim() && !isValidEmail(email)) {
                  setStep(1);
                  setEmailError('Please enter a valid email address, or leave it blank for now.');
                  return;
                }
                setEmailError(null);
                setStep(item.num);
              }}
              className="group text-left"
            >
              <div
                className={`h-1.5 rounded-full transition-colors ${
                  item.num <= step ? 'bg-accent' : 'bg-white/12 group-hover:bg-white/25'
                }`}
              />
              <span
                className={`mt-1 block truncate text-[10px] font-extrabold uppercase tracking-wider ${
                  item.num === step ? 'text-accent' : 'text-[#8E8E98] group-hover:text-white'
                }`}
              >
                {item.label}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Wizard Content Body */}
      <div className="flex-1 overflow-y-auto px-4 md:px-8 py-5 pb-28">
        <div className="mx-auto max-w-[920px]">
          {/* STEP 1: ENTER YOUR INFO (WELCOME) */}
          {step === 1 && (
            <div className="mx-auto max-w-[680px] space-y-5">
              <div className="rounded-3xl border border-accent/35 bg-[#121216] p-5 studio-stripes flex items-center gap-4">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-accent text-accent-ink shadow-accent-glow">
                  <Dumbbell className="w-7 h-7 stroke-[2.6]" />
                </div>
                <div>
                  <p className="font-display italic text-3xl font-black leading-none text-white">
                    Plate<span className="text-accent">Clock</span>
                  </p>
                  <p className="mt-1 text-xs text-[#A1A1AA]">
                    Everything auto-saves as you go—feel free to jump back or tweak any step anytime.
                  </p>
                </div>
              </div>

              {onOpenCloudSignIn && (
                <button
                  type="button"
                  onClick={onOpenCloudSignIn}
                  className="flex w-full items-center justify-between gap-3 rounded-2xl border border-accent/45 bg-accent/12 px-4 py-3.5 text-left transition hover:bg-accent/20"
                >
                  <div className="min-w-0">
                    <p className="text-[10px] font-black uppercase tracking-[0.2em] text-accent">
                      SWITCHING DEVICES OR ALREADY SIGNED UP?
                    </p>
                    <p className="mt-0.5 text-sm font-extrabold text-white">
                      Sign in with your 6-digit email code to load your saved plan
                    </p>
                  </div>
                  <span className="shrink-0 rounded-xl bg-accent px-3 py-1.5 text-[11px] font-black uppercase tracking-wider text-accent-ink">
                    Sign In →
                  </span>
                </button>
              )}

              {/* Account Identity (Required Email + Auto-Generated Username) */}
              <div className="rounded-3xl border border-white/10 bg-[#131318] p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-accent">
                    <User className="w-4 h-4" />
                    ACCOUNT &amp; CONTEXT
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#8E8E98]">
                    ALL FIELDS OPTIONAL — EXPLORE FREE
                  </span>
                </div>

                {/* Optional Email */}
                <div>
                  <div className="flex items-center justify-between">
                    <label className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.2em] text-white">
                      <Mail className="w-3.5 h-3.5 text-accent" />
                      EMAIL ADDRESS (OPTIONAL FOR CLOUD SYNC)
                    </label>
                    <span className="rounded bg-white/10 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-widest text-[#A1A1AA]">
                      OPTIONAL
                    </span>
                  </div>
                  <input
                    type="email"
                    inputMode="email"
                    value={email}
                    onChange={(e) => {
                      const val = e.target.value;
                      setEmail(val);
                      if (emailError && isValidEmail(val)) setEmailError(null);
                      if (!userIdTouched && !displayName.trim()) {
                        const local = sanitizeUserId(val.split('@')[0] ?? '').slice(0, 14);
                        if (local.length >= 2) {
                          const existingDigits = userId.match(/_(\d{3})$/)?.[1] ?? String(Math.floor(100 + Math.random() * 900));
                          setUserId(`${local}_${existingDigits}`);
                        }
                      }
                    }}
                    placeholder="you@example.com"
                    className={`mt-1.5 w-full rounded-2xl border bg-[#0B0B0F] px-3.5 py-3 text-sm font-bold text-white placeholder:text-[#555562] focus:outline-none ${
                      emailError
                        ? 'border-[#FF2A3C] focus:border-[#FF2A3C]'
                        : 'border-white/15 focus:border-accent'
                    }`}
                  />
                  {emailError ? (
                    <p className="mt-1.5 text-xs font-bold text-[#FF2A3C]">{emailError}</p>
                  ) : (
                    <p className="mt-1 text-[11px] text-[#8E8E98]">
                      Tied to your athlete profile for future account recovery &amp; cloud sync.
                    </p>
                  )}
                </div>

                {/* Auto-generated Unique Username + Optional Plan Name */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
                  <div>
                    <div className="flex items-center justify-between">
                      <label className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#8E8E98]">
                        USERNAME (LEADERBOARDS)
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setUserIdTouched(true);
                          const seed = displayName.trim()
                            ? `${sanitizeUserId(displayName.trim()).slice(0, 14)}_${Math.floor(100 + Math.random() * 900)}`
                            : generateUsername(email);
                          setUserId(seed);
                        }}
                        className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase text-accent hover:underline"
                        title="Generate another username"
                      >
                        <Dices className="w-3 h-3" />
                        Roll
                      </button>
                    </div>
                    <div className="relative mt-1.5">
                      <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 font-mono-num text-sm font-extrabold text-accent">
                        @
                      </span>
                      <input
                        type="text"
                        value={userId}
                        onChange={(e) => {
                          setUserIdTouched(true);
                          setUserId(sanitizeUserId(e.target.value));
                        }}
                        placeholder="ironlifter_402"
                        maxLength={24}
                        className="w-full rounded-2xl border border-white/15 bg-[#0B0B0F] py-3 pl-8 pr-3.5 font-mono-num text-sm font-bold text-white placeholder:text-[#555562] focus:border-accent focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#8E8E98]">
                      WORKOUT PLAN NAME <span className="text-white/40">(OPTIONAL)</span>
                    </label>
                    <input
                      type="text"
                      value={planName}
                      onChange={(e) => setPlanName(e.target.value)}
                      placeholder="e.g. GARAGE 5-DAY A/B + RUN"
                      maxLength={40}
                      className="mt-1.5 w-full rounded-2xl border border-white/15 bg-[#0B0B0F] px-3.5 py-3 font-display text-base font-black uppercase tracking-wide text-white placeholder:text-[#555562] focus:border-accent focus:outline-none"
                    />
                  </div>
                </div>

                {/* Optional Context: Weight, Height, Gender */}
                <div className="pt-3 border-t border-white/8 space-y-3.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-white">
                      <Flame className="w-3.5 h-3.5 text-accent" />
                      BODY CONTEXT <span className="text-[#8E8E98] font-bold">(ALL OPTIONAL)</span>
                    </div>
                    <div className="flex rounded-xl border border-white/10 bg-[#0B0B0F] p-0.5">
                      {(['lbs', 'kg'] as const).map((u) => (
                        <button
                          key={u}
                          type="button"
                          onClick={() => onChangeUnit(u)}
                          className={`rounded-lg px-2.5 py-1 text-[10px] font-black uppercase ${
                            unit === u ? 'bg-accent text-accent-ink' : 'text-[#8E8E98]'
                          }`}
                        >
                          {u}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {/* Display Name (Optional) */}
                    <div>
                      <label className="text-[10px] font-extrabold uppercase tracking-wider text-[#8E8E98]">
                        FIRST NAME
                      </label>
                      <input
                        type="text"
                        value={displayName}
                        onChange={(e) => {
                          const val = e.target.value;
                          setDisplayName(val);
                          if (!userIdTouched) {
                            const clean = sanitizeUserId(val.trim()).slice(0, 14);
                            if (clean.length >= 2) {
                              const existingDigits =
                                userId.match(/_(\d{3})$/)?.[1] ??
                                String(Math.floor(100 + Math.random() * 900));
                              setUserId(`${clean}_${existingDigits}`);
                            }
                          }
                        }}
                        placeholder="Optional"
                        maxLength={28}
                        className="mt-1.5 h-11 w-full rounded-xl border border-white/15 bg-[#0B0B0F] px-3 text-sm font-bold text-white placeholder:text-[#555562] focus:border-accent focus:outline-none"
                      />
                    </div>

                    {/* Weight */}
                    <div>
                      <label className="text-[10px] font-extrabold uppercase tracking-wider text-[#8E8E98]">
                        WEIGHT ({unit})
                      </label>
                      <input
                        type="number"
                        inputMode="numeric"
                        value={bodyWeight || ''}
                        onChange={(e) => setBodyWeight(parseInt(e.target.value, 10) || 0)}
                        placeholder="185"
                        className="mt-1.5 h-11 w-full rounded-xl border border-white/15 bg-[#0B0B0F] px-3 text-center font-mono-num text-sm font-extrabold text-white placeholder:text-[#555562] focus:border-accent focus:outline-none"
                      />
                    </div>

                    {/* Height */}
                    <div className="col-span-2 sm:col-span-1">
                      <label className="text-[10px] font-extrabold uppercase tracking-wider text-[#8E8E98]">
                        HEIGHT ({unit === 'kg' ? 'CM' : 'FT / IN'})
                      </label>
                      {unit === 'kg' ? (
                        <input
                          type="number"
                          inputMode="numeric"
                          value={heightCm || ''}
                          onChange={(e) => setHeightCm(parseInt(e.target.value, 10) || 0)}
                          placeholder="178"
                          className="mt-1.5 h-11 w-full rounded-xl border border-white/15 bg-[#0B0B0F] px-3 text-center font-mono-num text-sm font-extrabold text-white placeholder:text-[#555562] focus:border-accent focus:outline-none"
                        />
                      ) : (
                        <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                          <div className="relative">
                            <input
                              type="number"
                              inputMode="numeric"
                              value={heightFeet || ''}
                              onChange={(e) =>
                                setHeightFeet(Math.min(8, Math.max(0, parseInt(e.target.value, 10) || 0)))
                              }
                              placeholder="5"
                              className="h-11 w-full rounded-xl border border-white/15 bg-[#0B0B0F] pl-2 pr-6 text-center font-mono-num text-sm font-extrabold text-white focus:border-accent focus:outline-none"
                            />
                            <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-bold text-[#8E8E98]">
                              ft
                            </span>
                          </div>
                          <div className="relative">
                            <input
                              type="number"
                              inputMode="numeric"
                              value={heightInches || ''}
                              onChange={(e) =>
                                setHeightInches(Math.min(11, Math.max(0, parseInt(e.target.value, 10) || 0)))
                              }
                              placeholder="10"
                              className="h-11 w-full rounded-xl border border-white/15 bg-[#0B0B0F] pl-2 pr-6 text-center font-mono-num text-sm font-extrabold text-white focus:border-accent focus:outline-none"
                            />
                            <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-bold text-[#8E8E98]">
                              in
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Gender */}
                  <div>
                    <label className="text-[10px] font-extrabold uppercase tracking-wider text-[#8E8E98]">
                      GENDER <span className="text-white/40">(OPTIONAL — FOR CALORIE &amp; AI CONTEXT)</span>
                    </label>
                    <div className="mt-1.5 grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                      {(
                        [
                          { id: 'male', label: 'Male' },
                          { id: 'female', label: 'Female' },
                          { id: 'non-binary', label: 'Non-Binary' },
                          { id: 'prefer-not-to-say', label: 'Skip' },
                        ] as const
                      ).map((g) => (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() => setGender(gender === g.id ? '' : g.id)}
                          className={`rounded-xl border py-2 text-xs font-bold transition-colors ${
                            gender === g.id
                              ? 'border-accent bg-accent/15 text-accent'
                              : 'border-white/10 bg-[#0B0B0F] text-[#8E8E98] hover:text-white'
                          }`}
                        >
                          {g.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Accent Color Live Picker */}
              <div className="rounded-3xl border border-white/10 bg-[#131318] p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-accent">
                    <Palette className="w-4 h-4" />
                    CHOOSE YOUR STUDIO ACCENT COLOR
                  </div>
                  <span className="text-[11px] font-bold text-[#A1A1AA]">
                    {ACCENT_THEMES.find((t) => t.id === accentTheme)?.name}
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {ACCENT_THEMES.map((theme) => {
                    const selected = accentTheme === theme.id;
                    return (
                      <button
                        key={theme.id}
                        type="button"
                        onClick={() => {
                          setAccentTheme(theme.id);
                          onPreviewAccent(theme.id);
                        }}
                        className={`flex items-center gap-2.5 rounded-2xl border px-3 py-2.5 text-left transition-all active:scale-95 ${
                          selected
                            ? 'border-white bg-white/12 text-white'
                            : 'border-white/10 bg-[#0B0B0F] text-white/80 hover:border-white/25'
                        }`}
                      >
                        <span
                          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full"
                          style={{ backgroundColor: theme.swatch, color: theme.ink }}
                        >
                          {selected && <Check className="w-3.5 h-3.5 stroke-[3.2]" />}
                        </span>
                        <span className="truncate text-xs font-extrabold">{theme.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: WHERE DO YOU WORK OUT? */}
          {step === 2 && (
            <div className="space-y-5">
              {isNewPlanMode && (
                <div className="rounded-3xl border border-accent/40 bg-[#15140E] p-4 space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-[0.2em] text-accent">
                    NEW PLAN NAME
                  </label>
                  <input
                    type="text"
                    maxLength={40}
                    value={planName}
                    onChange={(e) => setPlanName(e.target.value)}
                    placeholder="e.g. TRAVEL PLAN, SUMMER CUT, EXPERIMENT"
                    className="w-full rounded-xl border border-white/15 bg-[#0D0D12] px-3.5 py-2.5 font-display text-xl font-black uppercase text-white placeholder:text-[#5C5C68] focus:border-accent focus:outline-none"
                  />
                  <p className="text-[11px] text-[#9A9AA6]">
                    Your existing plan stays 100% safe — you can switch between plans anytime.
                  </p>
                </div>
              )}

              <p className="text-sm text-[#A1A1AA]">
                Pick your main training space. Changing this won&apos;t erase any days you&apos;ve already built.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {LOCATION_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const selected = location === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleSelectLocation(opt.id)}
                      className={`relative flex items-start gap-4 rounded-3xl border p-5 text-left transition-all active:scale-[0.99] ${
                        selected
                          ? 'border-accent bg-accent/12 shadow-accent-glow'
                          : 'border-white/10 bg-[#131318] hover:border-white/25'
                      }`}
                    >
                      <div
                        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${
                          selected ? 'bg-accent text-accent-ink' : 'bg-white/8 text-white/80'
                        }`}
                      >
                        <Icon className="w-6 h-6" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <h2 className="font-display italic text-2xl font-black uppercase text-white">
                            {opt.title}
                          </h2>
                          {selected && (
                            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-accent text-accent-ink">
                              <Check className="w-3.5 h-3.5 stroke-[3]" />
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-[#A1A1AA]">
                          {opt.subtitle}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 3: SMART WEEKLY SCHEDULE (DAYS + 1-TAP PATTERNS + LINKED REPEATS) */}
          {step === 3 && (
            <div className="space-y-5">
              {/* Days per week */}
              <div>
                <p className="text-xs font-black uppercase tracking-[0.2em] text-[#8E8E98] mb-2.5">
                  HOW MANY TOTAL DAYS PER WEEK?
                </p>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
                  {[2, 3, 4, 5, 6, 7].map((n) => {
                    const selected = weeklyDays === n;
                    return (
                      <button
                        key={n}
                        type="button"
                        onClick={() => handleSelectDaysCount(n)}
                        className={`rounded-2xl border py-3.5 text-center transition-all active:scale-95 ${
                          selected
                            ? 'border-accent bg-accent text-accent-ink shadow-accent-glow'
                            : 'border-white/10 bg-[#131318] text-white hover:border-white/25'
                        }`}
                      >
                        <span className="font-display italic text-4xl font-black leading-none block">
                          {n}
                        </span>
                        <span
                          className={`text-[10px] font-black uppercase tracking-widest ${
                            selected ? 'text-accent-ink/75' : 'text-[#8E8E98]'
                          }`}
                        >
                          DAYS
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 1-Tap Smart Schedule Patterns (e.g., 2 Workouts Repeated + Run!) */}
              <div className="rounded-3xl border border-accent/30 bg-accent/6 p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-accent">
                    <Sparkles className="w-4 h-4" />
                    SMART {weeklyDays}-DAY SHORTCUTS (1 TAP)
                  </div>
                  {patternFeedback && (
                    <span className="rounded-lg bg-accent px-2 py-0.5 text-[10px] font-black uppercase text-accent-ink">
                      ✓ {patternFeedback}
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {smartPatterns.map((pat) => (
                    <button
                      key={pat.id}
                      type="button"
                      onClick={() => applySmartPattern(pat)}
                      className="rounded-2xl border border-white/12 bg-[#121216] p-3 text-left hover:border-accent active:scale-[0.98] transition-all"
                    >
                      <p className="font-display text-lg font-black uppercase leading-tight text-white">
                        {pat.label}
                      </p>
                      <p className="mt-1 text-[11px] leading-snug text-[#8E8E98]">
                        {pat.sublabel}
                      </p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Day-by-Day Config Rows with LIFT / RUN / REPEAT + Drag-to-Reorder */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <p className="text-xs font-black uppercase tracking-[0.2em] text-[#8E8E98]">
                      YOUR {weeklyDays}-DAY PLAN ({editableDayIndices.length} UNIQUE TO BUILD)
                    </p>
                    <span className="hidden sm:inline rounded bg-white/6 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white/60">
                      DRAG HANDLE TO REORDER
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleResetDraft}
                    className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#8E8E98] hover:text-white"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Reset Defaults
                  </button>
                </div>

                <div className="space-y-2.5">
                  {days.map((d, idx) => {
                    const canRepeat = idx > 0;
                    const availableSources = days
                      .map((src, si) => ({ src, si }))
                      .filter(
                        ({ src, si }) => si < idx && src.mode !== 'repeat'
                      );
                    const isDragging = draggingIdx === idx;
                    const isOver = dragOverIdx === idx && draggingIdx !== null && draggingIdx !== idx;

                    return (
                      <div
                        key={idx}
                        data-day-row-idx={idx}
                        draggable
                        onDragStart={(e) => {
                          setDraggingIdx(idx);
                          e.dataTransfer.effectAllowed = 'move';
                          e.dataTransfer.setData('text/plain', String(idx));
                        }}
                        onDragOver={(e) => {
                          e.preventDefault();
                          e.dataTransfer.dropEffect = 'move';
                          if (dragOverIdx !== idx) setDragOverIdx(idx);
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          const from =
                            draggingIdx ?? parseInt(e.dataTransfer.getData('text/plain'), 10);
                          if (!Number.isNaN(from)) reorderDay(from, idx);
                          setDraggingIdx(null);
                          setDragOverIdx(null);
                        }}
                        onDragEnd={() => {
                          setDraggingIdx(null);
                          setDragOverIdx(null);
                        }}
                        className={`flex flex-col sm:flex-row sm:items-center gap-2.5 rounded-2xl border p-3 transition-all ${
                          isDragging
                            ? 'border-accent bg-accent-tint scale-[1.01] shadow-accent-glow ring-1 ring-accent/50'
                            : isOver
                            ? 'border-accent/80 bg-[#1B1B24]'
                            : d.mode === 'repeat'
                            ? 'border-accent/30 bg-accent-tint'
                            : 'border-white/10 bg-[#131318]'
                        }`}
                      >
                        <div className="flex items-center gap-2 flex-1 min-w-0">
                          {/* Unified Mouse + Touch Drag Handle */}
                          <button
                            type="button"
                            onPointerDown={(e) => handleGripPointerDown(idx, e)}
                            onPointerMove={handleGripPointerMove}
                            onPointerUp={handleGripPointerUp}
                            onPointerCancel={handleGripPointerUp}
                            aria-label={`Drag Day ${idx + 1} to reorder`}
                            title="Drag to reorder"
                            className="flex h-9 w-7 shrink-0 touch-none cursor-grab active:cursor-grabbing items-center justify-center rounded-lg text-[#6E6E78] hover:bg-white/6 hover:text-accent"
                          >
                            <GripVertical className="w-4 h-4" />
                          </button>

                          {/* Quick up/down nudge buttons for fast thumb taps */}
                          <div className="flex flex-col shrink-0 gap-0.5">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => reorderDay(idx, idx - 1)}
                              aria-label={`Move Day ${idx + 1} up`}
                              className="flex h-4 w-5 items-center justify-center rounded bg-white/5 text-[#8E8E98] hover:text-white disabled:opacity-20"
                            >
                              <ChevronUp className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === weeklyDays - 1}
                              onClick={() => reorderDay(idx, idx + 1)}
                              aria-label={`Move Day ${idx + 1} down`}
                              className="flex h-4 w-5 items-center justify-center rounded bg-white/5 text-[#8E8E98] hover:text-white disabled:opacity-20"
                            >
                              <ChevronDown className="w-3 h-3" />
                            </button>
                          </div>

                          <span className="flex h-9 shrink-0 items-center justify-center rounded-xl bg-white/8 px-2.5 font-display text-sm font-black uppercase tracking-wider text-accent">
                            DAY {idx + 1}
                          </span>

                          {d.mode === 'repeat' ? (
                            <div className="flex flex-1 items-center gap-2 min-w-0">
                              <span className="text-xs font-black uppercase tracking-wider text-accent shrink-0">
                                REPEATS:
                              </span>
                              <select
                                value={d.repeatOfIndex ?? 0}
                                onChange={(e) =>
                                  updateDay(idx, {
                                    repeatOfIndex: parseInt(e.target.value, 10),
                                  })
                                }
                                className="min-w-0 flex-1 rounded-xl border border-accent/40 bg-[#0B0B0F] px-3 py-2 text-xs font-extrabold uppercase text-white focus:border-accent focus:outline-none"
                              >
                                {availableSources.map(({ src, si }) => {
                                  const cleanTitle = stripDayPrefix(src.name);
                                  return (
                                    <option key={si} value={si}>
                                      Day {si + 1} — {cleanTitle || `Workout ${si + 1}`}
                                    </option>
                                  );
                                })}
                              </select>
                            </div>
                          ) : d.mode === 'class' ? (
                            <div className="flex flex-1 flex-wrap items-center gap-2 min-w-0">
                              <select
                                value={d.classTypeId ?? GROUP_CLASS_CATALOG[0].id}
                                onChange={(e) => {
                                  const cls = getGroupClassById(e.target.value);
                                  updateDay(idx, {
                                    classTypeId: cls.id,
                                    classDurationMinutes: cls.defaultMinutes,
                                    name: cls.name.toUpperCase(),
                                  });
                                }}
                                className="min-w-[160px] flex-1 rounded-xl border border-accent/40 bg-[#0B0B0F] px-3 py-2 text-xs font-extrabold text-white focus:border-accent focus:outline-none"
                              >
                                {GROUP_CLASS_CATEGORIES.map((cat) => (
                                  <optgroup key={cat} label={cat}>
                                    {GROUP_CLASS_CATALOG.filter((c) => c.category === cat).map((c) => (
                                      <option key={c.id} value={c.id}>
                                        {c.name} ({c.defaultMinutes}m)
                                      </option>
                                    ))}
                                  </optgroup>
                                ))}
                              </select>
                              <div className="flex items-center gap-1 shrink-0 rounded-xl border border-white/10 bg-[#0B0B0F] px-2 py-1.5">
                                <input
                                  type="number"
                                  min={5}
                                  max={240}
                                  value={d.classDurationMinutes ?? 50}
                                  onChange={(e) =>
                                    updateDay(idx, {
                                      classDurationMinutes: Math.max(
                                        5,
                                        Math.min(240, Number(e.target.value) || 45)
                                      ),
                                    })
                                  }
                                  className="w-11 bg-transparent text-center font-mono-num text-xs font-black text-accent focus:outline-none"
                                />
                                <span className="text-[10px] font-bold uppercase text-[#8E8E98]">min</span>
                              </div>
                            </div>
                          ) : (
                            <input
                              type="text"
                              value={stripDayPrefix(d.name)}
                              onChange={(e) => updateDay(idx, { name: e.target.value })}
                              placeholder="Workout focus (e.g. Chest & Arms, Leg Day)"
                              className="min-w-0 flex-1 rounded-xl border border-white/10 bg-[#0B0B0F] px-3 py-2 text-xs font-extrabold uppercase tracking-wide text-white placeholder:text-[#5C5C68] focus:border-accent focus:outline-none"
                            />
                          )}
                        </div>

                        {/* Mode Toggle: LIFT | RUN | REPEAT | CLASS */}
                        <div className="flex shrink-0 flex-wrap rounded-xl bg-[#0B0B0F] p-1 border border-white/10">
                          <button
                            type="button"
                            onClick={() => setDayMode(idx, 'lift')}
                            className={`flex items-center gap-1 rounded-lg px-2 py-1.5 text-[10px] font-black uppercase ${
                              d.mode === 'lift'
                                ? 'bg-accent text-accent-ink'
                                : 'text-[#8E8E98] hover:text-white'
                            }`}
                          >
                            <Dumbbell className="w-3 h-3" />
                            LIFT
                          </button>
                          <button
                            type="button"
                            onClick={() => setDayMode(idx, 'run')}
                            className={`flex items-center gap-1 rounded-lg px-2 py-1.5 text-[10px] font-black uppercase ${
                              d.mode === 'run'
                                ? 'bg-[#FF2A3C] text-white'
                                : 'text-[#8E8E98] hover:text-white'
                            }`}
                          >
                            <Footprints className="w-3 h-3" />
                            RUN
                          </button>
                          {canRepeat && (
                            <button
                              type="button"
                              onClick={() => setDayMode(idx, 'repeat')}
                              className={`flex items-center gap-1 rounded-lg px-2 py-1.5 text-[10px] font-black uppercase ${
                                d.mode === 'repeat'
                                  ? 'bg-accent text-accent-ink'
                                  : 'text-[#8E8E98] hover:text-white'
                              }`}
                            >
                              <Repeat className="w-3 h-3" />
                              REPEAT
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setDayMode(idx, 'class')}
                            className={`flex items-center gap-1 rounded-lg px-2 py-1.5 text-[10px] font-black uppercase ${
                              d.mode === 'class'
                                ? 'bg-accent text-accent-ink'
                                : 'text-[#8E8E98] hover:text-white'
                            }`}
                          >
                            <Sparkles className="w-3 h-3" />
                            CLASS
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: PICK EXERCISES ONLY FOR UNIQUE (NON-REPEATED) DAYS! */}
          {step === 4 && currentDay && (
            <div className="space-y-4">
              {/* Unique Day Tabs (automatically shows which days repeat this one!) */}
              <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                {editableDayIndices.map((dayIdx) => {
                  const d = dayPool[dayIdx];
                  const isCurrent = dayIdx === safeActiveDayIdx;
                  const repeatedOn = getRepeatedOnDays(dayIdx);
                  return (
                    <button
                      key={dayIdx}
                      type="button"
                      onClick={() => setActiveDayIdx(dayIdx)}
                      className={`shrink-0 rounded-2xl border px-3.5 py-2 text-left transition-all ${
                        isCurrent
                          ? 'border-accent bg-accent text-accent-ink'
                          : 'border-white/10 bg-[#131318] text-white/80 hover:border-white/25'
                      }`}
                    >
                      <p className="font-display text-base font-black uppercase leading-none">
                        DAY {dayIdx + 1}
                        {repeatedOn.length > 0 ? ` (+D${repeatedOn.join(', D')})` : ''}
                      </p>
                      <p
                        className={`mt-0.5 text-[10px] font-bold ${
                          isCurrent ? 'text-accent-ink/80' : 'text-[#8E8E98]'
                        }`}
                      >
                        {d.mode === 'class'
                          ? `${d.classDurationMinutes ?? 50}m • CLASS`
                          : `${d.exerciseIds.length} picked • ${d.mode === 'run' ? 'RUN' : 'LIFT'}`}
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* Active Day Header + Essentials vs Pro Toggle */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/10 bg-[#131318] px-4 py-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-[10px] font-black uppercase tracking-[0.2em] text-accent">
                      BUILDING{' '}
                      {currentDay.mode === 'class'
                        ? 'GROUP CLASS'
                        : currentDay.mode === 'run'
                        ? 'RUN / CARDIO'
                        : 'STRENGTH'}{' '}
                      DAY
                    </p>
                    {getRepeatedOnDays(safeActiveDayIdx).length > 0 && (
                      <span className="rounded bg-accent/18 px-2 py-0.5 text-[10px] font-black uppercase text-accent">
                        AUTO-COPIES TO DAY {getRepeatedOnDays(safeActiveDayIdx).join(' & ')}
                      </span>
                    )}
                  </div>
                  <p className="font-display italic text-2xl font-black uppercase text-white truncate">
                    DAY {safeActiveDayIdx + 1} — {stripDayPrefix(currentDay.name) || 'WORKOUT'}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setDayMode(safeActiveDayIdx, currentDay.mode === 'class' ? 'lift' : 'class')
                    }
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-[10px] font-black uppercase tracking-wider transition-colors ${
                      currentDay.mode === 'class'
                        ? 'border-white/15 bg-white/8 text-white hover:border-accent/50'
                        : 'border-accent/45 bg-accent/12 text-accent hover:bg-accent hover:text-accent-ink'
                    }`}
                  >
                    <Sparkles className="w-3 h-3" />
                    {currentDay.mode === 'class' ? 'Switch to Lift' : 'Make Group Class'}
                  </button>
                  {currentDay.mode !== 'class' && (
                    <div className="flex items-center rounded-xl border border-white/10 bg-[#0B0B0F] p-1">
                      <button
                        type="button"
                        onClick={() => setShowProAll(false)}
                        className={`rounded-lg px-3 py-1.5 text-[10px] font-black uppercase tracking-wider transition-colors ${
                          !showProAll ? 'bg-accent text-accent-ink' : 'text-[#8E8E98] hover:text-white'
                        }`}
                      >
                        Slide Rows
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowProAll(true)}
                        className={`rounded-lg px-3 py-1.5 text-[10px] font-black uppercase tracking-wider transition-colors ${
                          showProAll ? 'bg-accent text-accent-ink' : 'text-[#8E8E98] hover:text-white'
                        }`}
                      >
                        Expand All ({exercises.length})
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {currentDay.mode === 'class' ? (() => {
                const pickedClass = getGroupClassById(
                  currentDay.classTypeId ?? GROUP_CLASS_CATALOG[0].id
                );
                const mins = currentDay.classDurationMinutes ?? pickedClass.defaultMinutes;
                return (
                  <div className="rounded-3xl border border-accent/35 bg-[#131318] p-5 space-y-5">
                    <div>
                      <label className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-accent">
                        PICK YOUR GROUP CLASS
                      </label>
                      <select
                        value={pickedClass.id}
                        onChange={(e) => {
                          const nextCls = getGroupClassById(e.target.value);
                          updateDay(safeActiveDayIdx, {
                            classTypeId: nextCls.id,
                            classDurationMinutes: nextCls.defaultMinutes,
                            name: `DAY ${safeActiveDayIdx + 1} // ${nextCls.name.toUpperCase()}`,
                          });
                        }}
                        className="mt-2 w-full rounded-2xl border border-white/15 bg-[#0B0B0F] px-4 py-3.5 text-sm font-bold text-white focus:border-accent focus:outline-none"
                      >
                        {GROUP_CLASS_CATEGORIES.map((cat) => (
                          <optgroup key={cat} label={cat}>
                            {GROUP_CLASS_CATALOG.filter((c) => c.category === cat).map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.name} ({c.defaultMinutes}m typical)
                              </option>
                            ))}
                          </optgroup>
                        ))}
                      </select>
                      <p className="mt-2 text-xs text-[#A1A1AA]">{pickedClass.shortDesc}</p>
                    </div>

                    <div>
                      <label className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#8E8E98]">
                        TYPICAL CLASS DURATION (MINUTES)
                      </label>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        {[30, 45, 50, 60, 75].map((presetMin) => (
                          <button
                            key={presetMin}
                            type="button"
                            onClick={() =>
                              updateDay(safeActiveDayIdx, { classDurationMinutes: presetMin })
                            }
                            className={`rounded-xl px-3.5 py-2 font-mono-num text-xs font-black transition ${
                              mins === presetMin
                                ? 'bg-accent text-accent-ink shadow-accent-soft'
                                : 'border border-white/12 bg-[#0B0B0F] text-white/80 hover:text-white'
                            }`}
                          >
                            {presetMin} min
                          </button>
                        ))}
                        <div className="flex items-center gap-1 rounded-xl border border-white/12 bg-[#0B0B0F] px-2.5 py-1.5">
                          <input
                            type="number"
                            min={5}
                            max={240}
                            value={mins}
                            onChange={(e) =>
                              updateDay(safeActiveDayIdx, {
                                classDurationMinutes: Math.max(
                                  5,
                                  Math.min(240, Number(e.target.value) || 45)
                                ),
                              })
                            }
                            className="w-12 bg-transparent text-center font-mono-num text-xs font-black text-accent focus:outline-none"
                          />
                          <span className="text-[10px] font-bold uppercase text-[#8E8E98]">min</span>
                        </div>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-white/8 bg-[#0B0B0F] p-4 space-y-2.5">
                      <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#8E8E98]">
                        MUSCLE &amp; ENGINE FOCUS
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {pickedClass.muscles.map((m) => (
                          <div key={m.label} className="space-y-1">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-bold text-white">{m.label}</span>
                              <span className="font-mono-num font-bold text-accent">{m.weight}%</span>
                            </div>
                            <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                              <div
                                className="h-full rounded-full bg-accent"
                                style={{ width: `${m.weight}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                      <p className="pt-1 text-[11px] text-[#8E8E98]">
                        When you finish this class on <strong className="text-white">SESSION</strong> or{' '}
                        <strong className="text-white">CALENDAR</strong>, you&apos;ll rate your{' '}
                        <strong className="text-accent">1–10 Effort Score</strong> and we&apos;ll calculate calories &amp; training load automatically.
                      </p>
                    </div>
                  </div>
                );
              })() : (
              <>
              {/* Guided Presets */}
              <div className="rounded-2xl border border-accent/25 bg-accent/6 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] text-accent">
                    NOT SURE WHAT TO PICK? TAP A READY-MADE DAY
                  </p>
                  <span className="text-[10px] font-semibold text-[#A1A1AA]">
                    You can still tweak any tile below
                  </span>
                </div>
                <div className="flex gap-2 overflow-x-auto no-scrollbar pb-0.5">
                  {DAY_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => applyPresetToActiveDay(preset)}
                      className="shrink-0 rounded-xl border border-white/12 bg-[#121216] px-3 py-2 text-left hover:border-accent/70 active:scale-95 transition-all"
                    >
                      <p className="font-display text-sm font-black uppercase leading-none text-white">
                        {preset.label}
                      </p>
                      <p className="mt-0.5 text-[10px] font-semibold text-[#8E8E98]">
                        {preset.desc}
                      </p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Body Section Filter Pills */}
              <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                <button
                  type="button"
                  onClick={() => setSectionFilter('ALL')}
                  className={`shrink-0 rounded-xl px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-wider transition-colors ${
                    sectionFilter === 'ALL'
                      ? 'bg-accent text-accent-ink'
                      : 'border border-white/10 bg-[#131318] text-[#8E8E98] hover:text-white'
                  }`}
                >
                  ALL SECTIONS
                </button>
                {MUSCLE_SECTIONS.map((sec) => {
                  const pickedInSec = currentDay.exerciseIds.filter(
                    (id) => exMap.get(id)?.muscle === sec.id
                  ).length;
                  const active = sectionFilter === sec.id;
                  return (
                    <button
                      key={sec.id}
                      type="button"
                      onClick={() => setSectionFilter(sec.id)}
                      className={`shrink-0 rounded-xl px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-wider transition-colors ${
                        active
                          ? 'bg-accent text-accent-ink'
                          : pickedInSec > 0
                          ? 'border border-accent/45 bg-accent/10 text-accent'
                          : 'border border-white/10 bg-[#131318] text-[#8E8E98] hover:text-white'
                      }`}
                    >
                      {sec.id}
                      {pickedInSec > 0 ? ` (${pickedInSec})` : ''}
                    </button>
                  );
                })}
              </div>

              {/* Grouped Body-Part Sections — 4-across Sliding Rows (click > for 5th..8th) or Expand All Grid */}
              <div className="space-y-6">
                {groupedSections.map((section) => {
                  const pickedInSection = section.items.filter((ex) =>
                    currentDay.exerciseIds.includes(ex.id)
                  ).length;
                  return (
                    <div key={section.id} className="space-y-2.5">
                      <div className="flex items-end justify-between gap-2 border-b border-white/10 pb-2">
                        <div>
                          <h3 className="font-display italic text-xl font-black uppercase leading-none text-white">
                            {section.label}
                          </h3>
                          <p className="mt-0.5 text-[11px] text-[#8E8E98]">{section.hint}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          {pickedInSection > 0 && (
                            <span className="rounded-lg bg-accent/15 px-2 py-0.5 font-mono-num text-[10px] font-black uppercase text-accent">
                              {pickedInSection} picked
                            </span>
                          )}
                          {!showProAll && section.items.length > 4 && (
                            <span className="hidden sm:inline font-mono-num text-[10px] font-bold text-[#6E6E78]">
                              {section.items.length} moves →
                            </span>
                          )}
                        </div>
                      </div>

                      <SectionCarouselRow
                        items={section.items}
                        pickedIds={currentDay.exerciseIds}
                        showAllGrid={showProAll}
                        onToggle={(exId) => toggleExerciseOnDay(safeActiveDayIdx, exId)}
                      />
                    </div>
                  );
                })}
              </div>
              </>
              )}
            </div>
          )}

          {/* STEP 5: REVIEW EVERY DAY (1, 2, 3, 4, 5...) — REPEAT DAYS MATCH BY DEFAULT, EDITING DETACHES INTO A SEPARATE DAY */}
          {step === 5 && (() => {
            const reviewDay = days[safeStep5DayIdx] ?? days[0];
            const reviewIds = getEffectiveDayExerciseIds(safeStep5DayIdx);
            const synced = isSyncedRepeatDay(safeStep5DayIdx);
            const wasDetached =
              reviewDay?.mode === 'repeat' &&
              reviewDay.repeatOfIndex !== undefined &&
              detachedRepeatDays.includes(safeStep5DayIdx);
            const sourceNum = (reviewDay?.repeatOfIndex ?? 0) + 1;
            const effectiveSourceDay =
              reviewDay?.mode === 'repeat' && reviewDay.repeatOfIndex !== undefined
                ? dayPool[reviewDay.repeatOfIndex]
                : reviewDay;
            const isReviewClass = effectiveSourceDay?.mode === 'class';
            const sourceTitle =
              reviewDay?.mode === 'repeat' && reviewDay.repeatOfIndex !== undefined
                ? stripDayPrefix(dayPool[reviewDay.repeatOfIndex]?.name ?? '')
                : stripDayPrefix(reviewDay?.name ?? '');

            return (
              <div className="space-y-4">
                {/* ALL Days 1..N Tabs */}
                <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                  {days.map((d, dIdx) => {
                    const isCurrent = dIdx === safeStep5DayIdx;
                    const isSynced = isSyncedRepeatDay(dIdx);
                    const isDetached =
                      d.mode === 'repeat' && detachedRepeatDays.includes(dIdx);
                    const count = getEffectiveDayExerciseIds(dIdx).length;
                    return (
                      <button
                        key={dIdx}
                        type="button"
                        onClick={() => setStep5DayIdx(dIdx)}
                        className={`shrink-0 rounded-2xl border px-3.5 py-2 text-left transition-all ${
                          isCurrent
                            ? 'border-accent bg-accent text-accent-ink'
                            : 'border-white/10 bg-[#131318] text-white/80 hover:border-white/25'
                        }`}
                      >
                        <p className="font-display text-base font-black uppercase leading-none">
                          DAY {dIdx + 1}
                        </p>
                        <p
                          className={`mt-0.5 text-[10px] font-bold ${
                            isCurrent ? 'text-accent-ink/80' : 'text-[#8E8E98]'
                          }`}
                        >
                          {isSynced
                            ? `= Day ${(d.repeatOfIndex ?? 0) + 1}`
                            : d.mode === 'class'
                            ? `${d.classDurationMinutes ?? 50}m Class`
                            : isDetached
                            ? `Custom (${count})`
                            : `${count} moves`}
                        </p>
                      </button>
                    );
                  })}
                </div>

                {/* Day Review Banner */}
                <div className="rounded-2xl border border-accent/30 bg-accent/6 p-4 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-[10px] font-black uppercase tracking-[0.2em] text-accent">
                        DAY {safeStep5DayIdx + 1} — {sourceTitle || `WORKOUT ${safeStep5DayIdx + 1}`}
                      </p>
                      {synced && (
                        <span className="inline-flex items-center gap-1 rounded bg-accent/20 px-2 py-0.5 text-[9px] font-black uppercase text-accent">
                          <Repeat className="w-2.5 h-2.5" />
                          MATCHES DAY {sourceNum} (SYNCED)
                        </span>
                      )}
                      {wasDetached && (
                        <span className="rounded bg-white/12 px-2 py-0.5 text-[9px] font-black uppercase text-white">
                          SEPARATE CUSTOM DAY
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-[#C4C4CC]">
                      {synced ? (
                        <>
                          Currently synced to <strong className="text-white">Day {sourceNum}</strong>. Leave as-is to keep them linked, or adjust any order/weight/set below to make <strong className="text-accent">Day {safeStep5DayIdx + 1}</strong> its own separate day.
                        </>
                      ) : wasDetached ? (
                        <>
                          Customized separately from Day {sourceNum}. Changes here only affect Day {safeStep5DayIdx + 1}.
                        </>
                      ) : (
                        <>
                          <strong className="text-white">1)</strong> Set exercise order with{' '}
                          <strong className="text-accent">▲ / ▼</strong> (or drag), then{' '}
                          <strong className="text-white">2)</strong> dial in sets, weights &amp; reps (90s default rest).
                        </>
                      )}
                    </p>
                  </div>

                  {wasDetached && (
                    <button
                      type="button"
                      onClick={() => resyncRepeatDay(safeStep5DayIdx)}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-accent/40 bg-accent/12 px-3 py-1.5 text-[10px] font-black uppercase text-accent hover:bg-accent hover:text-accent-ink transition-colors"
                    >
                      <RotateCcw className="w-3 h-3" />
                      Re-sync to Day {sourceNum}
                    </button>
                  )}
                </div>

                {isReviewClass ? (() => {
                  const targetIdx = synced && reviewDay?.repeatOfIndex !== undefined ? reviewDay.repeatOfIndex : safeStep5DayIdx;
                  const cls = getGroupClassById(
                    effectiveSourceDay?.classTypeId ?? GROUP_CLASS_CATALOG[0].id
                  );
                  const mins = effectiveSourceDay?.classDurationMinutes ?? cls.defaultMinutes;
                  return (
                    <div className="rounded-2xl border border-accent/30 bg-[#131318] p-4 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="rounded bg-accent/18 px-2 py-0.5 text-[10px] font-black uppercase text-accent">
                            GROUP CLASS • {cls.category}
                          </span>
                          <p className="mt-1 font-display italic text-2xl font-black uppercase text-white">
                            {cls.name}
                          </p>
                          <p className="text-xs text-[#9A9AA6]">{cls.shortDesc}</p>
                        </div>
                        <div className="flex items-center gap-1.5 rounded-xl border border-white/12 bg-[#0B0B0F] px-3 py-2">
                          <input
                            type="number"
                            min={5}
                            max={240}
                            value={mins}
                            onChange={(e) =>
                              updateDay(targetIdx, {
                                classDurationMinutes: Math.max(
                                  5,
                                  Math.min(240, Number(e.target.value) || 45)
                                ),
                              })
                            }
                            className="w-12 bg-transparent text-center font-mono-num text-sm font-black text-accent focus:outline-none"
                          />
                          <span className="text-[11px] font-bold uppercase text-[#8E8E98]">min</span>
                        </div>
                      </div>
                      <p className="text-xs text-[#A1A1AA]">
                        No weights to configure here — when you check in on <strong className="text-white">SESSION</strong> or <strong className="text-white">CALENDAR</strong>, rate your <strong className="text-accent">1–10 Effort Score</strong> and PlateClock estimates your calories &amp; training load automatically.
                      </p>
                    </div>
                  );
                })() : (
                <div className="space-y-3">
                  {reviewIds.map((exId, exOrderIdx) => {
                    const def = exMap.get(exId);
                    const isCardio = def?.trackingMode === 'distance_time';
                    const isBw = Boolean(def?.isBodyweight);
                    const distUnit = unit === 'kg' ? 'km' : 'mi';
                    const stepW = isCardio ? 0.5 : unit === 'kg' ? 2.5 : 5;
                    const base = getBaselineForDayExercise(safeStep5DayIdx, exId);
                    const effBw = bodyWeight > 0 ? bodyWeight : 185;
                    const bwPortion = isBw ? calcBodyweightPortion(effBw, base.bwPercent) : 0;
                    const totalEffLoad = isBw
                      ? calcEffectiveWeight(base.weight, effBw, base.bwPercent)
                      : base.weight;
                    const REST_CYCLE = [45, 60, 75, 90, 120, 180];

                    return (
                      <div
                        key={`${safeStep5DayIdx}-${exId}`}
                        draggable
                        onDragStart={(e) => {
                          e.dataTransfer.effectAllowed = 'move';
                          e.dataTransfer.setData('text/plain', String(exOrderIdx));
                        }}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={(e) => {
                          e.preventDefault();
                          const from = parseInt(e.dataTransfer.getData('text/plain'), 10);
                          if (!Number.isNaN(from)) {
                            moveExerciseOnStep5Day(safeStep5DayIdx, from, exOrderIdx);
                          }
                        }}
                        className="rounded-2xl border border-white/10 bg-[#131318] p-3.5 space-y-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <div className="flex items-center gap-1 shrink-0">
                              <span className="cursor-grab text-[#6E6E78]" title="Drag to reorder">
                                <GripVertical className="w-4 h-4" />
                              </span>
                              <div className="flex flex-col gap-0.5">
                                <button
                                  type="button"
                                  disabled={exOrderIdx === 0}
                                  onClick={() =>
                                    moveExerciseOnStep5Day(
                                      safeStep5DayIdx,
                                      exOrderIdx,
                                      exOrderIdx - 1
                                    )
                                  }
                                  aria-label={`Move ${def?.name ?? exId} up`}
                                  className="flex h-4 w-5 items-center justify-center rounded bg-white/8 text-white/80 hover:text-accent disabled:opacity-20"
                                >
                                  <ChevronUp className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  disabled={exOrderIdx === reviewIds.length - 1}
                                  onClick={() =>
                                    moveExerciseOnStep5Day(
                                      safeStep5DayIdx,
                                      exOrderIdx,
                                      exOrderIdx + 1
                                    )
                                  }
                                  aria-label={`Move ${def?.name ?? exId} down`}
                                  className="flex h-4 w-5 items-center justify-center rounded bg-white/8 text-white/80 hover:text-accent disabled:opacity-20"
                                >
                                  <ChevronDown className="w-3 h-3" />
                                </button>
                              </div>
                              <span className="flex h-8 w-7 items-center justify-center rounded-lg bg-accent/15 font-display text-lg font-black text-accent">
                                {exOrderIdx + 1}
                              </span>
                            </div>

                            {def?.figure && (
                              <div className="hidden sm:flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-[#0B0B0F]">
                                <ExerciseStickFigure kind={def.figure} className="w-8 h-8" />
                              </div>
                            )}
                            <div className="min-w-0">
                              <p className="truncate font-display text-xl font-black uppercase leading-tight text-white">
                                {def?.name ?? exId}
                              </p>
                              <p className="text-[10px] font-bold uppercase tracking-wider text-[#8E8E98]">
                                {isBw
                                  ? `BODYWEIGHT • TOTAL ~${totalEffLoad} ${unit}`
                                  : def?.muscle ?? 'STRENGTH'}
                              </p>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              const ci = REST_CYCLE.indexOf(base.restSeconds);
                              updateDayExerciseBaseline(safeStep5DayIdx, exId, {
                                restSeconds: REST_CYCLE[(ci + 1) % REST_CYCLE.length],
                              });
                            }}
                            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-white/12 bg-[#0B0B0F] px-2 py-1 font-mono-num text-[11px] font-bold text-accent"
                            title="Tap to change rest timer (90s default)"
                          >
                            <Timer className="w-3 h-3" />
                            {base.restSeconds}s
                          </button>
                        </div>

                        {isBw && (
                          <div className="flex items-center justify-between gap-2 rounded-xl border border-accent/25 bg-accent/8 px-3 py-2">
                            <div className="text-[11px] font-bold text-white/90">
                              <span className="font-black uppercase text-accent">
                                BW {base.bwPercent ?? 0}%
                              </span>{' '}
                              <span className="font-mono-num text-[#A1A1AA]">
                                ({bwPortion} {unit} of {effBw} {unit})
                              </span>
                            </div>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() =>
                                  updateDayExerciseBaseline(safeStep5DayIdx, exId, {
                                    bwPercent: Math.max(0, (base.bwPercent ?? 0) - 5),
                                  })
                                }
                                className="h-7 rounded-lg bg-white/10 px-2 text-[10px] font-black text-white active:scale-90"
                              >
                                -5%
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  updateDayExerciseBaseline(safeStep5DayIdx, exId, {
                                    bwPercent: Math.min(100, (base.bwPercent ?? 0) + 5),
                                  })
                                }
                                className="h-7 rounded-lg bg-white/10 px-2 text-[10px] font-black text-white active:scale-90"
                              >
                                +5%
                              </button>
                            </div>
                          </div>
                        )}

                        <div className="grid grid-cols-3 gap-2">
                          <div className="rounded-xl bg-[#0B0B0F] p-2 border border-white/8">
                            <p className="text-center text-[9px] font-extrabold uppercase tracking-widest text-[#8E8E98]">
                              {isCardio ? 'BLOCKS' : 'SETS'}
                            </p>
                            <div className="mt-1 flex items-center justify-between gap-1">
                              <button
                                type="button"
                                onClick={() =>
                                  updateDayExerciseBaseline(safeStep5DayIdx, exId, {
                                    sets: base.sets - 1,
                                  })
                                }
                                className="h-8 w-7 rounded-lg bg-white/8 text-sm font-black text-white active:scale-90"
                              >
                                -
                              </button>
                              <span className="font-mono-num text-sm font-extrabold text-white">
                                {base.sets}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  updateDayExerciseBaseline(safeStep5DayIdx, exId, {
                                    sets: base.sets + 1,
                                  })
                                }
                                className="h-8 w-7 rounded-lg bg-white/8 text-sm font-black text-white active:scale-90"
                              >
                                +
                              </button>
                            </div>
                          </div>

                          <div className="rounded-xl bg-[#0B0B0F] p-2 border border-white/8">
                            <div className="flex items-center justify-between gap-1">
                              <p className="text-[9px] font-extrabold uppercase tracking-widest text-[#8E8E98]">
                                {isCardio
                                  ? `DIST (${distUnit})`
                                  : isBw
                                  ? `BW + (${unit})`
                                  : `WEIGHT (${unit})`}
                              </p>
                              {!isCardio && onOpenPlateCalc && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onOpenPlateCalc(
                                      base.weight > 0 ? base.weight : undefined,
                                      (w) =>
                                        updateDayExerciseBaseline(safeStep5DayIdx, exId, {
                                          weight: w,
                                        }),
                                      exId.includes('curl') ||
                                        exId.includes('skull') ||
                                        exId.includes('forearm')
                                        ? 'curl'
                                        : 'olympic'
                                    )
                                  }
                                  className="inline-flex items-center gap-0.5 rounded bg-accent/15 px-1.5 py-0.5 text-[8px] font-black uppercase tracking-wider text-accent hover:bg-accent hover:text-accent-ink transition-colors"
                                  title="Calculate bar + plates"
                                >
                                  <Calculator className="w-2.5 h-2.5" />
                                  Calc
                                </button>
                              )}
                            </div>
                            <div className="mt-1 flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() =>
                                  updateDayExerciseBaseline(safeStep5DayIdx, exId, {
                                    weight: Math.round((base.weight - stepW) * 10) / 10,
                                  })
                                }
                                className="h-8 w-6 shrink-0 rounded-lg bg-white/8 text-sm font-black text-white active:scale-90"
                              >
                                -
                              </button>
                              <input
                                type="number"
                                inputMode="decimal"
                                value={base.weight}
                                onChange={(e) =>
                                  updateDayExerciseBaseline(safeStep5DayIdx, exId, {
                                    weight: parseFloat(e.target.value) || 0,
                                  })
                                }
                                className="h-8 w-full min-w-0 rounded-lg bg-[#16161E] text-center font-mono-num text-xs font-extrabold text-accent focus:outline-none focus:ring-1 focus:ring-accent"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  updateDayExerciseBaseline(safeStep5DayIdx, exId, {
                                    weight: Math.round((base.weight + stepW) * 10) / 10,
                                  })
                                }
                                className="h-8 w-6 shrink-0 rounded-lg bg-white/8 text-sm font-black text-white active:scale-90"
                              >
                                +
                              </button>
                            </div>
                          </div>

                          <div className="rounded-xl bg-[#0B0B0F] p-2 border border-white/8">
                            <p className="text-center text-[9px] font-extrabold uppercase tracking-widest text-[#8E8E98]">
                              {isCardio ? 'TIME (MIN)' : 'REPS'}
                            </p>
                            <div className="mt-1 flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() =>
                                  updateDayExerciseBaseline(safeStep5DayIdx, exId, {
                                    reps: base.reps - 1,
                                  })
                                }
                                className="h-8 w-6 shrink-0 rounded-lg bg-white/8 text-sm font-black text-white active:scale-90"
                              >
                                -
                              </button>
                              <input
                                type="number"
                                inputMode="numeric"
                                value={base.reps}
                                onChange={(e) =>
                                  updateDayExerciseBaseline(safeStep5DayIdx, exId, {
                                    reps: parseInt(e.target.value, 10) || 1,
                                  })
                                }
                                className="h-8 w-full min-w-0 rounded-lg bg-[#16161E] text-center font-mono-num text-xs font-extrabold text-white focus:outline-none focus:ring-1 focus:ring-accent"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  updateDayExerciseBaseline(safeStep5DayIdx, exId, {
                                    reps: base.reps + 1,
                                  })
                                }
                                className="h-8 w-6 shrink-0 rounded-lg bg-white/8 text-sm font-black text-white active:scale-90"
                              >
                                +
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
                )}
              </div>
            );
          })()}
        </div>
      </div>

      {/* Sticky Footer Action Bar */}
      <div className="fixed bottom-0 left-0 right-0 border-t border-white/10 bg-[#0D0D11]/95 px-4 md:px-8 py-3.5 backdrop-blur-md">
        <div className="mx-auto flex max-w-[920px] items-center justify-between gap-3">
          {step > 1 ? (
            <button
              type="button"
              onClick={() =>
                setStep((s) => (s === 5 ? 4 : s === 4 ? 3 : s === 3 ? 2 : 1))
              }
              className="flex items-center gap-1.5 rounded-2xl border border-white/15 bg-white/5 px-4 py-3 text-xs font-extrabold uppercase tracking-wider text-white active:scale-95"
            >
              <ArrowLeft className="w-4 h-4" />
              Back
            </button>
          ) : (
            <div />
          )}

          {step < 4 ? (
            <button
              type="button"
              onClick={() => {
                if (step === 1 && email.trim() && !isValidEmail(email)) {
                  setEmailError('Please enter a valid email address, or leave it blank for now.');
                  return;
                }
                setEmailError(null);
                setStep((s) => (s === 1 ? 2 : s === 2 ? 3 : 4));
              }}
              className="flex items-center gap-2 rounded-2xl bg-accent px-6 py-3.5 font-display text-xl font-black uppercase tracking-wider text-accent-ink shadow-accent-soft active:scale-95"
            >
              {step === 1 ? 'Start Setup Wizard' : 'Next Step'}
              <ArrowRight className="w-5 h-5" />
            </button>
          ) : step === 4 ? (
            hasNextEditableDay ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setStep5DayIdx(0);
                    setStep(5);
                  }}
                  className="rounded-2xl border border-white/15 bg-white/8 px-4 py-3 text-xs font-extrabold uppercase tracking-wider text-white active:scale-95"
                >
                  Review Days →
                </button>
                <button
                  type="button"
                  onClick={() => setActiveDayIdx(editableDayIndices[posInEditable + 1])}
                  className="flex items-center gap-1.5 rounded-2xl bg-accent px-5 py-3.5 font-display text-xl font-black uppercase tracking-wider text-accent-ink active:scale-95"
                >
                  Next: Day {editableDayIndices[posInEditable + 1] + 1}
                  <ArrowRight className="w-5 h-5" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleFinish}
                  className="rounded-2xl border border-white/15 bg-white/8 px-4 py-3 text-xs font-extrabold uppercase tracking-wider text-white active:scale-95"
                >
                  Skip Weights
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStep5DayIdx(0);
                    setStep(5);
                  }}
                  className="flex items-center gap-2 rounded-2xl bg-accent px-6 py-3.5 font-display text-xl font-black uppercase tracking-wider text-accent-ink shadow-accent-soft active:scale-95"
                >
                  Review Days 1–{weeklyDays}
                  <ArrowRight className="w-5 h-5" />
                </button>
              </div>
            )
          ) : safeStep5DayIdx < weeklyDays - 1 ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleFinish}
                className="rounded-2xl border border-white/15 bg-white/8 px-4 py-3 text-xs font-extrabold uppercase tracking-wider text-white active:scale-95"
              >
                Save Plan Now
              </button>
              <button
                type="button"
                onClick={() => setStep5DayIdx((i) => Math.min(weeklyDays - 1, i + 1))}
                className="flex items-center gap-1.5 rounded-2xl bg-accent px-5 py-3.5 font-display text-xl font-black uppercase tracking-wider text-accent-ink active:scale-95"
              >
                Next: Day {safeStep5DayIdx + 2}
                <ArrowRight className="w-5 h-5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleFinish}
              className="flex items-center gap-2 rounded-2xl bg-accent px-6 py-3.5 font-display text-xl font-black uppercase tracking-wider text-accent-ink shadow-accent-soft active:scale-95"
            >
              <Check className="w-5 h-5 stroke-[3]" />
              Save {weeklyDays}-Day Workout Plan
            </button>
          )}
        </div>
      </div>

      {/* Repeat-Day Disconnect Approval Modal */}
      {pendingRepeatDisconnect && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/85 px-4 backdrop-blur-sm">
          <div className="w-full max-w-[440px] rounded-3xl border border-accent/45 bg-[#121218] p-5 shadow-2xl space-y-4">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-accent/15 text-accent">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-accent">
                  REPEAT DAY WARNING
                </p>
                <h3 className="mt-0.5 font-display italic text-2xl font-black uppercase leading-tight text-white">
                  DISCONNECT DAY {pendingRepeatDisconnect.dayIdx + 1} FROM DAY{' '}
                  {pendingRepeatDisconnect.sourceDayNum}?
                </h3>
              </div>
            </div>

            <p className="text-xs leading-relaxed text-[#C4C4CC]">
              <strong className="text-white">Day {pendingRepeatDisconnect.dayIdx + 1}</strong>{' '}
              currently repeats{' '}
              <strong className="text-white">Day {pendingRepeatDisconnect.sourceDayNum}</strong>.
              If you {pendingRepeatDisconnect.actionLabel}, Day{' '}
              {pendingRepeatDisconnect.dayIdx + 1} will disconnect into its own separate custom day
              and Day {pendingRepeatDisconnect.sourceDayNum} will stay unchanged.
            </p>
            <p className="rounded-xl border border-white/8 bg-[#0B0B0F] px-3 py-2 text-[11px] text-[#8E8E98]">
              Your past workout history is always safe and never affected by plan changes.
            </p>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setPendingRepeatDisconnect(null)}
                className="rounded-2xl border border-white/15 bg-white/8 py-3 text-xs font-black uppercase tracking-wider text-white hover:bg-white/12 active:scale-95"
              >
                Deny (Keep Synced)
              </button>
              <button
                type="button"
                onClick={() => {
                  const fn = pendingRepeatDisconnect.apply;
                  setPendingRepeatDisconnect(null);
                  fn();
                }}
                className="rounded-2xl bg-accent py-3 text-xs font-black uppercase tracking-wider text-accent-ink shadow-accent-soft active:scale-95"
              >
                Approve &amp; Disconnect
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
