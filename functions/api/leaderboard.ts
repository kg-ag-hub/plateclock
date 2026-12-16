import {
  type Env,
  getAuthenticatedUser,
  jsonResponse,
  requireDb,
} from '../_shared/auth';

interface UserRow {
  id: string;
  username: string;
  created_at: string;
  settings_json: string | null;
}

interface SessionRow {
  id: string;
  user_id: string;
  completed_at: string;
  total_volume: number;
  total_sets: number;
  total_reps: number;
  duration_seconds: number;
  estimated_calories: number;
  payload_json: string;
}

interface ParsedSettings {
  unit?: 'lbs' | 'kg';
  avatarPreset?: string;
  avatarGender?: 'male' | 'female';
  gender?: string;
  hideFromLeaderboard?: boolean;
}

interface ParsedSessionPayload {
  prs?: unknown[];
  exercises?: Array<{
    trackingMode?: string;
    sets?: Array<{ completed?: boolean; weight?: number }>;
  }>;
  groupClass?: {
    trainingLoad?: number;
  };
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

function getRankTitle(level: number): string {
  return RANK_TITLES.find((r) => level >= r.minLevel)?.title ?? 'ROOKIE UNDERDOG';
}

function xpRequiredForLevel(level: number): number {
  return Math.round((750 * Math.pow(1.155, Math.max(0, level - 1))) / 50) * 50;
}

function levelFromXP(totalXP: number): number {
  let level = 1;
  let remaining = Math.max(0, totalXP);
  while (remaining >= xpRequiredForLevel(level)) {
    remaining -= xpRequiredForLevel(level);
    level += 1;
  }
  return level;
}

function calcSessionXP(row: SessionRow, unit: 'lbs' | 'kg'): number {
  let payload: ParsedSessionPayload = {};
  try {
    payload = JSON.parse(row.payload_json) as ParsedSessionPayload;
  } catch {
    payload = {};
  }

  const base = 100;
  const setXP = (row.total_sets || 0) * 6;
  const volDivisor = unit === 'kg' ? 200 : 400;
  const volumeXP = Math.min(120, Math.floor((row.total_volume || 0) / volDivisor));
  const prXP = Array.isArray(payload.prs) ? Math.min(150, payload.prs.length * 50) : 0;

  let cardioDist = 0;
  if (Array.isArray(payload.exercises)) {
    for (const ex of payload.exercises) {
      if (ex?.trackingMode === 'distance_time' && Array.isArray(ex.sets)) {
        for (const st of ex.sets) {
          if (st?.completed && typeof st.weight === 'number') {
            cardioDist += st.weight;
          }
        }
      }
    }
  }
  const cardioXP = Math.min(150, Math.round(cardioDist * 25));

  const classLoad = payload.groupClass?.trainingLoad;
  const classXP =
    typeof classLoad === 'number' && Number.isFinite(classLoad)
      ? Math.min(200, Math.round(classLoad * 0.35))
      : 0;

  return base + setXP + volumeXP + prXP + cardioXP + classXP;
}

function getWeekStartMs(tzOffsetMinutes: number): number {
  // Compute Sunday 00:00 in the viewer's local timezone (tzOffsetMinutes = Date.getTimezoneOffset())
  const nowMs = Date.now();
  const offsetMs = tzOffsetMinutes * 60 * 1000;
  const localNow = new Date(nowMs - offsetMs);
  const day = localNow.getUTCDay(); // 0 = Sun
  const startLocalUtc = Date.UTC(
    localNow.getUTCFullYear(),
    localNow.getUTCMonth(),
    localNow.getUTCDate() - day,
    0,
    0,
    0,
    0
  );
  return startLocalUtc + offsetMs;
}

export const onRequestGet = async (context: {
  request: Request;
  env: Env;
}): Promise<Response> => {
  const db = requireDb(context.env);
  if (!db) {
    return jsonResponse({ error: 'Database not configured.' }, 503);
  }

  const url = new URL(context.request.url);
  const rawTz = Number(url.searchParams.get('tzOffset') ?? '0');
  const tzOffsetMinutes =
    Number.isFinite(rawTz) && Math.abs(rawTz) <= 840 ? rawTz : 0;
  const weekStartMs = getWeekStartMs(tzOffsetMinutes);

  const currentUser = await getAuthenticatedUser(context.request, context.env);

  const usersRes = await db
    .prepare(
      `SELECT u.id, u.username, u.created_at, s.settings_json
       FROM users u
       LEFT JOIN user_state s ON s.user_id = u.id
       ORDER BY u.created_at ASC`
    )
    .all<UserRow>();

  const sessionsRes = await db
    .prepare(
      `SELECT id, user_id, completed_at, total_volume, total_sets, total_reps,
              duration_seconds, estimated_calories, payload_json
       FROM workout_sessions
       WHERE id NOT LIKE 'demo-%'`
    )
    .all<SessionRow>();

  const users = usersRes.results ?? [];
  const sessions = sessionsRes.results ?? [];

  const sessionsByUser = new Map<string, SessionRow[]>();
  for (const s of sessions) {
    const arr = sessionsByUser.get(s.user_id) ?? [];
    arr.push(s);
    sessionsByUser.set(s.user_id, arr);
  }

  let activeThisWeek = 0;

  const entries = [];
  for (const u of users) {
    let parsedSettings: ParsedSettings = {};
    if (u.settings_json) {
      try {
        parsedSettings = JSON.parse(u.settings_json) as ParsedSettings;
      } catch {
        parsedSettings = {};
      }
    }

    const unit: 'lbs' | 'kg' = parsedSettings.unit === 'kg' ? 'kg' : 'lbs';
    const userSessions = sessionsByUser.get(u.id) ?? [];

    let totalXP = 0;
    let weekXP = 0;
    let totalVolume = 0;
    let weekVolume = 0;
    let totalSets = 0;
    let weekWorkouts = 0;
    let lastWorkoutAt: string | null = null;

    for (const s of userSessions) {
      const xp = calcSessionXP(s, unit);
      totalXP += xp;
      const volLbs = unit === 'kg' ? Math.round((s.total_volume || 0) * 2.20462) : (s.total_volume || 0);
      totalVolume += volLbs;
      totalSets += s.total_sets || 0;

      const completedMs = new Date(s.completed_at).getTime();
      if (Number.isFinite(completedMs)) {
        if (!lastWorkoutAt || completedMs > new Date(lastWorkoutAt).getTime()) {
          lastWorkoutAt = s.completed_at;
        }
        if (completedMs >= weekStartMs) {
          weekWorkouts += 1;
          weekXP += xp;
          weekVolume += volLbs;
        }
      }
    }

    if (weekWorkouts > 0) activeThisWeek += 1;

    // Privacy-by-default: all users are private unless they explicitly set hideFromLeaderboard = false.
    // Everyone still appears in the standings so athletes see where they rank, but private usernames
    // are redacted server-side before leaving the API for all other viewers.
    const isPrivate = parsedSettings.hideFromLeaderboard !== false;
    const isCurrentUser = currentUser?.id === u.id;
    const isRedacted = isPrivate && !isCurrentUser;

    const level = levelFromXP(totalXP);
    const avatarGender: 'male' | 'female' =
      parsedSettings.avatarGender === 'female' ||
      (!parsedSettings.avatarGender && parsedSettings.gender === 'female')
        ? 'female'
        : 'male';

    entries.push({
      username: isRedacted ? '' : u.username,
      avatarPreset: parsedSettings.avatarPreset || 'evolving',
      avatarGender,
      level,
      rankTitle: getRankTitle(level),
      totalXP,
      weekXP,
      totalWorkouts: userSessions.length,
      weekWorkouts,
      totalVolume,
      weekVolume,
      totalSets,
      joinedAt: u.created_at,
      lastWorkoutAt,
      isCurrentUser,
      hiddenFromPublic: isPrivate,
      isRedacted,
    });
  }

  // Default sort: All-time XP desc, then totalWorkouts desc, then joinedAt asc
  entries.sort((a, b) => {
    if (b.totalXP !== a.totalXP) return b.totalXP - a.totalXP;
    if (b.totalWorkouts !== a.totalWorkouts) return b.totalWorkouts - a.totalWorkouts;
    return a.joinedAt.localeCompare(b.joinedAt);
  });

  return jsonResponse({
    totalRegisteredUsers: users.length,
    activeThisWeek,
    totalWorkoutsLogged: sessions.length,
    weekStartIso: new Date(weekStartMs).toISOString(),
    entries: entries.slice(0, 50),
  });
};
