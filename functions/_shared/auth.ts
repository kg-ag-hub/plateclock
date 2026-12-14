export interface D1PreparedStatementLike {
  bind(...values: unknown[]): D1PreparedStatementLike;
  first<T = Record<string, unknown>>(colName?: string): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
  run(): Promise<{ success: boolean }>;
}

export interface D1DatabaseLike {
  prepare(query: string): D1PreparedStatementLike;
  batch(statements: D1PreparedStatementLike[]): Promise<unknown[]>;
}

export interface WorkersAiLike {
  run(model: string, input: Record<string, unknown>): Promise<unknown>;
}

export interface Env {
  DB?: D1DatabaseLike;
  AI?: WorkersAiLike;
  RESEND_API_KEY?: string;
  EMAIL_FROM?: string; // e.g. "PlateClock <login@plateclock.org>"
}

export interface AuthenticatedUser {
  id: string;
  email: string;
  username: string;
  emailVerified: boolean;
  consentAcceptedAt: string;
}

export const SESSION_COOKIE_NAME = 'plateclock_session';
// Sliding 365-day session (within Chrome's 400-day cookie cap)
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 365;
const SLIDING_REFRESH_THRESHOLD_MS = 1000 * 60 * 60 * 24 * 335; // renew when < 335d left

export function jsonResponse(
  body: unknown,
  status = 200,
  extraHeaders?: Record<string, string>
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'no-referrer',
      ...(extraHeaders ?? {}),
    },
  });
}

/**
 * CSRF / Cross-Origin guard for all mutating API endpoints (POST, PUT, DELETE).
 * Rejects requests whose Origin header does not match the request host.
 */
export function assertSameOrigin(request: Request): Response | null {
  const origin = request.headers.get('Origin');
  if (!origin) {
    // Allow non-browser / same-origin requests without Origin only if Fetch-Site is not cross-site
    const fetchSite = request.headers.get('Sec-Fetch-Site');
    if (fetchSite && fetchSite !== 'same-origin' && fetchSite !== 'none') {
      return jsonResponse({ error: 'Cross-site request blocked.' }, 403);
    }
    return null;
  }

  try {
    const reqOrigin = new URL(request.url).origin;
    if (origin !== reqOrigin) {
      return jsonResponse({ error: 'Invalid request origin.' }, 403);
    }
  } catch {
    return jsonResponse({ error: 'Invalid request origin.' }, 403);
  }
  return null;
}

export function requireDb(env: Env): D1DatabaseLike | null {
  return env.DB ?? null;
}

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase().slice(0, 254);
}

export function isValidEmail(raw: string): boolean {
  const e = normalizeEmail(raw);
  return e.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
}

export function sanitizeUsername(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/^@+/, '')
    .replace(/[^a-z0-9_-]/g, '')
    .slice(0, 24);
}

export function sanitizeUsernameBase(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/^@+/, '')
    .replace(/[^a-z0-9-]/g, '')
    .slice(0, 18);
}

export function randomThreeDigitTag(): string {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return String(100 + (buf[0] % 900));
}

/**
 * Enforces the PlateClock tagged handle format: `<name>_<3 digits>` (e.g. `chris_001`).
 * Never allows a bare letter-only username without `_NNN`.
 */
export function enforceTaggedUsername(raw: string, fallbackBase = 'athlete'): string {
  const cleaned = sanitizeUsername(raw);
  const match = cleaned.match(/^([a-z0-9_-]+?)_(\d{3})$/);
  const rawBase = match ? match[1] : cleaned.replace(/_+\d*$/, '');
  let base = sanitizeUsernameBase(rawBase);
  if (base.length < 2) {
    base = sanitizeUsernameBase(fallbackBase);
  }
  if (base.length < 2) {
    base = 'athlete';
  }
  const tag = match ? match[2] : randomThreeDigitTag();
  return `${base}_${tag}`;
}

export function isValidTaggedUsername(raw: string): boolean {
  return /^[a-z0-9-]{2,18}_\d{3}$/.test(raw);
}

function toHex(buf: ArrayBuffer | Uint8Array): string {
  const arr = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  return Array.from(arr)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function randomHex(byteLength = 32): string {
  const buf = new Uint8Array(byteLength);
  crypto.getRandomValues(buf);
  return toHex(buf);
}

export function generateSixDigitCode(): string {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return String(100000 + (buf[0] % 900000));
}

export async function sha256Hex(input: string): Promise<string> {
  const enc = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', enc);
  return toHex(digest);
}

export function timingSafeEqualStr(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export function parseCookie(cookieHeader: string | null, name: string): string | null {
  if (!cookieHeader) return null;
  const parts = cookieHeader.split(';');
  for (const part of parts) {
    const [k, ...rest] = part.trim().split('=');
    if (k === name) {
      try {
        return decodeURIComponent(rest.join('='));
      } catch {
        return null;
      }
    }
  }
  return null;
}

export function buildSessionCookie(token: string, requestUrl: string): string {
  const isHttps = requestUrl.startsWith('https://');
  const secure = isHttps ? '; Secure' : '';
  return `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_TTL_SECONDS}${secure}`;
}

export function buildClearSessionCookie(requestUrl: string): string {
  const isHttps = requestUrl.startsWith('https://');
  const secure = isHttps ? '; Secure' : '';
  return `${SESSION_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`;
}

export async function createAuthSession(
  db: D1DatabaseLike,
  userId: string
): Promise<string> {
  const rawToken = randomHex(32);
  const tokenHash = await sha256Hex(rawToken);
  const now = new Date();
  const expires = new Date(now.getTime() + SESSION_TTL_SECONDS * 1000);
  await db
    .prepare(
      'INSERT INTO auth_sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)'
    )
    .bind(tokenHash, userId, expires.toISOString(), now.toISOString())
    .run();

  // Prune expired sessions and cap active devices to 10 newest sessions per user
  await db
    .prepare(
      `DELETE FROM auth_sessions
       WHERE user_id = ?
         AND (
           expires_at <= ?
           OR token_hash NOT IN (
             SELECT token_hash FROM auth_sessions
             WHERE user_id = ?
             ORDER BY created_at DESC
             LIMIT 10
           )
         )`
    )
    .bind(userId, now.toISOString(), userId)
    .run();

  return rawToken;
}

export async function checkEmailCodeRateLimits(
  db: D1DatabaseLike,
  email: string,
  cooldownSeconds: number
): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
  const nowMs = Date.now();
  const oneHourAgoIso = new Date(nowMs - 60 * 60 * 1000).toISOString();

  // 1) Cooldown between sends for same email
  const recent = await db
    .prepare('SELECT created_at FROM email_codes WHERE email = ? ORDER BY created_at DESC LIMIT 1')
    .bind(email)
    .first<{ created_at: string }>();

  if (recent) {
    const elapsedSec = (nowMs - new Date(recent.created_at).getTime()) / 1000;
    if (elapsedSec < cooldownSeconds) {
      return {
        ok: false,
        status: 429,
        error: `Please wait ${Math.ceil(cooldownSeconds - elapsedSec)}s before requesting another code.`,
      };
    }
  }

  // 2) Per-email hourly cap (max 6 codes/hr)
  const perEmail = await db
    .prepare('SELECT COUNT(*) AS cnt FROM email_codes WHERE email = ? AND created_at >= ?')
    .bind(email, oneHourAgoIso)
    .first<{ cnt: number }>();

  if ((perEmail?.cnt ?? 0) >= 6) {
    return {
      ok: false,
      status: 429,
      error: 'Too many login codes requested for this email. Please try again in an hour.',
    };
  }

  // 3) Global hourly safety cap (protects Resend email quota against automated abuse)
  const globalHourly = await db
    .prepare('SELECT COUNT(*) AS cnt FROM email_codes WHERE created_at >= ?')
    .bind(oneHourAgoIso)
    .first<{ cnt: number }>();

  if ((globalHourly?.cnt ?? 0) >= 60) {
    return {
      ok: false,
      status: 429,
      error: 'Email login is temporarily busy. Please try again shortly.',
    };
  }

  // Background hygiene: prune old expired codes (> 24h old)
  const oneDayAgoIso = new Date(nowMs - 24 * 60 * 60 * 1000).toISOString();
  await db.prepare('DELETE FROM email_codes WHERE created_at < ?').bind(oneDayAgoIso).run();

  return { ok: true };
}

export async function getAuthenticatedUserWithRefresh(
  request: Request,
  env: Env
): Promise<{ user: AuthenticatedUser | null; refreshedCookie?: string }> {
  const db = requireDb(env);
  if (!db) return { user: null };

  const rawToken = parseCookie(request.headers.get('Cookie'), SESSION_COOKIE_NAME);
  if (!rawToken || rawToken.length < 32 || rawToken.length > 128) return { user: null };

  const tokenHash = await sha256Hex(rawToken);
  const row = await db
    .prepare(
      `SELECT u.id, u.email, u.username, u.email_verified, u.consent_accepted_at, s.expires_at
       FROM auth_sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ?`
    )
    .bind(tokenHash)
    .first<{
      id: string;
      email: string;
      username: string;
      email_verified: number;
      consent_accepted_at: string;
      expires_at: string;
    }>();

  if (!row) return { user: null };

  const nowMs = Date.now();
  const expiresMs = new Date(row.expires_at).getTime();
  if (expiresMs <= nowMs) {
    await db.prepare('DELETE FROM auth_sessions WHERE token_hash = ?').bind(tokenHash).run();
    return { user: null };
  }

  let refreshedCookie: string | undefined;
  if (expiresMs - nowMs < SLIDING_REFRESH_THRESHOLD_MS) {
    const nextExpires = new Date(nowMs + SESSION_TTL_SECONDS * 1000).toISOString();
    await db
      .prepare('UPDATE auth_sessions SET expires_at = ? WHERE token_hash = ?')
      .bind(nextExpires, tokenHash)
      .run();
    refreshedCookie = buildSessionCookie(rawToken, request.url);
  }

  return {
    user: {
      id: row.id,
      email: row.email,
      username: row.username,
      emailVerified: Boolean(row.email_verified),
      consentAcceptedAt: row.consent_accepted_at,
    },
    refreshedCookie,
  };
}

export async function getAuthenticatedUser(
  request: Request,
  env: Env
): Promise<AuthenticatedUser | null> {
  const { user } = await getAuthenticatedUserWithRefresh(request, env);
  return user;
}
