import {
  assertSameOrigin,
  buildClearSessionCookie,
  getAuthenticatedUser,
  jsonResponse,
  requireDb,
  type Env,
} from '../_shared/auth';

export async function onRequestDelete(context: { request: Request; env: Env }): Promise<Response> {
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

  await db.batch([
    db.prepare('DELETE FROM workout_sessions WHERE user_id = ?').bind(user.id),
    db.prepare('DELETE FROM user_state WHERE user_id = ?').bind(user.id),
    db.prepare('DELETE FROM auth_sessions WHERE user_id = ?').bind(user.id),
    db.prepare('DELETE FROM email_codes WHERE email = ?').bind(user.email),
    db.prepare('DELETE FROM users WHERE id = ?').bind(user.id),
  ]);

  return jsonResponse({ ok: true, deleted: true }, 200, {
    'Set-Cookie': buildClearSessionCookie(context.request.url),
  });
}
