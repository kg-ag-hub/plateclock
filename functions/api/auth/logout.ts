import {
  assertSameOrigin,
  buildClearSessionCookie,
  jsonResponse,
  parseCookie,
  requireDb,
  SESSION_COOKIE_NAME,
  sha256Hex,
  type Env,
} from '../../_shared/auth';

export async function onRequestPost(context: { request: Request; env: Env }): Promise<Response> {
  const originErr = assertSameOrigin(context.request);
  if (originErr) return originErr;

  const db = requireDb(context.env);
  const rawToken = parseCookie(context.request.headers.get('Cookie'), SESSION_COOKIE_NAME);

  if (db && rawToken) {
    const tokenHash = await sha256Hex(rawToken);
    await db.prepare('DELETE FROM auth_sessions WHERE token_hash = ?').bind(tokenHash).run();
  }

  return jsonResponse({ ok: true }, 200, {
    'Set-Cookie': buildClearSessionCookie(context.request.url),
  });
}
