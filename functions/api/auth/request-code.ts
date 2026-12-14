import {
  assertSameOrigin,
  checkEmailCodeRateLimits,
  enforceTaggedUsername,
  generateSixDigitCode,
  isValidEmail,
  jsonResponse,
  normalizeEmail,
  randomHex,
  randomThreeDigitTag,
  requireDb,
  sanitizeUsernameBase,
  sha256Hex,
  type Env,
} from '../../_shared/auth';
import { sendVerificationCodeEmail } from '../../_shared/email';

export async function onRequestPost(context: { request: Request; env: Env }): Promise<Response> {
  const originErr = assertSameOrigin(context.request);
  if (originErr) return originErr;

  const db = requireDb(context.env);
  if (!db) {
    return jsonResponse(
      {
        error:
          'Cloud database (D1) is not bound yet. Connect plateclock-db in Cloudflare Pages to enable cloud login.',
        code: 'DB_NOT_CONFIGURED',
      },
      503
    );
  }

  let payload: {
    email?: string;
    username?: string;
    consentAccepted?: boolean;
    mode?: 'signin' | 'signup';
  };
  try {
    payload = await context.request.json();
  } catch {
    return jsonResponse({ error: 'Invalid JSON request body.' }, 400);
  }

  const email = normalizeEmail(payload.email ?? '');
  if (!isValidEmail(email)) {
    return jsonResponse({ error: 'Please enter a valid email address.' }, 400);
  }

  const mode = payload.mode === 'signin' || payload.mode === 'signup' ? payload.mode : undefined;
  const nowIso = new Date().toISOString();

  // Check if user already exists
  const existing = await db
    .prepare('SELECT id, username, email_verified FROM users WHERE email = ?')
    .bind(email)
    .first<{ id: string; username: string; email_verified: number }>();

  if (mode === 'signin' && !existing) {
    return jsonResponse(
      {
        error: 'No PlateClock account found for that email yet. Switch to New User to create one.',
        code: 'ACCOUNT_NOT_FOUND',
      },
      404
    );
  }

  if (mode === 'signup' && existing) {
    return jsonResponse(
      {
        error: 'An account already exists for that email. Switch to Existing Sign In to get your login code.',
        code: 'ACCOUNT_EXISTS',
      },
      409
    );
  }

  if (!existing && !payload.consentAccepted) {
    return jsonResponse(
      {
        error: 'Please check the Data Disclosure & Privacy Policy box to create your account.',
        code: 'CONSENT_REQUIRED',
      },
      400
    );
  }

  // Enforce per-email cooldown, hourly cap, and global safety cap
  const rateCheck = await checkEmailCodeRateLimits(db, email, 30);
  if (!rateCheck.ok) {
    return jsonResponse({ error: rateCheck.error }, rateCheck.status);
  }

  let username = existing?.username ?? '';
  if (!existing) {
    const emailFallback = sanitizeUsernameBase(email.split('@')[0] ?? '') || 'athlete';
    username = enforceTaggedUsername(payload.username ?? '', emailFallback);
    const basePart = username.replace(/_\d{3}$/, '');

    // Guarantee uniqueness by re-rolling the 3-digit tag if already taken
    for (let attempt = 0; attempt < 6; attempt++) {
      const taken = await db
        .prepare('SELECT id FROM users WHERE username = ?')
        .bind(username)
        .first<{ id: string }>();
      if (!taken) break;
      username = `${basePart}_${randomThreeDigitTag()}`;
    }

    await db
      .prepare(
        `INSERT INTO users (id, email, email_verified, username, consent_accepted_at, consent_version, created_at, updated_at)
         VALUES (?, ?, 0, ?, ?, '2026-12-13', ?, ?)`
      )
      .bind(`usr_${randomHex(12)}`, email, username, nowIso, nowIso, nowIso)
      .run();
  }

  // Issue cryptographically random 6-digit login/verification code (15-min TTL)
  const code = generateSixDigitCode();
  const codeHash = await sha256Hex(`${email}:${code}`);
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();

  await db
    .prepare('UPDATE email_codes SET consumed = 1 WHERE email = ? AND consumed = 0')
    .bind(email)
    .run();

  await db
    .prepare(
      `INSERT INTO email_codes (id, email, code_hash, purpose, expires_at, attempts, consumed, created_at)
       VALUES (?, ?, ?, 'signin', ?, 0, 0, ?)`
    )
    .bind(`code_${randomHex(8)}`, email, codeHash, expiresAt, nowIso)
    .run();

  const mailResult = await sendVerificationCodeEmail(context.env, email, code);
  if (!mailResult.sent) {
    return jsonResponse(
      {
        error: mailResult.error ?? 'Could not send login code email.',
        code: 'EMAIL_NOT_CONFIGURED',
      },
      503
    );
  }

  return jsonResponse({
    ok: true,
    email,
    username,
    isNewAccount: !existing,
    message: `We emailed a 6-digit login code to ${email}.`,
  });
}
