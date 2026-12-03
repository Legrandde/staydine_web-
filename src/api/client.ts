import axios from 'axios';
import { HOTELS_CATALOG, RESTAURANTS_CATALOG } from '../data/catalog';
import { API_TIMEOUT_MS, ENDPOINTS, normalizeBaseUrl, toApiError } from '../shared/apiContract';
import type { AccountExport, ApiVerifyResponse } from '../shared/apiContract';
import type { AuthUser, Hotel, MenuItem, Restaurant, RestaurantTable, RoomType } from '../types';

export { ApiError, isApiErrorKind, toApiError } from '../shared/apiContract';
export type { ApiErrorKind } from '../shared/apiContract';

const BASE_URL = normalizeBaseUrl(import.meta.env.VITE_API_URL || 'http://localhost:8000/api', import.meta.env.DEV);

export const api = axios.create({
  baseURL: BASE_URL,
  timeout: API_TIMEOUT_MS,
  headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
});

let onUnauthorized: (() => void) | null = null;

/** Registered by the session hook so an expired or revoked token signs the user out everywhere. */
export function setUnauthorizedHandler(handler: (() => void) | null) {
  onUnauthorized = handler;
}

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const isLogout = String(error?.config?.url ?? '').startsWith(ENDPOINTS.logout);
    if (error?.response?.status === 401 && hasAuthToken() && !isLogout) onUnauthorized?.();
    return Promise.reject(error);
  }
);

export function setAuthToken(token: string | null) {
  if (token) api.defaults.headers.common.Authorization = `Bearer ${token}`;
  else delete api.defaults.headers.common.Authorization;
}

export function hasAuthToken(): boolean {
  return Boolean(api.defaults.headers.common.Authorization);
}

/** User-facing French message from the shared error model (same rules as the mobile app). */
export function extractError(error: unknown, fallback: string): string {
  return toApiError(error, fallback).message;
}

export function isUnauthorized(error: unknown): boolean {
  return toApiError(error).kind === 'unauthorized';
}

/** 404: unknown resource, or one this account may not see (the API never answers 403 there). */
export function isNotFound(error: unknown): boolean {
  return toApiError(error).kind === 'not_found';
}

/** Returns the numeric GuestHub id, or null for local demo ids such as "hotel-1". */
export function toApiId(id: string | number): number | null {
  return /^\d+$/.test(String(id)) ? Number(id) : null;
}

/* ---------------------------------- Catalog ---------------------------------- */

type Raw = Record<string, unknown>;

function mapRoom(raw: Raw): RoomType {
  const type = String(raw.type || 'Chambre');
  return {
    id: String(raw.id),
    name: raw.room_number ? `${type} n° ${String(raw.room_number)}` : type,
    bedding: type,
    maxGuests: Number(raw.capacity) || 2,
    sizeSqm: 0,
    pricePerNight: Number(raw.price) || 0,
    breakfastIncluded: false,
  };
}

export async function fetchHotels(): Promise<{ items: Hotel[]; offline: boolean }> {
  try {
    const res = await api.get<Raw[]>('hotels');
    if (!Array.isArray(res.data) || res.data.length === 0) {
      return { items: HOTELS_CATALOG, offline: true };
    }
    const items = res.data.map((raw, idx) => {
      const fb = HOTELS_CATALOG[idx % HOTELS_CATALOG.length];
      const rooms = Array.isArray(raw.rooms) ? (raw.rooms as Raw[]).map(mapRoom) : [];
      return {
        ...fb,
        id: String(raw.id ?? fb.id),
        name: String(raw.name || fb.name),
        description: String(raw.description || fb.description),
        address: String(raw.address || fb.address),
        city: String(raw.city || fb.city),
        rating: Number(raw.rating) || fb.rating,
        rooms: rooms.length ? rooms : fb.rooms,
        pricePerNight: rooms.length
          ? Math.min(...rooms.map((r) => r.pricePerNight))
          : fb.pricePerNight,
      };
    });
    return { items, offline: false };
  } catch {
    return { items: HOTELS_CATALOG, offline: true };
  }
}

export async function fetchRestaurants(): Promise<{ items: Restaurant[]; offline: boolean }> {
  try {
    const res = await api.get<Raw[]>('restaurants');
    if (!Array.isArray(res.data) || res.data.length === 0) {
      return { items: RESTAURANTS_CATALOG, offline: true };
    }
    const items = res.data.map((raw, idx) => {
      const fb = RESTAURANTS_CATALOG[idx % RESTAURANTS_CATALOG.length];
      return {
        ...fb,
        id: String(raw.id ?? fb.id),
        name: String(raw.name || fb.name),
        description: String(raw.description || fb.description),
        address: String(raw.address || fb.address),
        city: String(raw.city || fb.city),
        phone: String(raw.phone || fb.phone),
      };
    });
    return { items, offline: false };
  } catch {
    return { items: RESTAURANTS_CATALOG, offline: true };
  }
}

/** GET restaurants/{id}: real tables and menu items (with server ids) of a restaurant. */
export async function fetchRestaurantDetail(
  id: number,
  fallbackImage: string
): Promise<{ tables: RestaurantTable[]; menu: MenuItem[] }> {
  const res = await api.get<Raw>(`restaurants/${id}`);
  const rawTables = (res.data.tables as Raw[] | undefined) ?? [];
  const rawMenu = ((res.data.menu_items ?? res.data.menuItems) as Raw[] | undefined) ?? [];
  return {
    tables: rawTables.map((t) => ({
      id: Number(t.id),
      table_number: Number(t.table_number),
      capacity: Number(t.capacity) || 0,
    })),
    menu: rawMenu
      .filter((m) => m.available !== false && m.available !== 0)
      .map((m) => ({
        id: String(m.id),
        category: 'Carte',
        name: String(m.name || 'Plat'),
        description: String(m.description || ''),
        price: Number(m.price) || 0,
        image: fallbackImage,
      })),
  };
}

/* ------------------------------- Auth & security ------------------------------ */

export async function loginApi(email: string, password: string, totpCode?: string) {
  const res = await api.post<{ token?: string; user?: AuthUser; requires_totp?: boolean }>('login', {
    email,
    password,
    ...(totpCode ? { totp_code: totpCode } : {}),
  });
  return { status: res.status, data: res.data };
}

export async function registerApi(name: string, email: string, password: string) {
  const res = await api.post<{
    token: string;
    user: AuthUser;
    requires_email_verification?: boolean;
    dev_otp?: string;
  }>('register', { name, email, password, password_confirmation: password });
  return res.data;
}

export async function logoutApi() {
  try {
    await api.post('logout');
  } catch {
    // Token already invalid or server offline: the local session is cleared anyway.
  } finally {
    setAuthToken(null);
  }
}

export async function verifyEmailOtpApi(code: string) {
  return (await api.post<{ user: AuthUser }>('auth/otp/verify', { code })).data.user;
}

export async function sendEmailOtpApi() {
  return (await api.post<{ message: string; dev_otp?: string }>('auth/otp/send')).data;
}

export async function setupTotpApi() {
  return (await api.post<{ secret: string; otpauth: string }>('auth/totp/setup')).data;
}

export async function enableTotpApi(code: string) {
  return (await api.post<{ user: AuthUser }>('auth/totp/enable', { code })).data.user;
}

/** Needs both factors: the current TOTP code and the account password. */
export async function disableTotpApi(code: string, password: string) {
  return (await api.post<{ user: AuthUser }>(ENDPOINTS.totpDisable, { code, password })).data.user;
}

/** Revokes every token of the account (lost or stolen device), this one included. */
export async function logoutAllApi() {
  return (await api.post<{ message: string }>(ENDPOINTS.logoutAll)).data;
}

/** Everything GuestHub stores about the account (data-subject access right). */
export async function exportAccountApi() {
  return (await api.get<AccountExport>(ENDPOINTS.accountExport)).data;
}

/** Host/admin only: the server answers 403 for regular client accounts. */
export async function verifyQrApi(code: string, checkIn = false) {
  const res = await api.post<ApiVerifyResponse>(ENDPOINTS.verifyPass, { code, check_in: checkIn });
  return res.data;
}
