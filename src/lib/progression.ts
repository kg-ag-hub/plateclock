import { getSessionActiveCalories } from '../data/catalog';
import type { AppSettings, WorkoutSession } from '../types';
import { getStartOfCurrentWeekMs } from './week';

export interface AchievementBadge {
  id: string;
  title: string;
  description: string;
  category: 'CONSISTENCY' | 'STRENGTH' | 'PERFORMANCE' | 'ENDURANCE';
  icon: 'flame' | 'dumbbell' | 'trophy' | 'zap' | 'footprints' | 'target' | 'crown' | 'shield';
  unlocked: boolean;
  progress: number; // 0 to 1
  progressLabel: string;
}

export interface AthleteProfile {
  level: number;
  rankTitle: string;
  totalXP: number;
  currentLevelXP: number;
  nextLevelXP: number;
  levelProgress: number; // 0 to 1
  badges: AchievementBadge[];
  unlockedCount: number;
}

const RANK_TITLES: Array<{ minLevel: number; title: string }> = [
  { minLevel: 20, title: 'DREAM MATCH LEGEND' },
  { minLevel: 18, title: 'WORLD CIRCUIT CHAMP' },
  { minLevel: 15, title: 'WORLD CIRCUIT TITAN' },
  { minLevel: 13, title: 'MAJOR CIRCUIT CHAMP' },
  { minLevel: 9, title: 'MAJOR CIRCUIT CONTENDER' },
  { minLevel: 7, title: 'MINOR CIRCUIT CHAMP' },
  { minLevel: 3, title: 'MINOR CIRCUIT GRINDER' },
  { minLevel: 1, title: 'ROOKIE UNDERDOG' },
];

export function getRankTitle(level: number): string {
  return RANK_TITLES.find((r) => level >= r.minLevel)?.title ?? 'ROOKIE UNDERDOG';
}

export function calculateSessionXP(session: WorkoutSession, unit: 'lbs' | 'kg'): number {
  const base = 100;
  const setXP = (session.totalSets || 0) * 6;
  const volDivisor = unit === 'kg' ? 200 : 400;
  const volumeXP = Math.min(120, Math.floor((session.totalVolume || 0) / volDivisor));
  const prXP = Math.min(150, session.prs.length * 50);
  const cardioDist = session.exercises
    .filter((e) => e.trackingMode === 'distance_time')
    .reduce(
      (sum, e) => sum + e.sets.filter((s) => s.completed).reduce((d, s) => d + s.weight, 0),
      0
    );
  const cardioXP = Math.min(150, Math.round(cardioDist * 25));
  // Fair XP credit for Group Class check-ins based on sRPE Training Load (duration * effort)
  const classXP = session.groupClass
    ? Math.min(200, Math.round(session.groupClass.trainingLoad * 0.35))
    : 0;
  return base + setXP + volumeXP + prXP + cardioXP + classXP;
}

export function xpRequiredForLevel(level: number): number {
  // Exponential 1-year progression curve:
  // ~280 XP/workout avg -> LVL 2 after ~3 workouts (Week 1), LVL 6 at 1 month,
  // LVL 15 at 6 months, and LVL 20 Dream Match Legend at ~70,000 XP (~245 workouts = 1 full year!).
  return Math.round((750 * Math.pow(1.155, Math.max(0, level - 1))) / 50) * 50;
}

export function totalXpForLevel(targetLevel: number): number {
  let total = 0;
  for (let l = 1; l < targetLevel; l++) {
    total += xpRequiredForLevel(l);
  }
  return total;
}

export function computeAthleteProfile(
  sessions: WorkoutSession[],
  settings: AppSettings
): AthleteProfile {
  // Never count preview sample/demo sessions toward real XP, Level, or Badges!
  const realSessions = sessions.filter((s) => !s.id.startsWith('demo-'));
  const totalXP = realSessions.reduce(
    (sum, s) => sum + calculateSessionXP(s, settings.unit),
    0
  );

  let level = 1;
  let remaining = totalXP;
  while (remaining >= xpRequiredForLevel(level)) {
    remaining -= xpRequiredForLevel(level);
    level += 1;
  }
  const nextLevelXP = xpRequiredForLevel(level);
  const levelProgress = Math.min(1, remaining / Math.max(1, nextLevelXP));

  const sessionCount = realSessions.length;
  const totalVolume = realSessions.reduce((s, x) => s + x.totalVolume, 0);
  const totalSets = realSessions.reduce((s, x) => s + (x.totalSets || 0), 0);
  const totalPRs = realSessions.reduce((s, x) => s + x.prs.length, 0);
  const totalCalories = realSessions.reduce(
    (s, x) => s + getSessionActiveCalories(x, settings),
    0
  );
  const maxSessionReps = realSessions.reduce((best, x) => Math.max(best, x.totalReps), 0);
  const challengingCompletedExercises = realSessions.reduce(
    (sum, s) =>
      sum +
      s.exercises.filter(
        (e) =>
          !e.skipped &&
          e.effort === 'challenging' &&
          e.sets.length > 0 &&
          e.sets.every((st) => st.completed)
      ).length,
    0
  );
  const classSessions = realSessions.filter(
    (s) => s.tag === 'GROUP CLASS' || Boolean(s.groupClass)
  ).length;
  const runSessions = realSessions.filter(
    (s) =>
      s.tag === 'RUN / CARDIO' ||
      s.exercises.some(
        (e) => e.trackingMode === 'distance_time' && e.sets.some((st) => st.completed)
      )
  ).length;

  const weekStartMs = getStartOfCurrentWeekMs();
  const weekSessions = realSessions.filter(
    (s) => new Date(s.completedAt).getTime() >= weekStartMs
  ).length;
  const weekGoal = Math.max(1, settings.weeklyGoalDays || 4);

  const isKg = settings.unit === 'kg';
  const vol50k = isKg ? 25000 : 50000;
  const vol100k = isKg ? 50000 : 100000;
  const vol250k = isKg ? 125000 : 250000;
  const vol500k = isKg ? 250000 : 500000;
  const vol1m = isKg ? 500000 : 1000000;
  const vol25m = isKg ? 1250000 : 2500000;
  const vol5m = isKg ? 2500000 : 5000000;
  const u = settings.unit;

  const fmtVolPct = (target: number) =>
    totalVolume >= target
      ? 'DONE'
      : `${Math.round(Math.min(1, totalVolume / target) * 100)}%`;

  const badges: AchievementBadge[] = [
    // === CONSISTENCY (7) ===
    {
      id: 'first-blood',
      title: 'FIRST SESSION',
      description: 'Log your very first real workout.',
      category: 'CONSISTENCY',
      icon: 'zap',
      unlocked: sessionCount >= 1,
      progress: Math.min(1, sessionCount / 1),
      progressLabel: `${Math.min(1, sessionCount)}/1`,
    },
    {
      id: 'weekly-warrior',
      title: 'WEEKLY WARRIOR',
      description: `Hit your ${weekGoal}-day weekly goal (Sun–Sat).`,
      category: 'CONSISTENCY',
      icon: 'target',
      unlocked: weekSessions >= weekGoal,
      progress: Math.min(1, weekSessions / weekGoal),
      progressLabel: `${Math.min(weekGoal, weekSessions)}/${weekGoal} days`,
    },
    {
      id: 'ten-spark',
      title: '10-SESSION SPARK',
      description: 'Complete 10 total workouts.',
      category: 'CONSISTENCY',
      icon: 'shield',
      unlocked: sessionCount >= 10,
      progress: Math.min(1, sessionCount / 10),
      progressLabel: `${Math.min(10, sessionCount)}/10`,
    },
    {
      id: 'quarter-century',
      title: 'QUARTER CENTURY',
      description: 'Complete 25 total workouts.',
      category: 'CONSISTENCY',
      icon: 'shield',
      unlocked: sessionCount >= 25,
      progress: Math.min(1, sessionCount / 25),
      progressLabel: `${Math.min(25, sessionCount)}/25`,
    },
    {
      id: 'half-century',
      title: 'HALF-CENTURY CLUB',
      description: 'Complete 50 total workouts.',
      category: 'CONSISTENCY',
      icon: 'flame',
      unlocked: sessionCount >= 50,
      progress: Math.min(1, sessionCount / 50),
      progressLabel: `${Math.min(50, sessionCount)}/50`,
    },
    {
      id: 'centurion-100',
      title: 'CENTURION',
      description: 'Complete 100 total workouts.',
      category: 'CONSISTENCY',
      icon: 'crown',
      unlocked: sessionCount >= 100,
      progress: Math.min(1, sessionCount / 100),
      progressLabel: `${Math.min(100, sessionCount)}/100`,
    },
    {
      id: 'year-of-iron',
      title: 'YEAR OF IRON',
      description: 'Complete 200 total workouts — true year-round discipline.',
      category: 'CONSISTENCY',
      icon: 'crown',
      unlocked: sessionCount >= 200,
      progress: Math.min(1, sessionCount / 200),
      progressLabel: `${Math.min(200, sessionCount)}/200`,
    },

    // === STRENGTH / TONNAGE (7) ===
    {
      id: 'tonnage-50k',
      title: '50K LIFTER',
      description: `Move ${vol50k.toLocaleString()} ${u} cumulative lifting volume.`,
      category: 'STRENGTH',
      icon: 'dumbbell',
      unlocked: totalVolume >= vol50k,
      progress: Math.min(1, totalVolume / vol50k),
      progressLabel: fmtVolPct(vol50k),
    },
    {
      id: 'tonnage-100k',
      title: '100K IRON MOVER',
      description: `Move ${vol100k.toLocaleString()} ${u} cumulative lifting volume.`,
      category: 'STRENGTH',
      icon: 'dumbbell',
      unlocked: totalVolume >= vol100k,
      progress: Math.min(1, totalVolume / vol100k),
      progressLabel: fmtVolPct(vol100k),
    },
    {
      id: 'tonnage-250k',
      title: '250K HEAVYWEIGHT',
      description: `Move ${vol250k.toLocaleString()} ${u} cumulative lifting volume.`,
      category: 'STRENGTH',
      icon: 'dumbbell',
      unlocked: totalVolume >= vol250k,
      progress: Math.min(1, totalVolume / vol250k),
      progressLabel: fmtVolPct(vol250k),
    },
    {
      id: 'tonnage-500k',
      title: 'HALF-MILLION CLUB',
      description: `Move ${vol500k.toLocaleString()} ${u} cumulative lifting volume.`,
      category: 'STRENGTH',
      icon: 'shield',
      unlocked: totalVolume >= vol500k,
      progress: Math.min(1, totalVolume / vol500k),
      progressLabel: fmtVolPct(vol500k),
    },
    {
      id: 'tonnage-1m',
      title: 'MILLION-LB TITAN',
      description: `Move ${vol1m.toLocaleString()} ${u} cumulative lifting volume.`,
      category: 'STRENGTH',
      icon: 'crown',
      unlocked: totalVolume >= vol1m,
      progress: Math.min(1, totalVolume / vol1m),
      progressLabel: fmtVolPct(vol1m),
    },
    {
      id: 'tonnage-25m',
      title: '2.5M JUGGERNAUT',
      description: `Move ${vol25m.toLocaleString()} ${u} cumulative lifting volume.`,
      category: 'STRENGTH',
      icon: 'crown',
      unlocked: totalVolume >= vol25m,
      progress: Math.min(1, totalVolume / vol25m),
      progressLabel: fmtVolPct(vol25m),
    },
    {
      id: 'tonnage-5m',
      title: '5M IRON KING',
      description: `Move ${vol5m.toLocaleString()} ${u} cumulative lifting volume.`,
      category: 'STRENGTH',
      icon: 'crown',
      unlocked: totalVolume >= vol5m,
      progress: Math.min(1, totalVolume / vol5m),
      progressLabel: fmtVolPct(vol5m),
    },

    // === PERFORMANCE & GRIT (7) ===
    {
      id: 'pr-smasher',
      title: 'PR SMASHER',
      description: 'Beat a previous lift baseline to unlock your first PR.',
      category: 'PERFORMANCE',
      icon: 'trophy',
      unlocked: totalPRs >= 1,
      progress: Math.min(1, totalPRs / 1),
      progressLabel: `${Math.min(1, totalPRs)}/1 PR`,
    },
    {
      id: 'record-breaker',
      title: 'RECORD BREAKER',
      description: 'Smash 10 Personal Records across your lifts.',
      category: 'PERFORMANCE',
      icon: 'trophy',
      unlocked: totalPRs >= 10,
      progress: Math.min(1, totalPRs / 10),
      progressLabel: `${Math.min(10, totalPRs)}/10 PRs`,
    },
    {
      id: 'pr-machine',
      title: 'PR MACHINE',
      description: 'Smash 30 Personal Records over your training career.',
      category: 'PERFORMANCE',
      icon: 'crown',
      unlocked: totalPRs >= 30,
      progress: Math.min(1, totalPRs / 30),
      progressLabel: `${Math.min(30, totalPRs)}/30 PRs`,
    },
    {
      id: 'rep-monster-200',
      title: '200-REP MONSTER',
      description: 'Log 200+ total reps in a single workout session.',
      category: 'PERFORMANCE',
      icon: 'zap',
      unlocked: maxSessionReps >= 200,
      progress: Math.min(1, maxSessionReps / 200),
      progressLabel: `${Math.min(200, maxSessionReps)}/200`,
    },
    {
      id: 'sets-500',
      title: '500-SET GRINDER',
      description: 'Complete 500 cumulative working sets.',
      category: 'PERFORMANCE',
      icon: 'dumbbell',
      unlocked: totalSets >= 500,
      progress: Math.min(1, totalSets / 500),
      progressLabel: `${Math.min(500, totalSets)}/500`,
    },
    {
      id: 'sets-2000',
      title: '2,000-SET ENGINE',
      description: 'Complete 2,000 cumulative working sets.',
      category: 'PERFORMANCE',
      icon: 'crown',
      unlocked: totalSets >= 2000,
      progress: Math.min(1, totalSets / 2000),
      progressLabel: `${Math.min(2000, totalSets).toLocaleString()}/2,000`,
    },
    {
      id: 'no-quit-grit',
      title: 'NO-QUIT GRIT',
      description: 'Finish every set on 15 exercises rated Challenging.',
      category: 'PERFORMANCE',
      icon: 'flame',
      unlocked: challengingCompletedExercises >= 15,
      progress: Math.min(1, challengingCompletedExercises / 15),
      progressLabel: `${Math.min(15, challengingCompletedExercises)}/15`,
    },

    // === ENDURANCE & CLASSES (7) ===
    {
      id: 'road-runner',
      title: 'ROAD RUNNER',
      description: 'Complete your first Run / Cardio session.',
      category: 'ENDURANCE',
      icon: 'footprints',
      unlocked: runSessions >= 1,
      progress: Math.min(1, runSessions / 1),
      progressLabel: `${Math.min(1, runSessions)}/1`,
    },
    {
      id: 'cardio-regular',
      title: 'CARDIO REGULAR',
      description: 'Complete 15 Run / Cardio sessions.',
      category: 'ENDURANCE',
      icon: 'footprints',
      unlocked: runSessions >= 15,
      progress: Math.min(1, runSessions / 15),
      progressLabel: `${Math.min(15, runSessions)}/15`,
    },
    {
      id: 'class-act',
      title: 'CLASS ACT',
      description: 'Check in to your first Group Class.',
      category: 'ENDURANCE',
      icon: 'zap',
      unlocked: classSessions >= 1,
      progress: Math.min(1, classSessions / 1),
      progressLabel: `${Math.min(1, classSessions)}/1`,
    },
    {
      id: 'studio-regular',
      title: 'STUDIO REGULAR',
      description: 'Complete 15 Group Classes.',
      category: 'ENDURANCE',
      icon: 'shield',
      unlocked: classSessions >= 15,
      progress: Math.min(1, classSessions / 15),
      progressLabel: `${Math.min(15, classSessions)}/15`,
    },
    {
      id: 'calorie-torch',
      title: '2.5K ACTIVE TORCH',
      description: 'Burn 2,500+ cumulative active kcal above rest.',
      category: 'ENDURANCE',
      icon: 'flame',
      unlocked: totalCalories >= 2500,
      progress: Math.min(1, totalCalories / 2500),
      progressLabel: `${Math.min(2500, totalCalories).toLocaleString()}/2,500`,
    },
    {
      id: 'calorie-furnace',
      title: '15K FURNACE',
      description: 'Burn 15,000+ cumulative active kcal above rest.',
      category: 'ENDURANCE',
      icon: 'flame',
      unlocked: totalCalories >= 15000,
      progress: Math.min(1, totalCalories / 15000),
      progressLabel: `${Math.round(Math.min(1, totalCalories / 15000) * 100)}%`,
    },
    {
      id: 'calorie-inferno',
      title: '50K INFERNO',
      description: 'Burn 50,000+ cumulative active kcal — full-year endurance.',
      category: 'ENDURANCE',
      icon: 'crown',
      unlocked: totalCalories >= 50000,
      progress: Math.min(1, totalCalories / 50000),
      progressLabel: `${Math.round(Math.min(1, totalCalories / 50000) * 100)}%`,
    },
  ];

  return {
    level,
    rankTitle: getRankTitle(level),
    totalXP,
    currentLevelXP: remaining,
    nextLevelXP,
    levelProgress,
    badges,
    unlockedCount: badges.filter((b) => b.unlocked).length,
  };
}
