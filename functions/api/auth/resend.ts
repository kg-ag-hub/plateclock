import {
  assertSameOrigin,
  checkEmailCodeRateLimits,
  generateSixDigitCode,
  isValidEmail,
  jsonResponse,
  normalizeEmail,
  randomHex,
  requireDb,
  sha256Hex,
  type Env,
} from '../../_shared/auth';
import { sendVerificationCodeEmail } from '../../_shared/email';

export async function onRequestPost(context: { request: Request; env: Env }): Promise<Response> {
  const originErr = assertSameOrigin(context.request);
  if (originErr) return originErr;

  const db = requireDb(context.env);
  if (!db) {
    return jsonResponse({ error: 'Cloud database (D1) is not configured yet.' }, 503);
  }

  let payload: { email?: string };
  try {
    payload = await context.request.json();
  } catch {
    return jsonResponse({ error: 'Invalid JSON request body.' }, 400);
  }

  const email = normalizeEmail(payload.email ?? '');
  if (!isValidEmail(email)) {
    return jsonResponse({ error: 'Please enter a valid email address.' }, 400);
  }

  const user = await db
    .prepare('SELECT id FROM users WHERE email = ?')
    .bind(email)
    .first<{ id: string }>();

  if (!user) {
    return jsonResponse({ error: 'No account found for that email. Sign up first.' }, 404);
  }

  // Enforce 45s cooldown, per-email hourly cap, and global safety cap
  const rateCheck = await checkEmailCodeRateLimits(db, email, 45);
  if (!rateCheck.ok) {
    return jsonResponse({ error: rateCheck.error }, rateCheck.status);
  }

  const code = generateSixDigitCode();
  const codeHash = await sha256Hex(`${email}:${code}`);
  const nowIso = new Date().toISOString();
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();

  await db
    .prepare('UPDATE email_codes SET consumed = 1 WHERE email = ? AND consumed = 0')
    .bind(email)
    .run();

  await db
    .prepare(
      `INSERT INTO email_codes (id, email, code_hash, purpose, expires_at, attempts, consumed, created_at)
       VALUES (?, ?, ?, 'verify', ?, 0, 0, ?)`
    )
    .bind(`code_${randomHex(8)}`, email, codeHash, expiresAt, nowIso)
    .run();

  const mailResult = await sendVerificationCodeEmail(context.env, email, code);
  if (!mailResult.sent) {
    return jsonResponse(
      { error: mailResult.error ?? 'Could not send verification email.' },
      503
    );
  }

  return jsonResponse({
    ok: true,
    message: `Sent a fresh 6-digit code to ${email}.`,
  });
}
