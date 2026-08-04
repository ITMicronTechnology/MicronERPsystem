const BASE = (import.meta.env.VITE_API_BASE as string | undefined) ?? 'http://localhost:8080';

/** Typed fetch wrapper. Attaches the JWT and handles expired sessions. */
export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem('token');
  const res = await fetch(BASE + path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {})
    }
  });

  if (res.status === 401 || res.status === 403) {
    // 403 can also mean "logged in but lacking the role" - surface a clear message
    const body = await res.json().catch(() => null);
    throw new Error(body?.error || 'You do not have permission for this action (403).');
  }
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(body.error || 'Request failed');
  }
  const text = await res.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

export const get   = <T,>(p: string) => api<T>(p);
export const post  = <T,>(p: string, body?: unknown) => api<T>(p, { method: 'POST', body: body ? JSON.stringify(body) : undefined });
export const put   = <T,>(p: string, body?: unknown) => api<T>(p, { method: 'PUT', body: body ? JSON.stringify(body) : undefined });
export const patch = <T,>(p: string) => api<T>(p, { method: 'PATCH' });
export const del   = (p: string) => api<void>(p, { method: 'DELETE' });
