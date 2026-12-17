import type { WeeklyScheduleMap, WorkoutPlanProfile, WorkoutRoutine } from '../types';

export const WEEKDAY_ORDER = [0, 1, 2, 3, 4, 5, 6] as const; // Sun -> Sat
export const WEEKDAY_LABELS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'] as const;
export const WEEKDAY_SINGLE = ['S', 'M', 'T', 'W', 'T', 'F', 'S'] as const;
export const WEEKDAY_FULL = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

export type ResolvedWeeklySchedule = Record<number, string[]>;

export interface PlanCategoryGroup {
  planId: string;
  planName: string;
  routines: WorkoutRoutine[];
}

export function cleanWorkoutTitle(name: string): string {
  const stripped = name
    .replace(/^DAY\s+\d+\s*(?:\/\/|—|-|:)\s*/i, '')
    .replace(/\s*\/\/\s*/g, ' — ')
    .trim();
  return stripped || name.trim();
}

/**
 * Merges live `activeRoutines` into `savedPlans` so every plan category has up-to-date workouts
 * and builds a unified list of all routines across all Plan Categories.
 */
export function buildPlanCategories(
  savedPlans: WorkoutPlanProfile[],
  activePlanId: string,
  activeRoutines: WorkoutRoutine[],
  activePlanName: string
): PlanCategoryGroup[] {
  if (savedPlans.length === 0) {
    return activeRoutines.length > 0
      ? [{ planId: activePlanId || 'plan-default', planName: activePlanName || 'MY WORKOUTS', routines: activeRoutines }]
      : [];
  }
  const seenIds = new Set<string>();
  const groups: PlanCategoryGroup[] = [];
  for (const plan of savedPlans) {
    const list = plan.id === activePlanId ? activeRoutines : plan.routines;
    const unique: WorkoutRoutine[] = [];
    for (const r of list) {
      if (!seenIds.has(r.id)) {
        seenIds.add(r.id);
        unique.push(r);
      }
    }
    if (unique.length > 0) {
      groups.push({
        planId: plan.id,
        planName: plan.name || 'MY PLAN',
        routines: unique,
      });
    }
  }
  return groups;
}

/**
 * Resolves the single unified 7-day Sun..Sat schedule (weekday 0..6 -> routineId[]).
 * - Seamlessly normalizes legacy single-string values (`string`) into `[string]`.
 * - Validates routine IDs across ALL Plan Categories (`allRoutines`), dropping only deleted routines.
 * - If no weeklySchedule has been saved yet, seeds cleanly from legacy `routine.scheduledWeekday`.
 */
export function resolveWeeklySchedule(
  allRoutines: WorkoutRoutine[],
  savedSchedule?: WeeklyScheduleMap,
  seedRoutines?: WorkoutRoutine[]
): ResolvedWeeklySchedule {
  const validIds = new Set(allRoutines.map((r) => r.id));
  const empty: ResolvedWeeklySchedule = { 0: [], 1: [], 2: [], 3: [], 4: [], 5: [], 6: [] };

  if (savedSchedule && typeof savedSchedule === 'object') {
    const cleaned: ResolvedWeeklySchedule = { ...empty };
    for (const d of WEEKDAY_ORDER) {
      const raw = savedSchedule[d];
      const list = Array.isArray(raw) ? raw : typeof raw === 'string' && raw ? [raw] : [];
      const deduped: string[] = [];
      for (const rid of list) {
        if (rid && validIds.has(rid) && !deduped.includes(rid)) {
          deduped.push(rid);
        }
      }
      cleaned[d] = deduped;
    }
    return cleaned;
  }

  const seeded: ResolvedWeeklySchedule = { 0: [], 1: [], 2: [], 3: [], 4: [], 5: [], 6: [] };
  const source = seedRoutines ?? allRoutines;
  const unscheduled: WorkoutRoutine[] = [];

  for (const r of source) {
    if (
      typeof r.scheduledWeekday === 'number' &&
      r.scheduledWeekday >= 0 &&
      r.scheduledWeekday <= 6
    ) {
      if (!seeded[r.scheduledWeekday].includes(r.id)) {
        seeded[r.scheduledWeekday].push(r.id);
      }
    } else {
      unscheduled.push(r);
    }
  }

  // Slot any unscheduled legacy routines onto open days Mon..Sat, then Sun
  const fallbackOrder = [1, 2, 3, 4, 5, 6, 0];
  for (const r of unscheduled) {
    const openDay = fallbackOrder.find((d) => seeded[d].length === 0);
    if (openDay !== undefined) {
      seeded[openDay] = [r.id];
    }
  }

  return seeded;
}

/** Returns sorted weekday indices (0..6) on which `routineId` is currently scheduled. */
export function getWeekdaysForRoutine(
  schedule: ResolvedWeeklySchedule,
  routineId: string
): number[] {
  const days: number[] = [];
  for (const d of WEEKDAY_ORDER) {
    if ((schedule[d] ?? []).includes(routineId)) {
      days.push(d);
    }
  }
  return days;
}

/** Toggles a single weekday for a workout without clobbering other workouts on that day. */
export function toggleRoutineOnWeekday(
  schedule: ResolvedWeeklySchedule,
  routineId: string,
  weekday: number
): ResolvedWeeklySchedule {
  const next: ResolvedWeeklySchedule = { ...schedule };
  const curr = [...(schedule[weekday] ?? [])];
  if (curr.includes(routineId)) {
    next[weekday] = curr.filter((id) => id !== routineId);
  } else {
    next[weekday] = [...curr, routineId];
  }
  return next;
}

/** Replaces or removes a specific workout slot on `weekday`. */
export function updateWeekdaySlot(
  schedule: ResolvedWeeklySchedule,
  weekday: number,
  slotIdx: number,
  routineId: string | null
): ResolvedWeeklySchedule {
  const next: ResolvedWeeklySchedule = { ...schedule };
  const curr = [...(schedule[weekday] ?? [])];
  if (!routineId) {
    if (slotIdx >= 0 && slotIdx < curr.length) {
      curr.splice(slotIdx, 1);
    }
  } else if (slotIdx >= 0 && slotIdx < curr.length) {
    curr[slotIdx] = routineId;
  } else {
    curr.push(routineId);
  }
  // Deduplicate within the same day
  next[weekday] = Array.from(new Set(curr));
  return next;
}

/** Adds another workout onto `weekday` (allowing 2+ workouts on the same day). */
export function addRoutineToWeekday(
  schedule: ResolvedWeeklySchedule,
  weekday: number,
  routineId: string
): ResolvedWeeklySchedule {
  const next: ResolvedWeeklySchedule = { ...schedule };
  const curr = [...(schedule[weekday] ?? [])];
  if (!curr.includes(routineId)) {
    curr.push(routineId);
  }
  next[weekday] = curr;
  return next;
}

/** Sets the exact set of weekdays assigned to `routineId` (used by RoutineEditorModal). */
export function setWeekdaysForRoutine(
  schedule: ResolvedWeeklySchedule,
  routineId: string,
  weekdays: number[]
): ResolvedWeeklySchedule {
  const wanted = new Set(weekdays);
  const next: ResolvedWeeklySchedule = { ...schedule };
  for (const d of WEEKDAY_ORDER) {
    const curr = [...(schedule[d] ?? [])];
    const has = curr.includes(routineId);
    if (wanted.has(d) && !has) {
      next[d] = [...curr, routineId];
    } else if (!wanted.has(d) && has) {
      next[d] = curr.filter((id) => id !== routineId);
    } else {
      next[d] = curr;
    }
  }
  return next;
}

function sameSlotList(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

/**
 * Resolves the effective schedule for a specific calendar week (`weekKey`, Sunday YYYY-MM-DD)
 * by layering any one-off overrides for that week on top of the recurring `basePlanSchedule`.
 * Future weeks without overrides automatically recur the `basePlanSchedule`.
 */
export function resolveWeekSchedule(
  basePlanSchedule: ResolvedWeeklySchedule,
  allRoutines: WorkoutRoutine[],
  overrides?: Record<string, WeeklyScheduleMap>,
  weekKey?: string
): ResolvedWeeklySchedule {
  const result: ResolvedWeeklySchedule = {
    0: [...(basePlanSchedule[0] ?? [])],
    1: [...(basePlanSchedule[1] ?? [])],
    2: [...(basePlanSchedule[2] ?? [])],
    3: [...(basePlanSchedule[3] ?? [])],
    4: [...(basePlanSchedule[4] ?? [])],
    5: [...(basePlanSchedule[5] ?? [])],
    6: [...(basePlanSchedule[6] ?? [])],
  };

  if (!weekKey || !overrides) return result;
  const weekOverride = overrides[weekKey];
  if (!weekOverride || typeof weekOverride !== 'object') return result;

  const validIds = new Set(allRoutines.map((r) => r.id));
  for (const d of WEEKDAY_ORDER) {
    if (!Object.prototype.hasOwnProperty.call(weekOverride, d)) continue;
    const raw = weekOverride[d];
    const list = Array.isArray(raw) ? raw : typeof raw === 'string' && raw ? [raw] : [];
    const deduped: string[] = [];
    for (const rid of list) {
      if (rid && validIds.has(rid) && !deduped.includes(rid)) {
        deduped.push(rid);
      }
    }
    result[d] = deduped;
  }

  return result;
}

/**
 * Saves a per-week override for a single weekday without mutating the recurring Plan.
 * Automatically removes the override entry if `nextDayIds` matches the recurring Plan again.
 */
export function applyWeekDayOverride(
  basePlanSchedule: ResolvedWeeklySchedule,
  currentOverrides: Record<string, WeeklyScheduleMap> | undefined,
  weekKey: string,
  weekday: number,
  nextDayIds: string[]
): Record<string, WeeklyScheduleMap> {
  const nextAll: Record<string, WeeklyScheduleMap> = { ...(currentOverrides ?? {}) };
  const nextWeek: WeeklyScheduleMap = { ...(nextAll[weekKey] ?? {}) };
  const baseIds = basePlanSchedule[weekday] ?? [];

  if (sameSlotList(nextDayIds, baseIds)) {
    delete nextWeek[weekday];
  } else {
    nextWeek[weekday] = [...nextDayIds];
  }

  if (Object.keys(nextWeek).length === 0) {
    delete nextAll[weekKey];
  } else {
    nextAll[weekKey] = nextWeek;
  }

  return nextAll;
}

/** True when `weekKey` has at least one weekday overridden away from the recurring Plan. */
export function weekHasCustomOverrides(
  basePlanSchedule: ResolvedWeeklySchedule,
  allRoutines: WorkoutRoutine[],
  overrides: Record<string, WeeklyScheduleMap> | undefined,
  weekKey: string
): boolean {
  if (!overrides || !overrides[weekKey]) return false;
  const resolved = resolveWeekSchedule(basePlanSchedule, allRoutines, overrides, weekKey);
  return WEEKDAY_ORDER.some((d) => !sameSlotList(resolved[d] ?? [], basePlanSchedule[d] ?? []));
}

/** Clears all one-week overrides for `weekKey` so that week snaps back to the recurring Plan. */
export function clearWeekOverrides(
  currentOverrides: Record<string, WeeklyScheduleMap> | undefined,
  weekKey: string
): Record<string, WeeklyScheduleMap> {
  if (!currentOverrides || !currentOverrides[weekKey]) return currentOverrides ?? {};
  const next = { ...currentOverrides };
  delete next[weekKey];
  return next;
}
