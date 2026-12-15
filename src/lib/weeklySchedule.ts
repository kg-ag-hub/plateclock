import type { WeeklyScheduleMap, WorkoutRoutine } from '../types';

export const WEEKDAY_ORDER = [0, 1, 2, 3, 4, 5, 6] as const; // Sun -> Sat
export const WEEKDAY_LABELS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'] as const;
export const WEEKDAY_FULL = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

export function cleanWorkoutTitle(name: string): string {
  const stripped = name
    .replace(/^DAY\s+\d+\s*(?:\/\/|—|-|:)\s*/i, '')
    .replace(/\s*\/\/\s*/g, ' — ')
    .trim();
  return stripped || name.trim();
}

/**
 * Resolves the active 7-day Sun..Sat schedule (weekday 0..6 -> routineId).
 * - If the user has saved a weeklySchedule map, respects every assignment (including Rest Days)
 *   while dropping references to deleted routines.
 * - Otherwise auto-seeds cleanly from legacy `routine.scheduledWeekday` values and slots any
 *   unscheduled routines into open days so existing users never lose their lineup.
 */
export function resolveWeeklySchedule(
  routines: WorkoutRoutine[],
  savedSchedule?: WeeklyScheduleMap
): WeeklyScheduleMap {
  const validIds = new Set(routines.map((r) => r.id));

  if (savedSchedule && typeof savedSchedule === 'object') {
    const cleaned: WeeklyScheduleMap = {};
    for (const d of WEEKDAY_ORDER) {
      const rid = savedSchedule[d];
      if (rid && validIds.has(rid)) {
        cleaned[d] = rid;
      }
    }
    return cleaned;
  }

  const seeded: WeeklyScheduleMap = {};
  const unscheduled: WorkoutRoutine[] = [];

  for (const r of routines) {
    if (
      typeof r.scheduledWeekday === 'number' &&
      r.scheduledWeekday >= 0 &&
      r.scheduledWeekday <= 6 &&
      !seeded[r.scheduledWeekday]
    ) {
      seeded[r.scheduledWeekday] = r.id;
    } else {
      unscheduled.push(r);
    }
  }

  // Slot any unscheduled legacy routines onto Mon..Sat, then Sun
  const fallbackOrder = [1, 2, 3, 4, 5, 6, 0];
  for (const r of unscheduled) {
    const openDay = fallbackOrder.find((d) => !seeded[d]);
    if (openDay !== undefined) {
      seeded[openDay] = r.id;
    }
  }

  return seeded;
}
