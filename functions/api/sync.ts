import {
  assertSameOrigin,
  getAuthenticatedUser,
  isValidTaggedUsername,
  jsonResponse,
  requireDb,
  type Env,
} from '../_shared/auth';

const MAX_SYNC_PAYLOAD_BYTES = 512 * 1024; // 512 KB DoS safety ceiling

interface SyncPayload {
  settings?: Record<string, unknown>;
  routines?: unknown[];
  customExercises?: unknown[];
  sessions?: Array<{
    id: string;
    routineId: string;
    routineName: string;
    completedAt: string;
    totalVolume?: number;
    totalSets?: number;
    totalReps?: number;
    durationSeconds?: number;
    estimatedCalories?: number;
  }>;
  deletedSessionIds?: string[];
  clearAllSessions?: boolean;
}

export async function onRequestGet(context: { request: Request; env: Env }): Promise<Response> {
  const db = requireDb(context.env);
  if (!db) {
    return jsonResponse({ error: 'Cloud database (D1) is not configured yet.' }, 503);
  }

  const user = await getAuthenticatedUser(context.request, context.env);
  if (!user) {
    return jsonResponse({ error: 'Not authenticated.' }, 401);
  }

  const stateRow = await db
    .prepare(
      'SELECT settings_json, routines_json, custom_exercises_json, updated_at FROM user_state WHERE user_id = ?'
    )
    .bind(user.id)
    .first<{
      settings_json: string;
      routines_json: string;
      custom_exercises_json: string;
      updated_at: string;
    }>();

  const sessionRows = await db
    .prepare(
      'SELECT payload_json FROM workout_sessions WHERE user_id = ? ORDER BY completed_at DESC LIMIT 500'
    )
    .bind(user.id)
    .all<{ payload_json: string }>();

  const sessions = (sessionRows.results ?? [])
    .map((r) => {
      try {
        return JSON.parse(r.payload_json);
      } catch {
        return null;
      }
    })
    .filter(Boolean);

  if (!stateRow) {
    return jsonResponse({
      hasCloudData: sessions.length > 0,
      settings: null,
      routines: null,
      customExercises: null,
      sessions,
      updatedAt: null,
    });
  }

  return jsonResponse({
    hasCloudData: true,
    settings: JSON.parse(stateRow.settings_json),
    routines: JSON.parse(stateRow.routines_json),
    customExercises: JSON.parse(stateRow.custom_exercises_json),
    sessions,
    updatedAt: stateRow.updated_at,
  });
}

export async function onRequestPut(context: { request: Request; env: Env }): Promise<Response> {
  const originErr = assertSameOrigin(context.request);
  if (originErr) return originErr;

  const db = requireDb(context.env);
  if (!db) {
    return jsonResponse({ error: 'Cloud database (D1) is not configured yet.' }, 503);
  }

  const user = await getAuthenticatedUser(context.request, context.env);
  if (!user) {
    return jsonResponse({ error: 'Not authenticated.' }, 401);
  }

  const contentLengthHeader = context.request.headers.get('Content-Length');
  if (contentLengthHeader && Number(contentLengthHeader) > MAX_SYNC_PAYLOAD_BYTES) {
    return jsonResponse({ error: 'Sync payload too large.' }, 413);
  }

  let body: SyncPayload;
  try {
    const rawText = await context.request.text();
    if (rawText.length > MAX_SYNC_PAYLOAD_BYTES) {
      return jsonResponse({ error: 'Sync payload too large.' }, 413);
    }
    body = JSON.parse(rawText) as SyncPayload;
  } catch {
    return jsonResponse({ error: 'Invalid JSON body.' }, 400);
  }

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return jsonResponse({ error: 'Invalid sync payload.' }, 400);
  }

  const nowIso = new Date().toISOString();

  // Strip local-only Gemini API key before storing in cloud DB for extra security
  const safeSettings: Record<string, unknown> =
    body.settings && typeof body.settings === 'object' && !Array.isArray(body.settings)
      ? { ...body.settings, geminiApiKey: '' }
      : {};

  // Keep users.username synced when the user updates their tagged handle (`name_123`) in Settings
  if (typeof safeSettings.userId === 'string') {
    const requestedHandle = safeSettings.userId.trim().toLowerCase();
    if (isValidTaggedUsername(requestedHandle) && requestedHandle !== user.username) {
      const conflict = await db
        .prepare('SELECT id FROM users WHERE username = ? AND id != ?')
        .bind(requestedHandle, user.id)
        .first<{ id: string }>();
      if (!conflict) {
        await db
          .prepare('UPDATE users SET username = ?, updated_at = ? WHERE id = ?')
          .bind(requestedHandle, nowIso, user.id)
          .run();
      } else {
        // Handle already taken by another athlete — keep user's existing canonical username
        safeSettings.userId = user.username;
      }
    } else if (!isValidTaggedUsername(requestedHandle) && user.username) {
      // Never allow saving a bare letter-only username without `_NNN`
      safeSettings.userId = user.username;
    }
  }
  const safeRoutines = Array.isArray(body.routines) ? body.routines.slice(0, 30) : [];
  const safeCustomExercises = Array.isArray(body.customExercises)
    ? body.customExercises.slice(0, 200)
    : [];

  await db
    .prepare(
      `INSERT INTO user_state (user_id, settings_json, routines_json, custom_exercises_json, updated_at)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(user_id) DO UPDATE SET
         settings_json = excluded.settings_json,
         routines_json = excluded.routines_json,
         custom_exercises_json = excluded.custom_exercises_json,
         updated_at = excluded.updated_at`
    )
    .bind(
      user.id,
      JSON.stringify(safeSettings),
      JSON.stringify(safeRoutines),
      JSON.stringify(safeCustomExercises),
      nowIso
    )
    .run();

  // If user explicitly reset XP / cleared test history, wipe cloud workout_sessions first
  if (body.clearAllSessions === true) {
    await db
      .prepare('DELETE FROM workout_sessions WHERE user_id = ?')
      .bind(user.id)
      .run();
  }

  // Upsert all workout sessions (history is additive & preserved even if plans are reset!)
  const sessions = Array.isArray(body.sessions)
    ? body.sessions.filter((s) => s && typeof s.id === 'string' && s.id.length > 0 && s.id.length <= 128)
    : [];
  if (sessions.length > 0) {
    const stmts = sessions.slice(0, 200).map((s) =>
      db
        .prepare(
          `INSERT INTO workout_sessions (
            id, user_id, routine_id, routine_name, completed_at,
            total_volume, total_sets, total_reps, duration_seconds, estimated_calories, payload_json
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(id, user_id) DO UPDATE SET
            routine_name = excluded.routine_name,
            completed_at = excluded.completed_at,
            total_volume = excluded.total_volume,
            total_sets = excluded.total_sets,
            total_reps = excluded.total_reps,
            duration_seconds = excluded.duration_seconds,
            estimated_calories = excluded.estimated_calories,
            payload_json = excluded.payload_json`
        )
        .bind(
          s.id,
          user.id,
          s.routineId ?? '',
          s.routineName ?? 'SESSION',
          s.completedAt ?? nowIso,
          Math.round(s.totalVolume ?? 0),
          Math.round(s.totalSets ?? 0),
          Math.round(s.totalReps ?? 0),
          Math.round(s.durationSeconds ?? 0),
          Math.round(s.estimatedCalories ?? 0),
          JSON.stringify(s)
        )
    );
    await db.batch(stmts);
  }

  // Only remove sessions explicitly deleted by the user
  if (Array.isArray(body.deletedSessionIds) && body.deletedSessionIds.length > 0) {
    const delStmts = body.deletedSessionIds.slice(0, 50).map((sid) =>
      db
        .prepare('DELETE FROM workout_sessions WHERE id = ? AND user_id = ?')
        .bind(sid, user.id)
    );
    await db.batch(delStmts);
  }

  return jsonResponse({
    ok: true,
    updatedAt: nowIso,
    syncedSessions: sessions.length,
  });
}
