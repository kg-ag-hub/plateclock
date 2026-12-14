import type { AppSettings, ExerciseDef, WorkoutRoutine, WorkoutSession } from '../types';

export interface CloudUser {
  id: string;
  email: string;
  username: string;
  emailVerified: boolean;
  consentAcceptedAt: string;
}

export interface CloudMeResponse {
  user: CloudUser | null;
  configured: {
    db: boolean;
    email: boolean;
  };
}

export interface CloudSyncState {
  hasCloudData: boolean;
  settings: Partial<AppSettings> | null;
  routines: WorkoutRoutine[] | null;
  customExercises: ExerciseDef[] | null;
  sessions: WorkoutSession[];
  updatedAt: string | null;
}

export class CloudApiError extends Error {
  code?: string;
  status: number;
  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'CloudApiError';
    this.status = status;
    this.code = code;
  }
}

async function apiFetch<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
    ...init,
  });

  const data = (await res.json().catch(() => ({}))) as T & { error?: string; code?: string };
  if (!res.ok) {
    throw new CloudApiError(data.error || `Request failed (${res.status})`, res.status, data.code);
  }
  return data;
}

export async function fetchCloudMe(): Promise<CloudMeResponse> {
  try {
    return await apiFetch<CloudMeResponse>('/api/auth/me', { method: 'GET' });
  } catch {
    return { user: null, configured: { db: false, email: false } };
  }
}

export async function requestEmailLoginCode(params: {
  email: string;
  username?: string;
  consentAccepted?: boolean;
  mode: 'signin' | 'signup';
}) {
  return apiFetch<{
    ok: boolean;
    email: string;
    username: string;
    isNewAccount: boolean;
    message: string;
  }>('/api/auth/request-code', {
    method: 'POST',
    body: JSON.stringify(params),
  });
}

export async function verifyEmailCode(email: string, code: string) {
  return apiFetch<{ ok: boolean; user: CloudUser }>('/api/auth/verify', {
    method: 'POST',
    body: JSON.stringify({ email, code }),
  });
}

export async function resendVerificationCode(email: string) {
  return apiFetch<{ ok: boolean; message: string }>('/api/auth/resend', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
}

export async function logoutCloudAccount() {
  return apiFetch<{ ok: boolean }>('/api/auth/logout', { method: 'POST' });
}

export async function pullCloudState(): Promise<CloudSyncState> {
  return apiFetch<CloudSyncState>('/api/sync', { method: 'GET' });
}

export async function pushCloudState(payload: {
  settings: AppSettings;
  routines: WorkoutRoutine[];
  customExercises: ExerciseDef[];
  sessions: WorkoutSession[];
  deletedSessionIds?: string[];
  clearAllSessions?: boolean;
}) {
  return apiFetch<{ ok: boolean; updatedAt: string; syncedSessions: number }>('/api/sync', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function deleteCloudAccount() {
  return apiFetch<{ ok: boolean; deleted: boolean }>('/api/account', {
    method: 'DELETE',
  });
}
