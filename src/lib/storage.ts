import { DEFAULT_SETTINGS, STARTER_ROUTINES } from '../data/catalog';
import type { ActiveWorkout, AppSettings, ExerciseDef, WorkoutRoutine, WorkoutSession } from '../types';

const KEYS = {
  ROUTINES: 'plateclock_routines_v1',
  SESSIONS: 'plateclock_sessions_v1',
  HISTORY_VAULT: 'plateclock_history_vault_v1',
  CUSTOM_EXERCISES: 'plateclock_custom_exercises_v1',
  SETTINGS: 'plateclock_settings_v1',
  ACTIVE_WORKOUT: 'plateclock_active_workout_v1',
  WIZARD_DRAFT_V2: 'plateclock_wizard_draft_v2',
  WIZARD_DRAFT_V3: 'plateclock_wizard_draft_v3',
} as const;

function readJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJSON(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // storage quota ignored
  }
}

/**
 * Reset ONLY the workout plan, active session, wizard draft, and plan settings.
 * Past workout history (SESSIONS + HISTORY_VAULT) is ALWAYS preserved.
 */
export function clearPlanKeepHistory() {
  const planOnlyKeys = [
    KEYS.ROUTINES,
    KEYS.ACTIVE_WORKOUT,
    KEYS.SETTINGS,
    KEYS.WIZARD_DRAFT_V2,
    KEYS.WIZARD_DRAFT_V3,
  ];
  planOnlyKeys.forEach((k) => {
    try {
      localStorage.removeItem(k);
    } catch {
      // ignore
    }
  });
}

export function clearAllPlateclockData() {
  Object.values(KEYS).forEach((k) => {
    try {
      localStorage.removeItem(k);
    } catch {
      // ignore
    }
  });
}

export function loadRoutines(): WorkoutRoutine[] {
  return readJSON<WorkoutRoutine[]>(KEYS.ROUTINES, STARTER_ROUTINES);
}

export function saveRoutines(routines: WorkoutRoutine[]) {
  writeJSON(KEYS.ROUTINES, routines);
}

export function loadSessions(): WorkoutSession[] {
  return readJSON<WorkoutSession[]>(KEYS.SESSIONS, []);
}

export function loadHistoryVault(): WorkoutSession[] {
  return readJSON<WorkoutSession[]>(KEYS.HISTORY_VAULT, []);
}

export function saveSessions(sessions: WorkoutSession[]) {
  writeJSON(KEYS.SESSIONS, sessions);
  // Automatically archive real logged sessions (never demo preview logs) into the protected History Vault
  const realSessions = sessions.filter((s) => !s.id.startsWith('demo-'));
  if (realSessions.length > 0) {
    const existingVault = loadHistoryVault().filter((s) => !s.id.startsWith('demo-'));
    const byId = new Map<string, WorkoutSession>();
    for (const s of existingVault) byId.set(s.id, s);
    for (const s of realSessions) byId.set(s.id, s);
    const merged = Array.from(byId.values()).sort(
      (a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime()
    );
    writeJSON(KEYS.HISTORY_VAULT, merged);
  }
}

export function removeSessionFromVault(sessionId: string) {
  const existingVault = loadHistoryVault();
  if (existingVault.length === 0) return;
  writeJSON(
    KEYS.HISTORY_VAULT,
    existingVault.filter((s) => s.id !== sessionId)
  );
}

export function clearSessionsAndVault() {
  try {
    localStorage.removeItem(KEYS.SESSIONS);
    localStorage.removeItem(KEYS.HISTORY_VAULT);
  } catch {
    // ignore
  }
}

export function loadCustomExercises(): ExerciseDef[] {
  return readJSON<ExerciseDef[]>(KEYS.CUSTOM_EXERCISES, []);
}

export function saveCustomExercises(exercises: ExerciseDef[]) {
  writeJSON(KEYS.CUSTOM_EXERCISES, exercises);
}

export function loadSettings(): AppSettings {
  return { ...DEFAULT_SETTINGS, ...readJSON<Partial<AppSettings>>(KEYS.SETTINGS, {}) };
}

export function saveSettings(settings: AppSettings) {
  writeJSON(KEYS.SETTINGS, settings);
}

export function loadActiveWorkout(): ActiveWorkout | null {
  return readJSON<ActiveWorkout | null>(KEYS.ACTIVE_WORKOUT, null);
}

export function saveActiveWorkout(active: ActiveWorkout | null) {
  if (!active) {
    localStorage.removeItem(KEYS.ACTIVE_WORKOUT);
  } else {
    writeJSON(KEYS.ACTIVE_WORKOUT, active);
  }
}

export interface PlateclockBackup {
  version: 1;
  exportedAt: string;
  routines: WorkoutRoutine[];
  sessions: WorkoutSession[];
  customExercises: ExerciseDef[];
  settings: AppSettings;
}

export function exportBackupJSON(data: Omit<PlateclockBackup, 'version' | 'exportedAt'>): string {
  const payload: PlateclockBackup = {
    version: 1,
    exportedAt: new Date().toISOString(),
    ...data,
  };
  return JSON.stringify(payload, null, 2);
}
