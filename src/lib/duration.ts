import type { ExerciseDef, WorkoutRoutine, WorkoutSession } from '../types';

/**
 * Estimates ideal-but-not-rushed workout duration in minutes:
 * - Lifting days include a 3-min warm-up/setup buffer
 * - Each lifting set: 3s * reps (clamped 25s..75s) + intra-set rest
 * - Between exercises: rest + 60s (or +90s when moving onto a Barbell/Rack lift for plate swaps)
 * - +8% realistic human pacing buffer (water, logging, song switch)
 * - Pure cardio days use planned cardio minutes directly
 */
export function estimateRoutineMinutes(
  routine: WorkoutRoutine,
  exMap: Map<string, ExerciseDef>
): number {
  if (routine.tag === 'GROUP CLASS' && routine.classMeta) {
    return Math.max(5, Math.round(routine.classMeta.durationMinutes || 50));
  }

  let liftingSec = 0;
  let cardioSec = 0;
  let hasLifting = false;

  routine.exercises.forEach((re, exIdx) => {
    const def = exMap.get(re.exerciseId);
    const isCardio = def?.trackingMode === 'distance_time';
    if (isCardio) {
      re.sets.forEach((st, sIdx) => {
        cardioSec += Math.max(1, st.reps) * 60;
        if (sIdx < re.sets.length - 1) cardioSec += re.restSeconds;
      });
    } else {
      hasLifting = true;
      re.sets.forEach((st, sIdx) => {
        const workSec = Math.max(25, Math.min(75, st.reps * 3));
        liftingSec += workSec;
        if (sIdx < re.sets.length - 1) liftingSec += re.restSeconds;
      });
    }

    if (exIdx < routine.exercises.length - 1) {
      const nextEx = routine.exercises[exIdx + 1];
      const nextDef = exMap.get(nextEx.exerciseId);
      const nextIsBarbell =
        nextDef?.equipment?.toLowerCase().includes('barbell') ||
        nextDef?.equipment?.toLowerCase().includes('rack');
      const transitionBuffer = nextIsBarbell ? 90 : 60;
      const transitionSec = re.restSeconds + transitionBuffer;
      if (isCardio && nextDef?.trackingMode === 'distance_time') {
        cardioSec += transitionSec;
      } else {
        liftingSec += transitionSec;
      }
    }
  });

  const warmUpSec = hasLifting ? 180 : 0; // 3-min warm-up / setup buffer for strength days
  const bufferedLiftingSec = liftingSec > 0 ? Math.round(liftingSec * 1.08) + warmUpSec : 0;
  return Math.max(1, Math.round((bufferedLiftingSec + cardioSec) / 60));
}

/**
 * Computes real-world average duration (in minutes) from completed sessions in History.
 * Includes sibling days sharing the same repeatGroupId (e.g., synced Day 1 & Day 3).
 * Filters out obvious outliers (< 60s or > 4h).
 */
export function getActualAverageDuration(
  routine: WorkoutRoutine,
  allRoutines: WorkoutRoutine[],
  sessions: WorkoutSession[]
): { avgMinutes: number; count: number } | null {
  const matchingIds = new Set<string>([routine.id]);
  if (routine.repeatGroupId) {
    for (const r of allRoutines) {
      if (r.repeatGroupId === routine.repeatGroupId) {
        matchingIds.add(r.id);
      }
    }
  }

  const validDurations = sessions
    .filter(
      (s) =>
        matchingIds.has(s.routineId) &&
        typeof s.durationSeconds === 'number' &&
        s.durationSeconds >= 60 &&
        s.durationSeconds <= 4 * 60 * 60
    )
    .map((s) => s.durationSeconds);

  if (validDurations.length === 0) return null;

  const avgSec = validDurations.reduce((sum, sec) => sum + sec, 0) / validDurations.length;
  return {
    avgMinutes: Math.max(1, Math.round(avgSec / 60)),
    count: validDurations.length,
  };
}

export function formatDurationMinutes(mins: number, approx = true): string {
  const prefix = approx ? '~' : '';
  if (mins >= 60) {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return m > 0 ? `${prefix}${h}h ${m}m` : `${prefix}${h}h`;
  }
  return `${prefix}${mins} min`;
}
