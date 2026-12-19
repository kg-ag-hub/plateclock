import type { ActiveWorkout } from '../types';

/** Auto-pause active workout timer after 15 minutes of zero lifting/editing activity. */
export const IDLE_AUTO_PAUSE_SECONDS = 15 * 60;

/**
 * Returns the latest real user activity timestamp (ms) across `startedAt`, `lastActivityAt`,
 * and every completed set's `completedAt`.
 */
export function getLastRealActivityMs(workout: ActiveWorkout): number {
  const startMs = new Date(workout.startedAt).getTime();
  let latest = Number.isFinite(startMs) ? startMs : Date.now();

  if (workout.lastActivityAt) {
    const ms = new Date(workout.lastActivityAt).getTime();
    if (Number.isFinite(ms) && ms > latest) latest = ms;
  }

  for (const ex of workout.exercises) {
    for (const s of ex.sets) {
      if (s.completed && s.completedAt) {
        const ms = new Date(s.completedAt).getTime();
        if (Number.isFinite(ms) && ms > latest) latest = ms;
      }
    }
  }

  return latest;
}

/** True when a running (unpaused) workout has been idle for >= IDLE_AUTO_PAUSE_SECONDS. */
export function isWorkoutIdleTimedOut(
  workout: ActiveWorkout,
  nowMs: number = Date.now()
): boolean {
  if (workout.pausedAt) return false;
  const lastMs = getLastRealActivityMs(workout);
  return nowMs - lastMs >= IDLE_AUTO_PAUSE_SECONDS * 1000;
}

/**
 * Computes active lifting elapsed seconds, excluding manual pauses AND automatically
 * freezing at `lastActivityAt` if the session has been idle for >= 15 minutes.
 */
export function computeActiveElapsedSeconds(
  workout: ActiveWorkout,
  nowMs: number = Date.now()
): number {
  const startMs = new Date(workout.startedAt).getTime();
  if (!Number.isFinite(startMs)) return 0;

  const excluded = Math.max(0, Math.floor(workout.pausedSeconds ?? 0));

  if (workout.pausedAt) {
    const pausedMs = new Date(workout.pausedAt).getTime();
    const endMs = Number.isFinite(pausedMs) ? pausedMs : nowMs;
    return Math.max(0, Math.floor((endMs - startMs) / 1000) - excluded);
  }

  const lastMs = getLastRealActivityMs(workout);
  if (nowMs - lastMs >= IDLE_AUTO_PAUSE_SECONDS * 1000) {
    // Freeze right at the last real activity so forgotten hours are NEVER counted
    return Math.max(0, Math.floor((lastMs - startMs) / 1000) - excluded);
  }

  return Math.max(0, Math.floor((nowMs - startMs) / 1000) - excluded);
}

/** Pauses a running workout (either manually at `nowMs` or auto-paused back to `lastActivityAt`). */
export function pauseActiveWorkout(
  workout: ActiveWorkout,
  opts?: { autoIdle?: boolean; nowMs?: number }
): ActiveWorkout {
  if (workout.pausedAt) return workout;
  const nowMs = opts?.nowMs ?? Date.now();
  const freezeMs = opts?.autoIdle ? getLastRealActivityMs(workout) : nowMs;
  return {
    ...workout,
    pausedAt: new Date(freezeMs).toISOString(),
    autoPausedIdle: Boolean(opts?.autoIdle),
  };
}

/** Resumes a paused workout, folding the entire pause/idle gap into `pausedSeconds`. */
export function resumeActiveWorkout(
  workout: ActiveWorkout,
  nowMs: number = Date.now()
): ActiveWorkout {
  const nowIso = new Date(nowMs).toISOString();
  if (!workout.pausedAt) {
    return {
      ...workout,
      lastActivityAt: nowIso,
      autoPausedIdle: false,
    };
  }
  const pausedMs = new Date(workout.pausedAt).getTime();
  const gapSec = Number.isFinite(pausedMs)
    ? Math.max(0, Math.floor((nowMs - pausedMs) / 1000))
    : 0;
  return {
    ...workout,
    pausedAt: undefined,
    autoPausedIdle: false,
    pausedSeconds: Math.max(0, Math.floor(workout.pausedSeconds ?? 0)) + gapSec,
    lastActivityAt: nowIso,
  };
}

/**
 * Stamps real user activity (set completed, weight/rep edit, exercise added/removed/rated).
 * If the workout was paused OR had silently sat idle for >= 15 min, folds that idle gap into
 * `pausedSeconds` and cleanly resumes ticking without counting the dead time!
 */
export function touchWorkoutActivity(
  workout: ActiveWorkout,
  nowMs: number = Date.now()
): ActiveWorkout {
  const nowIso = new Date(nowMs).toISOString();

  if (workout.pausedAt) {
    return resumeActiveWorkout(workout, nowMs);
  }

  const lastMs = getLastRealActivityMs(workout);
  if (nowMs - lastMs >= IDLE_AUTO_PAUSE_SECONDS * 1000) {
    const gapSec = Math.max(0, Math.floor((nowMs - lastMs) / 1000));
    return {
      ...workout,
      pausedSeconds: Math.max(0, Math.floor(workout.pausedSeconds ?? 0)) + gapSec,
      lastActivityAt: nowIso,
      autoPausedIdle: false,
    };
  }

  return {
    ...workout,
    lastActivityAt: nowIso,
    autoPausedIdle: false,
  };
}

/**
 * Computes safe finish duration & completion timestamp.
 * If the user forgot to hit Finish (auto-paused or idle >= 15 min), uses their actual active
 * lifting duration and timestamps `completedAt` to their last real activity so forgotten
 * overnight sessions still land on the correct training day without inflated hours!
 */
export function computeSafeFinishSummary(
  workout: ActiveWorkout,
  nowMs: number = Date.now()
): { durationSeconds: number; completedAt: string } {
  const activeSec = computeActiveElapsedSeconds(workout, nowMs);
  const durationSeconds = Math.max(10, activeSec);

  const wasIdleForgotten =
    Boolean(workout.autoPausedIdle) || isWorkoutIdleTimedOut(workout, nowMs);

  const completedAt = wasIdleForgotten
    ? new Date(getLastRealActivityMs(workout)).toISOString()
    : workout.pausedAt
    ? workout.pausedAt
    : new Date(nowMs).toISOString();

  return { durationSeconds, completedAt };
}
