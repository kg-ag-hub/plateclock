/**
 * Training week helpers — PlateClock weeks run Sunday 12:00 AM through Saturday 11:59 PM (local time).
 */

export const WEEKDAY_SHORT = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'] as const;

/** Returns local Sunday 00:00:00.000 timestamp for the current training week. */
export function getStartOfCurrentWeekMs(now: Date = new Date()): number {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  start.setDate(start.getDate() - start.getDay()); // 0 = Sun -> stays Sun 12:00 AM
  return start.getTime();
}

/** Returns local Sunday YYYY-MM-DD key for the current training week (resets Sunday 12:00 AM). */
export function getCurrentWeekKey(now: Date = new Date()): string {
  const start = new Date(getStartOfCurrentWeekMs(now));
  const y = start.getFullYear();
  const m = String(start.getMonth() + 1).padStart(2, '0');
  const d = String(start.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** True when an ISO timestamp falls on the same local calendar day as `ref`. */
export function isSameLocalDay(iso: string, ref: Date = new Date()): boolean {
  const d = new Date(iso);
  return (
    d.getFullYear() === ref.getFullYear() &&
    d.getMonth() === ref.getMonth() &&
    d.getDate() === ref.getDate()
  );
}
