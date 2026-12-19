import type { AccentThemeId } from './lib/theme';

export type MuscleGroup =
  | 'CHEST & TRICEPS'
  | 'BACK'
  | 'SHOULDERS'
  | 'BICEPS & FOREARMS'
  | 'LEGS'
  | 'CORE'
  | 'CARDIO';

export type RoutineTag =
  | 'STRENGTH'
  | 'HYPERTROPHY'
  | 'POWER'
  | 'METCON'
  | 'RUN / CARDIO'
  | 'GROUP CLASS';

export type WeightUnit = 'lbs' | 'kg';

export type WorkoutLocation = 'garage' | 'home' | 'gym' | 'outdoor';

export type StickFigureKind =
  | 'bench'
  | 'pullup'
  | 'squat'
  | 'deadlift'
  | 'curl'
  | 'forearm'
  | 'press'
  | 'pushpress'
  | 'sidefly'
  | 'crunch'
  | 'situp'
  | 'toelift'
  | 'run'
  | 'walk'
  | 'elliptical'
  | 'stairs'
  | 'plank'
  | 'pushup'
  | 'row'
  | 'lunge'
  | 'dip'
  | 'kettlebell'
  | 'cable'
  | 'machine';

export interface ExerciseDef {
  id: string;
  name: string;
  shortHint?: string;
  muscle: MuscleGroup;
  equipment: string;
  locations: WorkoutLocation[];
  tier: 'essentials' | 'pro';
  figure: StickFigureKind;
  trackingMode?: 'weight_reps' | 'distance_time';
  isBodyweight?: boolean;
  defaultBwPercent?: number; // e.g., 100 for Pull-Ups, 65 for Push-Ups, 32 for Crunches (editable down to 0%)
  defaultWeight?: number;
  defaultReps?: number;
  defaultRest?: number;
  isCustom?: boolean;
}

export interface BaselineSet {
  weight: number; // lbs/kg OR miles/km when trackingMode === 'distance_time'
  reps: number;   // reps OR minutes when trackingMode === 'distance_time'
}

export interface RoutineExercise {
  id: string;
  exerciseId: string;
  restSeconds: number;
  bwPercent?: number; // 0..100% of body weight for BW exercises
  sets: BaselineSet[];
  notes?: string;
}

export interface RoutineClassMeta {
  classTypeId: string;
  durationMinutes: number;
  customLabel?: string;
}

export interface WorkoutRoutine {
  id: string;
  name: string;
  subtitle: string;
  tag: RoutineTag;
  accent: 'volt' | 'crimson' | 'chalk';
  repeatGroupId?: string; // links repeated days (e.g. Day 1 & Day 3) so baseline weight/set edits stay in sync
  scheduledWeekday?: number; // 0 = Sun, 1 = Mon, ..., 6 = Sat (optional recurring calendar day)
  classMeta?: RoutineClassMeta; // set when tag === 'GROUP CLASS'
  exercises: RoutineExercise[];
  createdAt: string;
  lastPerformedAt?: string;
}

export interface LoggedSet {
  id: string;
  weight: number;
  reps: number;
  completed: boolean;
  completedAt?: string;
  prevWeight?: number;
  prevReps?: number;
}

export type EffortRating = 'easy' | 'medium' | 'challenging';

export interface LoggedExercise {
  id: string;
  exerciseId: string;
  exerciseName: string;
  muscle: MuscleGroup;
  figure?: StickFigureKind;
  trackingMode?: 'weight_reps' | 'distance_time';
  bwPercent?: number; // 0..100% of body weight included per rep
  restSeconds: number;
  sets: LoggedSet[];
  skipped?: boolean;
  doneEarly?: boolean;
  effort?: EffortRating;
  notes?: string;
}

export interface ActiveWorkout {
  routineId: string;
  routineName: string;
  tag: RoutineTag;
  startedAt: string;
  lastActivityAt?: string; // ISO timestamp of last real set/edit/resume action
  pausedAt?: string; // ISO timestamp when workout timer paused (manual or idle auto-pause)
  pausedSeconds?: number; // accumulated excluded paused/idle seconds
  autoPausedIdle?: boolean; // true when auto-paused after 15m inactivity
  exercises: LoggedExercise[];
}

export interface PRHit {
  exerciseId: string;
  exerciseName: string;
  kind: 'WEIGHT' | 'VOLUME' | 'EST_1RM';
  value: number;
  previousBest: number;
}

export interface GroupClassSessionMeta {
  classTypeId: string;
  className: string;
  category: string;
  customLabel?: string;
  durationMinutes: number;
  effortScore: number; // 1..10
  effortRating?: EffortRating; // easy | medium | challenging
  customCalories?: number; // optional exact calories entered from Apple Watch / Garmin / studio monitor
  trainingLoad: number; // durationMinutes * effortScore (sRPE)
  musclesWorked: Array<{ label: string; pct: number }>;
  notes?: string;
}

export interface ScheduledCalendarItem {
  id: string;
  kind: 'routine' | 'class';
  label: string;
  routineId?: string;
  classTypeId?: string;
  durationMinutes?: number;
  timeOfDay?: string; // e.g. "9:00 AM"
}

export interface WorkoutSession {
  id: string;
  routineId: string;
  routineName: string;
  tag: RoutineTag;
  startedAt: string;
  completedAt: string;
  durationSeconds: number;
  totalVolume: number;
  totalReps: number;
  totalSets: number;
  estimatedCalories?: number;
  caloriesModel?: 'net_v2'; // net active calories (excludes resting BMR)
  exercises: LoggedExercise[];
  prs: PRHit[];
  groupClass?: GroupClassSessionMeta;
}

export type GenderOption = '' | 'male' | 'female' | 'non-binary' | 'prefer-not-to-say';
export type AvatarGender = 'male' | 'female';
export type ExperienceLevel = 'starter' | 'consistent' | 'veteran';

// 0 = Sun .. 6 = Sat -> list of routineIds (also accepts legacy single routineId string on load)
export type WeeklyScheduleMap = Partial<Record<number, string | string[]>>;

export interface WorkoutPlanProfile {
  id: string;
  name: string;
  location: WorkoutLocation;
  weeklyGoalDays: number;
  routines: WorkoutRoutine[];
  weeklySchedule?: WeeklyScheduleMap;
  updatedAt: string;
}

export interface CoachChatMessage {
  role: 'coach' | 'user';
  text: string;
  ts?: string;
}

export interface AppSettings {
  unit: WeightUnit;
  defaultRestSeconds: number;
  autoStartRestTimer: boolean;
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  autoUpdateBaseline: boolean;
  geminiApiKey: string;
  // Personalized onboarding profile & Workout Plan metadata
  setupCompleted: boolean;
  setupVersion?: number;
  planName: string;
  activePlanId?: string;
  savedPlans?: WorkoutPlanProfile[];
  email: string;
  displayName: string;
  userId: string;
  avatarUrl?: string; // compressed 160x160 JPEG data URL synced to D1
  avatarPreset?: string; // gamified icon badge preset id
  avatarGender?: AvatarGender; // male | female 8-bit boxing circuit roster
  workoutLocation: WorkoutLocation;
  weeklyGoalDays: number;
  bodyWeight: number; // optional, 0 if unset
  heightFeet?: number; // optional (imperial)
  heightInches?: number; // optional (imperial)
  heightCm?: number; // optional (metric)
  gender?: GenderOption; // optional
  experienceLevel?: ExperienceLevel; // optional: starter | consistent | veteran
  accentTheme: AccentThemeId;
  weeklySchedule?: WeeklyScheduleMap; // 0 = Sun .. 6 = Sat -> routineId[] (recurring weekly Plan template)
  weeklyScheduleOverrides?: Record<string, WeeklyScheduleMap>; // keyed by local Sunday YYYY-MM-DD — per-week schedule tweaks that do NOT modify the recurring Plan
  skippedWeek?: {
    weekKey: string; // local Sunday YYYY-MM-DD (auto-resets every Sunday 12:00 AM)
    days: number[]; // skipped weekday indices (0 = Sun .. 6 = Sat)
  };
  calendarPlan?: Record<string, ScheduledCalendarItem[]>; // keyed by YYYY-MM-DD
  historyClearedAt?: string; // ISO timestamp: sessions completed before this are cleared across synced devices
  coachChatHistory?: CoachChatMessage[]; // persisted AI Coach chat thread synced across devices
  hideFromLeaderboard?: boolean; // optional privacy opt-out from public Circuit Leaderboard
}

export type NudgeType =
  | 'OVERLOAD'
  | 'PUSH_REPS'
  | 'PLATEAU'
  | 'HOLD'
  | 'BASELINE'
  | 'PR_STREAK';

export interface CoachNudge {
  type: NudgeType;
  badge: string;
  headline: string;
  message: string;
  deltaLabel?: string;
  recommendedSets?: BaselineSet[];
}

export interface SessionDebrief {
  headline: string;
  volumeDeltaPct: number | null;
  summary: string;
  callout: string;
  nextTargets: Array<{
    exerciseName: string;
    suggestion: string;
  }>;
}

export interface RestTimerState {
  active: boolean;
  paused: boolean;
  totalSeconds: number;
  remainingSeconds: number;
  endsAtMs?: number;
  exerciseName: string;
  setNumber: number;
  finishedFlash: boolean;
}
