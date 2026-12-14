import {
  assertSameOrigin,
  buildSessionCookie,
  createAuthSession,
  jsonResponse,
  normalizeEmail,
  requireDb,
  sha256Hex,
  timingSafeEqualStr,
  type Env,
} from '../../_shared/auth';

export async function onRequestPost(context: { request: Request; env: Env }): Promise<Response> {
  const originErr = assertSameOrigin(context.request);
  if (originErr) return originErr;

  const db = requireDb(context.env);
  if (!db) {
    return jsonResponse({ error: 'Cloud database (D1) is not configured yet.' }, 503);
  }

  let payload: { email?: string; code?: string };
  try {
    payload = await context.request.json();
  } catch {
    return jsonResponse({ error: 'Invalid JSON request body.' }, 400);
  }

  const email = normalizeEmail(payload.email ?? '');
  const code = (payload.code ?? '').replace(/\D/g, '').slice(0, 6);

  if (!email || code.length !== 6) {
    return jsonResponse({ error: 'Please enter the 6-digit verification code.' }, 400);
  }

  const latestCode = await db
    .prepare(
      `SELECT id, code_hash, expires_at, attempts
       FROM email_codes
       WHERE email = ? AND consumed = 0
       ORDER BY created_at DESC
       LIMIT 1`
    )
    .bind(email)
    .first<{ id: string; code_hash: string; expires_at: string; attempts: number }>();

  if (!latestCode) {
    return jsonResponse(
      { error: 'No active verification code found. Tap "Resend Code" for a new one.' },
      400
    );
  }

  if (latestCode.attempts >= 5) {
    await db.prepare('UPDATE email_codes SET consumed = 1 WHERE id = ?').bind(latestCode.id).run();
    return jsonResponse(
      { error: 'Too many incorrect attempts. Please request a fresh verification code.' },
      429
    );
  }

  if (new Date(latestCode.expires_at).getTime() <= Date.now()) {
    await db.prepare('UPDATE email_codes SET consumed = 1 WHERE id = ?').bind(latestCode.id).run();
    return jsonResponse(
      { error: 'That code expired (15-minute limit). Tap "Resend Code" for a new one.' },
      400
    );
  }

  const providedHash = await sha256Hex(`${email}:${code}`);
  if (!timingSafeEqualStr(providedHash, latestCode.code_hash)) {
    await db
      .prepare('UPDATE email_codes SET attempts = attempts + 1 WHERE id = ?')
      .bind(latestCode.id)
      .run();
    return jsonResponse({ error: 'Incorrect 6-digit code. Please double-check your email.' }, 400);
  }

  // Mark code consumed & verify user email
  await db.prepare('UPDATE email_codes SET consumed = 1 WHERE id = ?').bind(latestCode.id).run();
  await db
    .prepare('UPDATE users SET email_verified = 1, updated_at = ? WHERE email = ?')
    .bind(new Date().toISOString(), email)
    .run();

  const user = await db
    .prepare('SELECT id, email, username, email_verified, consent_accepted_at FROM users WHERE email = ?')
    .bind(email)
    .first<{
      id: string;
      email: string;
      username: string;
      email_verified: number;
      consent_accepted_at: string;
    }>();

  if (!user) {
    return jsonResponse({ error: 'Account not found.' }, 404);
  }

  const rawToken = await createAuthSession(db, user.id);
  const cookie = buildSessionCookie(rawToken, context.request.url);

  return jsonResponse(
    {
      ok: true,
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        emailVerified: true,
        consentAcceptedAt: user.consent_accepted_at,
      },
    },
    200,
    { 'Set-Cookie': cookie }
  );
}
