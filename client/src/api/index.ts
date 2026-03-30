const API_BASE = '/api';

async function request<T>(method: string, path: string, body?: any, sessionId?: string): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (sessionId) headers['X-Session-Id'] = sessionId;

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    const err: any = new Error(data.message || `HTTP ${res.status}`);
    err.status = res.status;
    err.code = data.error;
    err.data = data;
    throw err;
  }

  return res.json();
}

export const api = {
  get: <T>(path: string, sessionId?: string) => request<T>('GET', path, undefined, sessionId),
  post: <T>(path: string, body?: any, sessionId?: string) => request<T>('POST', path, body, sessionId),
  delete: <T>(path: string, sessionId?: string) => request<T>('DELETE', path, undefined, sessionId),
};
