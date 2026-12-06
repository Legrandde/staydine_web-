import axios from 'axios';
import { API_TIMEOUT_MS, normalizeBaseUrl } from '../shared/apiContract';
import type { AuthUser } from '../types';

/*
 * Admin application HTTP layer: its own axios instance (same API base URL, admin token only) and
 * its own session, kept in sessionStorage (closed with the tab) and dropped at `expires_at`.
 * It never reads nor writes the public site's token.
 */

/* ------------------------------------------------------------------ Contract (typed locally) */

/** `POST admin/auth/login` body: the 2FA code is always required. */
export interface AdminLoginInput {
  email: string;
  password: string;
  totp_code: string;
}

/** `POST admin/auth/login` → session (`expires_at`: ISO date-time). */
export interface AdminSession {
  token: string;
  user: AuthUser;
  expires_at: string;
}

/** Machine codes of the admin auth errors (`code` field of the error body). */
export type AdminErrorCode = 'admin_totp_required' | 'admin_ip_denied' | 'admin_session_required';

/** One row of `GET admin/audit-logs` (admin requests journal). */
export interface AdminAuditLog {
  id: number;
  user: { id: number; name: string; email: string } | null;
  method: string;
  path: string;
  ip: string | null;
  status?: number | null;
  created_at: string;
}

export interface AdminAuditLogsResponse {
  data: AdminAuditLog[];
  meta: { page: number; last_page: number; total: number };
}

export const ADMIN_ENDPOINTS = {
  login: 'admin/auth/login',
  logout: 'admin/auth/logout',
  auditLogs: 'admin/audit-logs',
} as const;

/* ------------------------------------------------------------------ Session (sessionStorage) */

const SESSION_KEY = 'staydine_admin_session';
let current: AdminSession | null = null;

function isValid(session: AdminSession | null): session is AdminSession {
  return Boolean(session?.token && session.user && Date.parse(session.expires_at) > Date.now());
}

/** Session saved in this tab, if still valid (an expired one is removed). */
export function loadAdminSession(): AdminSession | null {
  try {
    const saved = JSON.parse(sessionStorage.getItem(SESSION_KEY) ?? 'null') as AdminSession | null;
    current = isValid(saved) ? saved : null;
  } catch {
    current = null;
  }
  if (!current) sessionStorage.removeItem(SESSION_KEY);
  return current;
}

export function saveAdminSession(session: AdminSession) {
  current = session;
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export function clearAdminSession() {
  current = null;
  sessionStorage.removeItem(SESSION_KEY);
}

/* ------------------------------------------------------------------ HTTP client */

export const adminHttp = axios.create({
  baseURL: normalizeBaseUrl(import.meta.env.VITE_API_URL || 'http://localhost:8000/api', import.meta.env.DEV),
  timeout: API_TIMEOUT_MS,
  headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
});

adminHttp.interceptors.request.use((config) => {
  if (current) config.headers.set('Authorization', `Bearer ${current.token}`);
  return config;
});

let onSessionLost: (() => void) | null = null;

/** Registered by AdminApp: a 401 (`admin_session_required`, expired or revoked token) signs out. */
export function setSessionLostHandler(handler: (() => void) | null) {
  onSessionLost = handler;
}

adminHttp.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = String(error?.config?.url ?? '');
    const isAuthCall = url.startsWith(ADMIN_ENDPOINTS.login) || url.startsWith(ADMIN_ENDPOINTS.logout);
    if (error?.response?.status === 401 && current && !isAuthCall) onSessionLost?.();
    return Promise.reject(error);
  }
);

/** `code` (or `error`) field of an admin API error body, if any. */
export function adminErrorCode(error: unknown): AdminErrorCode | string | null {
  const data = (error as { response?: { data?: { code?: unknown; error?: unknown } } } | null)?.response?.data;
  const code = data?.code ?? data?.error;
  return typeof code === 'string' ? code : null;
}

export function httpStatus(error: unknown): number | null {
  return (error as { response?: { status?: number } } | null)?.response?.status ?? null;
}

/* ------------------------------------------------------------------ Calls */

export async function adminLoginApi(input: AdminLoginInput) {
  return (await adminHttp.post<AdminSession>(ADMIN_ENDPOINTS.login, input)).data;
}

/** Revokes the admin token server-side; the local session is cleared whatever happens. */
export async function adminLogoutApi() {
  try {
    await adminHttp.post(ADMIN_ENDPOINTS.logout);
  } catch {
    // Token already expired or server offline.
  } finally {
    clearAdminSession();
  }
}

type Raw = Record<string, unknown>;

/** Tolerates Laravel's paginator shapes (`meta.current_page` or top-level `current_page`). */
export async function fetchAdminAuditLogs(params: { page?: number; q?: string; method?: string }): Promise<AdminAuditLogsResponse> {
  const body = (await adminHttp.get<Raw>(ADMIN_ENDPOINTS.auditLogs, { params })).data;
  const meta = (body.meta as Raw | undefined) ?? body;
  const rows = Array.isArray(body.data) ? (body.data as Raw[]) : [];
  return {
    data: rows.map((raw) => {
      const user = raw.user as Raw | null | undefined;
      return {
        id: Number(raw.id),
        user: user ? { id: Number(user.id), name: String(user.name ?? ''), email: String(user.email ?? '') } : null,
        method: String(raw.method ?? '').toUpperCase(),
        path: String(raw.path ?? raw.url ?? ''),
        ip: raw.ip != null ? String(raw.ip) : raw.ip_address != null ? String(raw.ip_address) : null,
        status: raw.status != null ? Number(raw.status) : null,
        created_at: String(raw.created_at ?? ''),
      };
    }),
    meta: {
      page: Number(meta.page ?? meta.current_page) || 1,
      last_page: Number(meta.last_page) || 1,
      total: Number(meta.total) || rows.length,
    },
  };
}
