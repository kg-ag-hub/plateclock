import type { AppSettings, ExerciseDef, GenderOption, LoggedExercise, MuscleGroup, WorkoutRoutine, WorkoutSession } from '../types';

export interface MuscleSectionMeta {
  id: MuscleGroup;
  label: string;
  hint: string;
}

export const MUSCLE_SECTIONS: MuscleSectionMeta[] = [
  { id: 'CHEST & TRICEPS', label: 'CHEST & TRICEPS', hint: 'Pressing & back-of-arm lockout power' },
  { id: 'BACK', label: 'BACK', hint: 'Pull-ups, deadlifts & rowing strength' },
  { id: 'SHOULDERS', label: 'SHOULDERS', hint: 'Overhead pressing, raises & traps' },
  { id: 'BICEPS & FOREARMS', label: 'BICEPS & FOREARMS', hint: 'Curls, grip & forearm strength' },
  { id: 'LEGS', label: 'LEGS', hint: 'Squats, lunges, step-ups & calves' },
  { id: 'CORE', label: 'CORE & ABS', hint: 'Sit-ups, crunches, planks & leg raises' },
  { id: 'CARDIO', label: 'CARDIO', hint: 'Run, walk, elliptical, stairs & engine' },
];

export const DEFAULT_SETTINGS: AppSettings = {
  unit: 'lbs',
  defaultRestSeconds: 90,
  autoStartRestTimer: true,
  soundEnabled: true,
  hapticsEnabled: true,
  autoUpdateBaseline: true,
  geminiApiKey: '',
  setupCompleted: false,
  planName: 'MY WORKOUT PLAN',
  email: '',
  displayName: '',
  userId: '',
  workoutLocation: 'gym',
  weeklyGoalDays: 4,
  bodyWeight: 185,
  heightFeet: 5,
  heightInches: 10,
  heightCm: 178,
  gender: '',
  accentTheme: 'gold',
  hideFromLeaderboard: true,
};

/**
 * Curated symmetric 4/8 exercise catalog (zero dead space on 2-col & 4-col grids!):
 * - Essentials: exactly 4 plain-English, zero-rocket-science moves per section (28 total)
 * - Show All (Pro): exactly 8 moves per section (56 total)
 */
export const BUILTIN_EXERCISES: ExerciseDef[] = [
  // ================= CHEST & TRICEPS (4 Essentials + 4 Pro = 8) =================
  {
    id: 'bench-press',
    name: 'Bench Press',
    shortHint: 'Flat barbell or DB press',
    muscle: 'CHEST & TRICEPS',
    equipment: 'Barbell',
    locations: ['garage', 'home', 'gym', 'outdoor'],
    tier: 'essentials',
    figure: 'bench',
    defaultWeight: 120,
    defaultReps: 10,
    defaultRest: 90,
  },
  {
    id: 'incline-db-press',
    name: 'Incline / Decline Press',
    shortHint: 'Upper or lower chest angle press',
    muscle: 'CHEST & TRICEPS',
    equipment: 'Barbell / DB',
    locations: ['garage', 'home', 'gym', 'outdoor'],
    tier: 'essentials',
    figure: 'bench',
    defaultWeight: 95,
    defaultReps: 10,
    defaultRest: 90,
  },
  {
    id: 'push-ups',
    name: 'Push-Ups',
    shortHint: 'Classic or weighted push-ups',
    muscle: 'CHEST & TRICEPS',
    equipment: 'Bodyweight',
    locations: ['garage', 'home', 'gym', 'outdoor'],
    tier: 'essentials',
    figure: 'pushup',
    isBodyweight: true,
    defaultBwPercent: 65,
    defaultWeight: 0,
    defaultReps: 15,
    defaultRest: 90,
  },
  {
    id: 'skull-crushers',
    name: 'Skull Crushers',
    shortHint: 'Lying tricep extensions',
    muscle: 'CHEST & TRICEPS',
    equipment: 'Barbell / DB',
    locations: ['garage', 'home', 'gym', 'outdoor'],
    tier: 'essentials',
    figure: 'bench',
    defaultWeight: 55,
    defaultReps: 10,
    defaultRest: 90,
  },
  // Pro (+4)
  {
    id: 'weighted-dips',
    name: 'Dips',
    shortHint: 'Chest & tricep bar dips',
    muscle: 'CHEST & TRICEPS',
    equipment: 'Dip Bars / Bench',
    locations: ['garage', 'home', 'gym', 'outdoor'],
    tier: 'pro',
    figure: 'dip',
    isBodyweight: true,
    defaultBwPercent: 95,
    defaultWeight: 0,
    defaultReps: 10,
    defaultRest: 90,
  },
  {
    id: 'close-grip-bench',
    name: 'Close-Grip Bench',
    shortHint: 'Heavy tricep-focused bench',
    muscle: 'CHEST & TRICEPS',
    equipment: 'Barbell',
    locations: ['garage', 'gym'],
    tier: 'pro',
    figure: 'bench',
    defaultWeight: 105,
    defaultReps: 8,
    defaultRest: 90,
  },
  {
    id: 'db-chest-fly',
    name: 'Chest Fly',
    shortHint: 'Dumbbell or cable chest fly',
    muscle: 'CHEST & TRICEPS',
    equipment: 'Dumbbells / Cable',
    locations: ['garage', 'home', 'gym'],
    tier: 'pro',
    figure: 'bench',
    defaultWeight: 30,
    defaultReps: 12,
    defaultRest: 90,
  },
  {
    id: 'tricep-pushdown',
    name: 'Cable Tricep Pushdown',
    shortHint: 'Cable stack pressdown',
    muscle: 'CHEST & TRICEPS',
    equipment: 'Cable Machine',
    locations: ['gym'],
    tier: 'pro',
    figure: 'cable',
    defaultWeight: 50,
    defaultReps: 12,
    defaultRest: 90,
  },

  // ================= BACK (4 Essentials + 4 Pro = 8) =================
  {
    id: 'pull-ups',
    name: 'Pull-Ups',
    shortHint: 'Bar pull-ups or chin-ups',
    muscle: 'BACK',
    equipment: 'Pull-Up Bar',
    locations: ['garage', 'home', 'gym', 'outdoor'],
    tier: 'essentials',
    figure: 'pullup',
    isBodyweight: true,
    defaultBwPercent: 100,
    defaultWeight: 0,
    defaultReps: 8,
    defaultRest: 90,
  },
  {
    id: 'deadlift',
    name: 'Deadlift',
    shortHint: 'Floor pull — full back & power',
    muscle: 'BACK',
    equipment: 'Barbell',
    locations: ['garage', 'home', 'gym', 'outdoor'],
    tier: 'essentials',
    figure: 'deadlift',
    defaultWeight: 185,
    defaultReps: 6,
    defaultRest: 90,
  },
  {
    id: 'barbell-row',
    name: 'Barbell Row',
    shortHint: 'Bent-over barbell row',
    muscle: 'BACK',
    equipment: 'Barbell',
    locations: ['garage', 'home', 'gym', 'outdoor'],
    tier: 'essentials',
    figure: 'row',
    defaultWeight: 115,
    defaultReps: 10,
    defaultRest: 90,
  },
  {
    id: 'single-arm-db-row',
    name: 'Dumbbell Row',
    shortHint: 'One-arm bench or bent row',
    muscle: 'BACK',
    equipment: 'Dumbbells',
    locations: ['garage', 'home', 'gym', 'outdoor'],
    tier: 'essentials',
    figure: 'row',
    defaultWeight: 45,
    defaultReps: 10,
    defaultRest: 90,
  },
  // Pro (+4)
  {
    id: 'chin-ups',
    name: 'Chin-Ups (Underhand)',
    shortHint: 'Underhand grip lats & biceps',
    muscle: 'BACK',
    equipment: 'Pull-Up Bar',
    locations: ['garage', 'home', 'gym', 'outdoor'],
    tier: 'pro',
    figure: 'pullup',
    isBodyweight: true,
    defaultBwPercent: 100,
    defaultWeight: 0,
    defaultReps: 8,
    defaultRest: 90,
  },
  {
    id: 't-bar-row',
    name: 'Landmine / T-Bar Row',
    shortHint: 'Heavy mid-back thickness',
    muscle: 'BACK',
    equipment: 'Barbell',
    locations: ['garage', 'gym'],
    tier: 'pro',
    figure: 'row',
    defaultWeight: 115,
    defaultReps: 10,
    defaultRest: 90,
  },
  {
    id: 'lat-pulldown',
    name: 'Lat Pulldown',
    shortHint: 'Wide-grip cable pulldown',
    muscle: 'BACK',
    equipment: 'Cable Machine',
    locations: ['gym'],
    tier: 'pro',
    figure: 'cable',
    defaultWeight: 110,
    defaultReps: 10,
    defaultRest: 90,
  },
  {
    id: 'seated-cable-row',
    name: 'Seated Cable Row',
    shortHint: 'Horizontal cable pull',
    muscle: 'BACK',
    equipment: 'Cable Machine',
    locations: ['gym'],
    tier: 'pro',
    figure: 'cable',
    defaultWeight: 110,
    defaultReps: 10,
    defaultRest: 90,
  },

  // ================= SHOULDERS (4 Essentials + 4 Pro = 8) =================
  {
    id: 'overhead-press',
    name: 'Military Press',
    shortHint: 'Strict standing overhead press',
    muscle: 'SHOULDERS',
    equipment: 'Barbell',
    locations: ['garage', 'home', 'gym', 'outdoor'],
    tier: 'essentials',
    figure: 'press',
    defaultWeight: 75,
    defaultReps: 8,
    defaultRest: 90,
  },
  {
    id: 'push-press',
    name: 'Push Press',
    shortHint: 'Explosive leg-drive overhead press',
    muscle: 'SHOULDERS',
    equipment: 'Barbell',
    locations: ['garage', 'home', 'gym', 'outdoor'],
    tier: 'essentials',
    figure: 'pushpress',
    defaultWeight: 95,
    defaultReps: 6,
    defaultRest: 90,
  },
  {
    id: 'lateral-raise',
    name: 'Lateral Raises',
    shortHint: 'Side shoulder raises',
    muscle: 'SHOULDERS',
    equipment: 'Dumbbells',
    locations: ['garage', 'home', 'gym', 'outdoor'],
    tier: 'essentials',
    figure: 'press',
    defaultWeight: 20,
    defaultReps: 12,
    defaultRest: 90,
  },
  {
    id: 'barbell-shrugs',
    name: 'Shrugs',
    shortHint: 'Barbell or dumbbell trap shrugs',
    muscle: 'SHOULDERS',
    equipment: 'Barbell / DB',
    locations: ['garage', 'home', 'gym', 'outdoor'],
    tier: 'essentials',
    figure: 'deadlift',
    defaultWeight: 135,
    defaultReps: 12,
    defaultRest: 90,
  },
  // Pro (+4)
  {
    id: 'arnold-press',
    name: 'Arnold Press',
    shortHint: 'Rotating dumbbell shoulder press',
    muscle: 'SHOULDERS',
    equipment: 'Dumbbells',
    locations: ['garage', 'home', 'gym'],
    tier: 'pro',
    figure: 'press',
    defaultWeight: 35,
    defaultReps: 10,
    defaultRest: 90,
  },
  {
    id: 'rear-delt-fly',
    name: 'Rear Delt Fly',
    shortHint: 'Bent-over rear shoulder fly',
    muscle: 'SHOULDERS',
    equipment: 'Dumbbells',
    locations: ['garage', 'home', 'gym'],
    tier: 'pro',
    figure: 'row',
    defaultWeight: 15,
    defaultReps: 15,
    defaultRest: 90,
  },
  {
    id: 'upright-row',
    name: 'Upright Row',
    shortHint: 'Traps & side delts pull',
    muscle: 'SHOULDERS',
    equipment: 'Barbell / DB',
    locations: ['garage', 'gym'],
    tier: 'pro',
    figure: 'row',
    defaultWeight: 65,
    defaultReps: 10,
    defaultRest: 90,
  },
  {
    id: 'face-pulls',
    name: 'Rope Face Pulls',
    shortHint: 'Rear delt & posture cable pull',
    muscle: 'SHOULDERS',
    equipment: 'Cable Machine',
    locations: ['gym'],
    tier: 'pro',
    figure: 'cable',
    defaultWeight: 40,
    defaultReps: 15,
    defaultRest: 90,
  },

  // ================= BICEPS & FOREARMS (4 Essentials + 4 Pro = 8) =================
  {
    id: 'bicep-curl',
    name: 'Bicep Curls',
    shortHint: 'Barbell or dumbbell curls',
    muscle: 'BICEPS & FOREARMS',
    equipment: 'Dumbbells / Bar',
    locations: ['garage', 'home', 'gym', 'outdoor'],
    tier: 'essentials',
    figure: 'curl',
    defaultWeight: 50,
    defaultReps: 10,
    defaultRest: 90,
  },
  {
    id: 'hammer-curl',
    name: 'Hammer Curls',
    shortHint: 'Neutral-grip biceps & forearms',
    muscle: 'BICEPS & FOREARMS',
    equipment: 'Dumbbells',
    locations: ['garage', 'home', 'gym', 'outdoor'],
    tier: 'essentials',
    figure: 'curl',
    defaultWeight: 30,
    defaultReps: 12,
    defaultRest: 90,
  },
  {
    id: 'forearm-curl',
    name: 'Forearm Curls',
    shortHint: 'Wrist curls for grip & forearms',
    muscle: 'BICEPS & FOREARMS',
    equipment: 'Barbell / DB',
    locations: ['garage', 'home', 'gym', 'outdoor'],
    tier: 'essentials',
    figure: 'forearm',
    defaultWeight: 35,
    defaultReps: 15,
    defaultRest: 90,
  },
  {
    id: 'reverse-curl',
    name: 'Reverse Curls',
    shortHint: 'Overhand forearm & arm curls',
    muscle: 'BICEPS & FOREARMS',
    equipment: 'Barbell / DB',
    locations: ['garage', 'home', 'gym', 'outdoor'],
    tier: 'essentials',
    figure: 'curl',
    defaultWeight: 45,
    defaultReps: 12,
    defaultRest: 90,
  },
  // Pro (+4)
  {
    id: 'preacher-curl',
    name: 'Preacher Curl',
    shortHint: 'Strict isolated bicep curl',
    muscle: 'BICEPS & FOREARMS',
    equipment: 'EZ-Bar / DB',
    locations: ['garage', 'gym'],
    tier: 'pro',
    figure: 'curl',
    defaultWeight: 45,
    defaultReps: 10,
    defaultRest: 90,
  },
  {
    id: 'concentration-curl',
    name: 'Concentration Curl',
    shortHint: 'Seated single-arm bicep peak',
    muscle: 'BICEPS & FOREARMS',
    equipment: 'Dumbbells',
    locations: ['garage', 'home', 'gym'],
    tier: 'pro',
    figure: 'curl',
    defaultWeight: 25,
    defaultReps: 12,
    defaultRest: 90,
  },
  {
    id: 'cable-curl',
    name: 'Cable Bicep Curl',
    shortHint: 'Constant-tension cable curl',
    muscle: 'BICEPS & FOREARMS',
    equipment: 'Cable Machine',
    locations: ['gym'],
    tier: 'pro',
    figure: 'cable',
    defaultWeight: 50,
    defaultReps: 12,
    defaultRest: 90,
  },
  {
    id: 'farmers-carry',
    name: "Farmer's Carry",
    shortHint: 'Heavy grip & forearm walk',
    muscle: 'BICEPS & FOREARMS',
    equipment: 'Dumbbells / KB',
    locations: ['garage', 'home', 'gym', 'outdoor'],
    tier: 'pro',
    figure: 'walk',
    defaultWeight: 60,
    defaultReps: 40,
    defaultRest: 90,
  },

  // ================= LEGS (4 Essentials + 4 Pro = 8) =================
  {
    id: 'back-squat',
    name: 'Squats',
    shortHint: 'Barbell, dumbbell or air squats (BW + extra)',
    muscle: 'LEGS',
    equipment: 'Bodyweight / Bar',
    locations: ['garage', 'home', 'gym', 'outdoor'],
    tier: 'essentials',
    figure: 'squat',
    isBodyweight: true,
    defaultBwPercent: 85,
    defaultWeight: 0,
    defaultReps: 10,
    defaultRest: 90,
  },
  {
    id: 'walking-lunges',
    name: 'Lunges',
    shortHint: 'Single-leg quad & glute (BW + extra)',
    muscle: 'LEGS',
    equipment: 'Bodyweight / DB',
    locations: ['garage', 'home', 'gym', 'outdoor'],
    tier: 'essentials',
    figure: 'lunge',
    isBodyweight: true,
    defaultBwPercent: 85,
    defaultWeight: 0,
    defaultReps: 12,
    defaultRest: 90,
  },
  {
    id: 'step-ups',
    name: 'Step-Ups',
    shortHint: 'Bench or box step-ups (BW + extra)',
    muscle: 'LEGS',
    equipment: 'Bench / Box',
    locations: ['garage', 'home', 'gym', 'outdoor'],
    tier: 'essentials',
    figure: 'stairs',
    isBodyweight: true,
    defaultBwPercent: 100,
    defaultWeight: 0,
    defaultReps: 12,
    defaultRest: 90,
  },
  {
    id: 'calf-raise',
    name: 'Toe Lifts',
    shortHint: 'Standing calf raises (BW + extra)',
    muscle: 'LEGS',
    equipment: 'Bodyweight / Bar',
    locations: ['garage', 'home', 'gym', 'outdoor'],
    tier: 'essentials',
    figure: 'toelift',
    isBodyweight: true,
    defaultBwPercent: 100,
    defaultWeight: 0,
    defaultReps: 15,
    defaultRest: 90,
  },
  // Pro (+4)
  {
    id: 'romanian-deadlift',
    name: 'Romanian Deadlift',
    shortHint: 'Hamstrings & glutes hip hinge',
    muscle: 'LEGS',
    equipment: 'Barbell',
    locations: ['garage', 'gym'],
    tier: 'pro',
    figure: 'deadlift',
    defaultWeight: 135,
    defaultReps: 10,
    defaultRest: 90,
  },
  {
    id: 'bulgarian-split-squat',
    name: 'Bulgarian Split Squat',
    shortHint: 'Rear-foot elevated quad (BW + extra)',
    muscle: 'LEGS',
    equipment: 'Bodyweight / DB',
    locations: ['garage', 'home', 'gym'],
    tier: 'pro',
    figure: 'lunge',
    isBodyweight: true,
    defaultBwPercent: 80,
    defaultWeight: 0,
    defaultReps: 10,
    defaultRest: 90,
  },
  {
    id: 'hip-thrust',
    name: 'Barbell Hip Thrust',
    shortHint: 'Glute bridge drive',
    muscle: 'LEGS',
    equipment: 'Barbell / Bench',
    locations: ['garage', 'gym'],
    tier: 'pro',
    figure: 'bench',
    defaultWeight: 135,
    defaultReps: 10,
    defaultRest: 90,
  },
  {
    id: 'leg-press',
    name: '45° Leg Press',
    shortHint: 'Plate-loaded quad sled',
    muscle: 'LEGS',
    equipment: 'Machine',
    locations: ['gym'],
    tier: 'pro',
    figure: 'machine',
    defaultWeight: 220,
    defaultReps: 10,
    defaultRest: 90,
  },

  // ================= CORE & ABS (4 Essentials + 4 Pro = 8) =================
  {
    id: 'sit-ups',
    name: 'Sit-Ups',
    shortHint: 'Classic full floor sit-ups',
    muscle: 'CORE',
    equipment: 'Bodyweight',
    locations: ['garage', 'home', 'gym', 'outdoor'],
    tier: 'essentials',
    figure: 'situp',
    isBodyweight: true,
    defaultBwPercent: 40,
    defaultWeight: 0,
    defaultReps: 20,
    defaultRest: 90,
  },
  {
    id: 'crunches',
    name: 'Crunches',
    shortHint: 'Floor ab crunches',
    muscle: 'CORE',
    equipment: 'Bodyweight',
    locations: ['garage', 'home', 'gym', 'outdoor'],
    tier: 'essentials',
    figure: 'crunch',
    isBodyweight: true,
    defaultBwPercent: 32,
    defaultWeight: 0,
    defaultReps: 20,
    defaultRest: 90,
  },
  {
    id: 'plank-hold',
    name: 'Plank',
    shortHint: 'Core hold (seconds)',
    muscle: 'CORE',
    equipment: 'Bodyweight',
    locations: ['garage', 'home', 'gym', 'outdoor'],
    tier: 'essentials',
    figure: 'plank',
    isBodyweight: true,
    defaultBwPercent: 55,
    defaultWeight: 0,
    defaultReps: 60,
    defaultRest: 90,
  },
  {
    id: 'hanging-leg-raise',
    name: 'Leg Raises',
    shortHint: 'Floor or pull-up bar leg raises',
    muscle: 'CORE',
    equipment: 'Bodyweight / Bar',
    locations: ['garage', 'home', 'gym', 'outdoor'],
    tier: 'essentials',
    figure: 'pullup',
    isBodyweight: true,
    defaultBwPercent: 35,
    defaultWeight: 0,
    defaultReps: 12,
    defaultRest: 90,
  },
  // Pro (+4)
  {
    id: 'ab-wheel',
    name: 'Ab Wheel Rollout',
    shortHint: 'Deep core anti-extension',
    muscle: 'CORE',
    equipment: 'Ab Wheel',
    locations: ['garage', 'home', 'gym'],
    tier: 'pro',
    figure: 'plank',
    isBodyweight: true,
    defaultBwPercent: 60,
    defaultWeight: 0,
    defaultReps: 12,
    defaultRest: 90,
  },
  {
    id: 'russian-twist',
    name: 'Russian Twists',
    shortHint: 'Oblique rotational twists',
    muscle: 'CORE',
    equipment: 'Bodyweight / Plate',
    locations: ['garage', 'home', 'gym', 'outdoor'],
    tier: 'pro',
    figure: 'situp',
    isBodyweight: true,
    defaultBwPercent: 30,
    defaultWeight: 15,
    defaultReps: 20,
    defaultRest: 90,
  },
  {
    id: 'mountain-climbers',
    name: 'Mountain Climbers',
    shortHint: 'Fast core & cardio knee drives',
    muscle: 'CORE',
    equipment: 'Bodyweight',
    locations: ['garage', 'home', 'gym', 'outdoor'],
    tier: 'pro',
    figure: 'plank',
    isBodyweight: true,
    defaultBwPercent: 50,
    defaultWeight: 0,
    defaultReps: 30,
    defaultRest: 90,
  },
  {
    id: 'cable-crunch',
    name: 'Kneeling Cable Crunch',
    shortHint: 'Weighted cable ab flexion',
    muscle: 'CORE',
    equipment: 'Cable Machine',
    locations: ['gym'],
    tier: 'pro',
    figure: 'cable',
    defaultWeight: 60,
    defaultReps: 15,
    defaultRest: 90,
  },

  // ================= CARDIO (4 Essentials + 4 Pro = 8) =================
  {
    id: 'outdoor-run',
    name: 'Run',
    shortHint: 'Outdoor or treadmill miles',
    muscle: 'CARDIO',
    equipment: 'Running',
    locations: ['garage', 'home', 'gym', 'outdoor'],
    tier: 'essentials',
    figure: 'run',
    trackingMode: 'distance_time',
    defaultWeight: 3,
    defaultReps: 28,
    defaultRest: 90,
  },
  {
    id: 'power-walk',
    name: 'Walk',
    shortHint: 'Brisk or incline walk',
    muscle: 'CARDIO',
    equipment: 'Walking',
    locations: ['garage', 'home', 'gym', 'outdoor'],
    tier: 'essentials',
    figure: 'walk',
    trackingMode: 'distance_time',
    defaultWeight: 2,
    defaultReps: 30,
    defaultRest: 90,
  },
  {
    id: 'elliptical',
    name: 'Elliptical',
    shortHint: 'Low-impact cross-trainer',
    muscle: 'CARDIO',
    equipment: 'Cardio Machine',
    locations: ['garage', 'home', 'gym', 'outdoor'],
    tier: 'essentials',
    figure: 'elliptical',
    trackingMode: 'distance_time',
    defaultWeight: 2,
    defaultReps: 25,
    defaultRest: 90,
  },
  {
    id: 'stairs',
    name: 'Stairs',
    shortHint: 'Stair climber or stadium steps',
    muscle: 'CARDIO',
    equipment: 'Stairs / Climber',
    locations: ['garage', 'home', 'gym', 'outdoor'],
    tier: 'essentials',
    figure: 'stairs',
    trackingMode: 'distance_time',
    defaultWeight: 1,
    defaultReps: 15,
    defaultRest: 90,
  },
  // Pro (+4)
  {
    id: 'sprint-intervals',
    name: 'Sprint Intervals',
    shortHint: 'All-out speed repeats',
    muscle: 'CARDIO',
    equipment: 'Running',
    locations: ['garage', 'home', 'gym', 'outdoor'],
    tier: 'pro',
    figure: 'run',
    trackingMode: 'distance_time',
    defaultWeight: 1,
    defaultReps: 15,
    defaultRest: 90,
  },
  {
    id: 'spin-bike',
    name: 'Bike / Spin',
    shortHint: 'Road, assault, or spin bike',
    muscle: 'CARDIO',
    equipment: 'Bike',
    locations: ['garage', 'home', 'gym', 'outdoor'],
    tier: 'pro',
    figure: 'elliptical',
    trackingMode: 'distance_time',
    defaultWeight: 8,
    defaultReps: 30,
    defaultRest: 90,
  },
  {
    id: 'rowing-machine',
    name: 'Rowing Machine',
    shortHint: 'Full-body erg conditioning',
    muscle: 'CARDIO',
    equipment: 'Rower',
    locations: ['garage', 'gym'],
    tier: 'pro',
    figure: 'row',
    trackingMode: 'distance_time',
    defaultWeight: 2,
    defaultReps: 20,
    defaultRest: 90,
  },
  {
    id: 'jump-rope',
    name: 'Jump Rope',
    shortHint: 'Fast-footwork cardio intervals',
    muscle: 'CARDIO',
    equipment: 'Jump Rope',
    locations: ['garage', 'home', 'gym', 'outdoor'],
    tier: 'pro',
    figure: 'toelift',
    trackingMode: 'distance_time',
    defaultWeight: 1,
    defaultReps: 12,
    defaultRest: 90,
  },
];

export const STARTER_ROUTINES: WorkoutRoutine[] = [
  {
    id: 'routine-day-1-upper',
    name: 'DAY 1 // GARAGE PUSH & ARMS',
    subtitle: 'Bench, Military Press, Curls & Forearms',
    tag: 'STRENGTH',
    accent: 'volt',
    createdAt: '2026-12-01T12:00:00.000Z',
    exercises: [
      {
        id: 're-bench',
        exerciseId: 'bench-press',
        restSeconds: 90,
        sets: [
          { weight: 120, reps: 10 },
          { weight: 120, reps: 10 },
          { weight: 120, reps: 10 },
        ],
      },
      {
        id: 're-mil',
        exerciseId: 'overhead-press',
        restSeconds: 90,
        sets: [
          { weight: 75, reps: 8 },
          { weight: 75, reps: 8 },
          { weight: 75, reps: 8 },
        ],
      },
      {
        id: 're-curl',
        exerciseId: 'bicep-curl',
        restSeconds: 90,
        sets: [
          { weight: 50, reps: 10 },
          { weight: 50, reps: 10 },
          { weight: 50, reps: 10 },
        ],
      },
      {
        id: 're-forearm',
        exerciseId: 'forearm-curl',
        restSeconds: 90,
        sets: [
          { weight: 35, reps: 15 },
          { weight: 35, reps: 15 },
          { weight: 35, reps: 15 },
        ],
      },
    ],
  },
  {
    id: 'routine-day-2-pull',
    name: 'DAY 2 // PULL, CORE & DEADLIFT',
    subtitle: 'Deadlift, Pull-Ups, Push Press & Sit-Ups',
    tag: 'POWER',
    accent: 'chalk',
    createdAt: '2026-12-01T12:05:00.000Z',
    exercises: [
      {
        id: 're-dl',
        exerciseId: 'deadlift',
        restSeconds: 90,
        sets: [
          { weight: 185, reps: 6 },
          { weight: 185, reps: 6 },
          { weight: 185, reps: 6 },
        ],
      },
      {
        id: 're-pullups',
        exerciseId: 'pull-ups',
        restSeconds: 90,
        bwPercent: 100,
        sets: [
          { weight: 0, reps: 8 },
          { weight: 0, reps: 8 },
          { weight: 0, reps: 8 },
        ],
      },
      {
        id: 're-pushpress',
        exerciseId: 'push-press',
        restSeconds: 90,
        sets: [
          { weight: 95, reps: 6 },
          { weight: 95, reps: 6 },
          { weight: 95, reps: 6 },
        ],
      },
      {
        id: 're-situps',
        exerciseId: 'sit-ups',
        restSeconds: 90,
        bwPercent: 40,
        sets: [
          { weight: 0, reps: 20 },
          { weight: 0, reps: 20 },
          { weight: 0, reps: 20 },
        ],
      },
    ],
  },
  {
    id: 'routine-day-3-legs',
    name: 'DAY 3 // LEG DAY',
    subtitle: 'Squats, Lunges, Toe Lifts & Crunches',
    tag: 'STRENGTH',
    accent: 'crimson',
    createdAt: '2026-12-01T12:10:00.000Z',
    exercises: [
      {
        id: 're-squat',
        exerciseId: 'back-squat',
        restSeconds: 90,
        sets: [
          { weight: 135, reps: 8 },
          { weight: 135, reps: 8 },
          { weight: 135, reps: 8 },
        ],
      },
      {
        id: 're-lunge',
        exerciseId: 'walking-lunges',
        restSeconds: 90,
        bwPercent: 85,
        sets: [
          { weight: 0, reps: 12 },
          { weight: 0, reps: 12 },
          { weight: 0, reps: 12 },
        ],
      },
      {
        id: 're-toelift',
        exerciseId: 'calf-raise',
        restSeconds: 90,
        bwPercent: 100,
        sets: [
          { weight: 0, reps: 15 },
          { weight: 0, reps: 15 },
          { weight: 0, reps: 15 },
        ],
      },
      {
        id: 're-crunch-2',
        exerciseId: 'crunches',
        restSeconds: 90,
        bwPercent: 32,
        sets: [
          { weight: 0, reps: 20 },
          { weight: 0, reps: 20 },
          { weight: 0, reps: 20 },
        ],
      },
    ],
  },
  {
    id: 'routine-day-4-run',
    name: 'DAY 4 // CARDIO & CORE',
    subtitle: 'Run + Sit-Ups finisher',
    tag: 'RUN / CARDIO',
    accent: 'crimson',
    createdAt: '2026-12-01T12:15:00.000Z',
    exercises: [
      {
        id: 're-run',
        exerciseId: 'outdoor-run',
        restSeconds: 90,
        sets: [{ weight: 3, reps: 28 }],
      },
      {
        id: 're-run-crunch',
        exerciseId: 'sit-ups',
        restSeconds: 90,
        bwPercent: 40,
        sets: [
          { weight: 0, reps: 25 },
          { weight: 0, reps: 25 },
        ],
      },
    ],
  },
];

/**
 * Science-backed Net Active Calories (extra calories burned BECAUSE of the workout,
 * excluding the 1.0 MET resting metabolism you burn just living/sitting).
 * Based on ACSM Compendium of Physical Activities:
 *   Active kcal = (MET - 1.0) × bodyWeight_kg × hours
 * Adjusted smoothly for exercise effort ratings (Easy / Medium / Challenging),
 * set density (sets/hr), logged running distance (0.95 kcal/kg/km net), and optional sex context.
 */
export function estimateSessionCalories(params: {
  durationSeconds: number;
  tag: WorkoutRoutine['tag'];
  totalVolume?: number;
  totalSets?: number;
  bodyWeight: number;
  unit: 'lbs' | 'kg';
  gender?: GenderOption;
  cardioMinutes?: number;
  exercises?: LoggedExercise[];
}): number {
  const rawBw = params.bodyWeight > 0 ? params.bodyWeight : params.unit === 'kg' ? 82 : 180;
  const kg =
    params.unit === 'kg'
      ? Math.max(40, rawBw)
      : Math.max(40, rawBw * 0.453592);
  const hours = Math.max(params.durationSeconds, 60) / 3600;
  const sexFactor = params.gender === 'female' ? 0.93 : 1.0;

  // Distance-based net running physics (~0.95 net kcal/kg/km ≈ 0.63 net kcal/lb/mile)
  const loggedExercises = params.exercises ?? [];
  const cardioDistRaw = loggedExercises
    .filter((ex) => ex.trackingMode === 'distance_time' && !ex.skipped)
    .reduce(
      (sum, ex) => sum + ex.sets.filter((s) => s.completed).reduce((d, s) => d + (s.weight || 0), 0),
      0
    );

  if (params.tag === 'RUN / CARDIO' && cardioDistRaw > 0) {
    const distKm = params.unit === 'kg' ? cardioDistRaw : cardioDistRaw * 1.60934;
    return Math.max(20, Math.round(distKm * kg * 0.95 * sexFactor));
  }

  // Gross Compendium MET baselines (resting BMR = 1.0 MET is subtracted below)
  const grossMetByTag: Record<WorkoutRoutine['tag'], number> = {
    STRENGTH: 4.5, // barbell/compound lifting with ~90s rest intervals
    HYPERTROPHY: 4.8, // moderate-rest higher-rep lifting
    POWER: 4.2, // heavy low-rep sets with longer rests
    METCON: 6.8, // circuit / metabolic conditioning
    'RUN / CARDIO': 8.5, // steady-state cardio when distance isn't logged
    'GROUP CLASS': 6.8, // average instructor-led studio class
  };

  let grossMet = grossMetByTag[params.tag] ?? 4.5;

  // Adjust MET realistically from user's logged Easy / Medium / Challenging ratings
  const rated = loggedExercises.filter((ex) => !ex.skipped && ex.effort);
  if (rated.length > 0) {
    const avgOffset =
      rated.reduce((sum, ex) => {
        if (ex.effort === 'easy') return sum - 0.65;
        if (ex.effort === 'challenging') return sum + 0.75;
        return sum;
      }, 0) / rated.length;
    grossMet += avgOffset;
  }

  // Subtle work-density adjustment for lifting sessions (sets per hour vs 18 sets/hr baseline)
  const completedSets =
    params.totalSets ??
    loggedExercises.reduce((sum, ex) => sum + ex.sets.filter((s) => s.completed).length, 0);
  if (params.tag !== 'RUN / CARDIO' && params.tag !== 'GROUP CLASS' && completedSets > 0) {
    const setsPerHour = completedSets / Math.max(0.15, hours);
    const densityDelta = Math.max(-0.55, Math.min(0.55, (setsPerHour - 18) * 0.035));
    grossMet += densityDelta;
  }

  // Subtract 1.0 MET resting baseline so we ONLY count extra active calories from the workout!
  const netMet = Math.max(1.5, grossMet - 1.0);
  const liftingActiveKcal = netMet * kg * hours * sexFactor;

  // If mixed workout also included logged cardio distance, add net cardio distance burn
  const extraCardioKcal =
    params.tag !== 'RUN / CARDIO' && cardioDistRaw > 0
      ? (params.unit === 'kg' ? cardioDistRaw : cardioDistRaw * 1.60934) * kg * 0.95 * sexFactor
      : 0;

  return Math.max(15, Math.round(liftingActiveKcal + extraCardioKcal));
}

/**
 * Returns honest Net Active Calories for any session (auto-upgrading older pre-net_v2 saved sessions
 * so past workouts immediately reflect accurate extra-calories-burned too!).
 */
export function getSessionActiveCalories(
  session: WorkoutSession,
  settings: Pick<AppSettings, 'bodyWeight' | 'unit' | 'gender'>
): number {
  if (session.caloriesModel === 'net_v2' && typeof session.estimatedCalories === 'number') {
    return session.estimatedCalories;
  }
  if (session.groupClass) {
    // Convert legacy gross group-class kcal to net active kcal (subtract ~1.0 MET resting BMR)
    const rawBw = settings.bodyWeight > 0 ? settings.bodyWeight : settings.unit === 'kg' ? 73 : 160;
    const kg = settings.unit === 'kg' ? rawBw : rawBw * 0.453592;
    const bmrKcal = kg * (session.groupClass.durationMinutes / 60);
    const gross = session.estimatedCalories ?? Math.round(session.groupClass.durationMinutes * 7);
    return Math.max(15, Math.round(gross - bmrKcal));
  }
  return estimateSessionCalories({
    durationSeconds: session.durationSeconds,
    tag: session.tag,
    totalVolume: session.totalVolume,
    totalSets: session.totalSets,
    bodyWeight: settings.bodyWeight,
    unit: settings.unit,
    gender: settings.gender,
    exercises: session.exercises,
  });
}

export function buildDemoSessions(): WorkoutSession[] {
  const now = Date.now();
  const day = 24 * 60 * 60 * 1000;

  return [
    {
      id: 'demo-session-1',
      routineId: 'routine-day-1-upper',
      routineName: 'DAY 1 // GARAGE PUSH & ARMS',
      tag: 'STRENGTH',
      startedAt: new Date(now - 9 * day).toISOString(),
      completedAt: new Date(now - 9 * day + 38 * 60 * 1000).toISOString(),
      durationSeconds: 38 * 60,
      totalVolume: 7605,
      totalReps: 127,
      totalSets: 12,
      estimatedCalories: 365,
      prs: [],
      exercises: [
        {
          id: 'd1-e1',
          exerciseId: 'bench-press',
          exerciseName: 'Bench Press',
          muscle: 'CHEST & TRICEPS',
          figure: 'bench',
          restSeconds: 90,
          sets: [
            { id: 'd1-s1', weight: 115, reps: 10, completed: true },
            { id: 'd1-s2', weight: 115, reps: 10, completed: true },
            { id: 'd1-s3', weight: 115, reps: 8, completed: true },
          ],
        },
        {
          id: 'd1-e2',
          exerciseId: 'overhead-press',
          exerciseName: 'Military Press',
          muscle: 'SHOULDERS',
          figure: 'press',
          restSeconds: 90,
          sets: [
            { id: 'd1-s4', weight: 70, reps: 8, completed: true },
            { id: 'd1-s5', weight: 70, reps: 8, completed: true },
            { id: 'd1-s6', weight: 70, reps: 8, completed: true },
          ],
        },
        {
          id: 'd1-e3',
          exerciseId: 'bicep-curl',
          exerciseName: 'Bicep Curls',
          muscle: 'BICEPS & FOREARMS',
          figure: 'curl',
          restSeconds: 90,
          sets: [
            { id: 'd1-s7', weight: 45, reps: 10, completed: true },
            { id: 'd1-s8', weight: 45, reps: 10, completed: true },
            { id: 'd1-s9', weight: 45, reps: 10, completed: true },
          ],
        },
        {
          id: 'd1-e4',
          exerciseId: 'forearm-curl',
          exerciseName: 'Forearm Curls',
          muscle: 'BICEPS & FOREARMS',
          figure: 'forearm',
          restSeconds: 90,
          sets: [
            { id: 'd1-s10', weight: 30, reps: 15, completed: true },
            { id: 'd1-s11', weight: 30, reps: 15, completed: true },
            { id: 'd1-s12', weight: 30, reps: 15, completed: true },
          ],
        },
      ],
    },
    {
      id: 'demo-session-2',
      routineId: 'routine-day-4-run',
      routineName: 'DAY 4 // CARDIO & CORE',
      tag: 'RUN / CARDIO',
      startedAt: new Date(now - 3 * day).toISOString(),
      completedAt: new Date(now - 3 * day + 32 * 60 * 1000).toISOString(),
      durationSeconds: 32 * 60,
      totalVolume: 0,
      totalReps: 78,
      totalSets: 3,
      estimatedCalories: 445,
      prs: [],
      exercises: [
        {
          id: 'd2-e1',
          exerciseId: 'outdoor-run',
          exerciseName: 'Run',
          muscle: 'CARDIO',
          figure: 'run',
          trackingMode: 'distance_time',
          restSeconds: 90,
          sets: [{ id: 'd2-s1', weight: 3.1, reps: 27, completed: true }],
        },
        {
          id: 'd2-e2',
          exerciseId: 'sit-ups',
          exerciseName: 'Sit-Ups',
          muscle: 'CORE',
          figure: 'situp',
          restSeconds: 90,
          sets: [
            { id: 'd2-s2', weight: 0, reps: 25, completed: true },
            { id: 'd2-s3', weight: 0, reps: 26, completed: true },
          ],
        },
      ],
    },
    {
      id: 'demo-session-3',
      routineId: 'routine-day-1-upper',
      routineName: 'DAY 1 // GARAGE PUSH & ARMS',
      tag: 'STRENGTH',
      startedAt: new Date(now - 1 * day).toISOString(),
      completedAt: new Date(now - 1 * day + 39 * 60 * 1000).toISOString(),
      durationSeconds: 39 * 60,
      totalVolume: 8475,
      totalReps: 129,
      totalSets: 12,
      estimatedCalories: 390,
      prs: [
        {
          exerciseId: 'bench-press',
          exerciseName: 'Bench Press',
          kind: 'VOLUME',
          value: 3600,
          previousBest: 3220,
        },
      ],
      exercises: [
        {
          id: 'd3-e1',
          exerciseId: 'bench-press',
          exerciseName: 'Bench Press',
          muscle: 'CHEST & TRICEPS',
          figure: 'bench',
          restSeconds: 90,
          sets: [
            { id: 'd3-s1', weight: 120, reps: 10, completed: true },
            { id: 'd3-s2', weight: 120, reps: 10, completed: true },
            { id: 'd3-s3', weight: 120, reps: 10, completed: true },
          ],
        },
        {
          id: 'd3-e2',
          exerciseId: 'overhead-press',
          exerciseName: 'Military Press',
          muscle: 'SHOULDERS',
          figure: 'press',
          restSeconds: 90,
          sets: [
            { id: 'd3-s4', weight: 75, reps: 8, completed: true },
            { id: 'd3-s5', weight: 75, reps: 8, completed: true },
            { id: 'd3-s6', weight: 75, reps: 8, completed: true },
          ],
        },
        {
          id: 'd3-e3',
          exerciseId: 'bicep-curl',
          exerciseName: 'Bicep Curls',
          muscle: 'BICEPS & FOREARMS',
          figure: 'curl',
          restSeconds: 90,
          sets: [
            { id: 'd3-s7', weight: 50, reps: 10, completed: true },
            { id: 'd3-s8', weight: 50, reps: 10, completed: true },
            { id: 'd3-s9', weight: 50, reps: 10, completed: true },
          ],
        },
        {
          id: 'd3-e4',
          exerciseId: 'forearm-curl',
          exerciseName: 'Forearm Curls',
          muscle: 'BICEPS & FOREARMS',
          figure: 'forearm',
          restSeconds: 90,
          sets: [
            { id: 'd3-s10', weight: 35, reps: 15, completed: true },
            { id: 'd3-s11', weight: 35, reps: 15, completed: true },
            { id: 'd3-s12', weight: 35, reps: 15, completed: true },
          ],
        },
      ],
    },
  ];
}
