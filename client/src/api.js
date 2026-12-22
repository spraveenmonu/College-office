import { handleLocalApi, resetHardcodedDemoData } from './mockBackend.js';

const TOKEN_KEY = 'grace_office_token';
const USER_KEY = 'grace_office_user';

// Default: Standalone Hardcoded Mode (runs 100% in browser, zero backend needed).
// Set VITE_USE_REMOTE_API=true to connect to the Express/SQLite server instead.
const USE_REMOTE_API = import.meta.env?.VITE_USE_REMOTE_API === 'true';
const API_BASE = import.meta.env?.VITE_API_URL || '';

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY) || '';
}

export function getStoredUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setSession(token, user) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export { resetHardcodedDemoData };

export async function apiRequest(path, options = {}) {
  if (!USE_REMOTE_API) {
    return handleLocalApi(path, options, getStoredUser());
  }

  const token = getStoredToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await response.json() : null;

  if (!response.ok) {
    const err = new Error(data?.error || `Request failed (${response.status})`);
    err.status = response.status;
    err.payload = data;
    throw err;
  }
  return data;
}
