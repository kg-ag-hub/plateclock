import { getAuthenticatedUserWithRefresh, jsonResponse, type Env } from '../../_shared/auth';

export async function onRequestGet(context: { request: Request; env: Env }): Promise<Response> {
  const { user, refreshedCookie } = await getAuthenticatedUserWithRefresh(
    context.request,
    context.env
  );
  return jsonResponse(
    {
      user,
      configured: {
        db: Boolean(context.env.DB),
        email: Boolean(context.env.RESEND_API_KEY?.trim()),
      },
    },
    200,
    refreshedCookie ? { 'Set-Cookie': refreshedCookie } : undefined
  );
}
