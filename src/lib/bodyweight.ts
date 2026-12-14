import type { ExerciseDef, LoggedExercise } from '../types';

export function calcBodyweightPortion(bodyWeight: number, bwPercent?: number): number {
  if (!bwPercent || bwPercent <= 0 || bodyWeight <= 0) return 0;
  return Math.round((bodyWeight * bwPercent) / 100);
}

/**
 * Total effective weight lifted per rep for a set:
 * - For normal weighted lifts: `setWeight`
 * - For bodyweight lifts: `round(bodyWeight * bwPercent / 100) + addedWeight`
 */
export function calcEffectiveWeight(
  addedOrDirectWeight: number,
  bodyWeight: number,
  bwPercent?: number
): number {
  const bwPart = calcBodyweightPortion(bodyWeight, bwPercent);
  return Math.max(0, Math.round((bwPart + Math.max(0, addedOrDirectWeight)) * 10) / 10);
}

export function isBodyweightExercise(def?: ExerciseDef, bwPercent?: number): boolean {
  return Boolean(def?.isBodyweight || bwPercent !== undefined);
}

export function getEffectiveExerciseVolume(
  ex: Pick<LoggedExercise, 'sets' | 'trackingMode' | 'bwPercent'>,
  bodyWeight: number,
  onlyCompleted = true
): number {
  if (ex.trackingMode === 'distance_time') return 0;
  return ex.sets.reduce((sum, s) => {
    if (onlyCompleted && !s.completed) return sum;
    const eff = calcEffectiveWeight(s.weight, bodyWeight, ex.bwPercent);
    return sum + Math.round(eff * s.reps);
  }, 0);
}
