// api.js — cliente HTTP
const API_BASE = '/api';

let accessToken = localStorage.getItem('access_token');
let refreshToken = localStorage.getItem('refresh_token');

export function setTokens(access, refresh) {
  accessToken = access;
  refreshToken = refresh;
  if (access) localStorage.setItem('access_token', access); else localStorage.removeItem('access_token');
  if (refresh) localStorage.setItem('refresh_token', refresh); else localStorage.removeItem('refresh_token');
}

export function getAccessToken() { return accessToken; }

async function refreshAccess() {
  if (!refreshToken) return false;
  try {
    const r = await fetch(`${API_BASE}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: refreshToken }),
    });
    if (!r.ok) return false;
    const data = await r.json();
    accessToken = data.access_token;
    localStorage.setItem('access_token', accessToken);
    return true;
  } catch { return false; }
}

export async function api(path, options = {}) {
  const opts = { ...options, headers: { 'Content-Type': 'application/json', ...(options.headers || {}) } };
  if (accessToken) opts.headers.Authorization = `Bearer ${accessToken}`;
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(opts.method || 'GET')) {
    if (!opts.headers['X-Client-Request-Id']) opts.headers['X-Client-Request-Id'] = crypto.randomUUID();
  }

  let r = await fetch(`${API_BASE}${path}`, opts);
  if (r.status === 401 && refreshToken) {
    const refreshed = await refreshAccess();
    if (refreshed) {
      opts.headers.Authorization = `Bearer ${accessToken}`;
      r = await fetch(`${API_BASE}${path}`, opts);
    }
  }
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw { status: r.status, ...data };
  return data;
}

export const apiGet = (p) => api(p);
export const apiPost = (p, body) => api(p, { method: 'POST', body: JSON.stringify(body) });
export const apiPatch = (p, body) => api(p, { method: 'PATCH', body: JSON.stringify(body) });
export const apiDelete = (p) => api(p, { method: 'DELETE' });
