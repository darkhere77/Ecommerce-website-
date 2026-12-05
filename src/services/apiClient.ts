import { auth } from '../lib/firebase';
import type { ApiResponse } from '../types';
import { fail, ok } from './storage';

export async function getAuthToken(): Promise<string | null> {
  const currentUser = auth.currentUser;
  if (!currentUser) return null;
  try {
    return await currentUser.getIdToken();
  } catch {
    return null;
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit & { requireAuth?: boolean } = {}
): Promise<ApiResponse<T>> {
  const { requireAuth = false, headers: customHeaders, ...rest } = options;

  try {
    const token = await getAuthToken();
    if (requireAuth && !token) {
      return fail('Please sign in with Google to continue.');
    }

    const headers: Record<string, string> = {
      ...(rest.body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(customHeaders as Record<string, string> | undefined),
    };

    const response = await fetch(path, {
      ...rest,
      headers,
    });

    const contentType = response.headers.get('content-type') || '';
    const isJson = contentType.includes('application/json');
    const payload = isJson ? ((await response.json()) as Record<string, unknown>) : null;

    if (!response.ok) {
      const msg =
        (payload && typeof payload.error === 'string' && payload.error) ||
        (payload && typeof payload.message === 'string' && payload.message) ||
        `Request failed (${response.status})`;
      return fail(msg);
    }

    return ok(payload as T);
  } catch {
    return fail('Network error. Please check your connection and try again.');
  }
}
