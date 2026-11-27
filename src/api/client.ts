import axios from 'axios';
import { HOTELS_CATALOG, RESTAURANTS_CATALOG } from '../data/catalog';
import type { AuthUser, Hotel, PaymentMethod, Restaurant } from '../types';

const BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:8000/api').replace(/\/+$/, '') + '/';

export const api = axios.create({
  baseURL: BASE_URL,
  timeout: 4500,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

export function setAuthToken(token: string | null) {
  if (token) {
    api.defaults.headers.common.Authorization = `Bearer ${token}`;
  } else {
    delete api.defaults.headers.common.Authorization;
  }
}

export function extractError(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { message?: string; errors?: Record<string, string[]> } | undefined;
    if (error.response?.status === 429) {
      return data?.message || 'Trop de tentatives. Patientez 1 minute.';
    }
    if (data?.errors) {
      const first = Object.values(data.errors)[0];
      if (Array.isArray(first) && first[0]) return first[0];
    }
    if (data?.message) return data.message;
    if (!error.response) return 'Serveur GuestHub injoignable (port 8000).';
  }
  return fallback;
}

export async function fetchRestaurants(): Promise<Restaurant[]> {
  try {
    const res = await api.get<Array<Record<string, unknown>>>('restaurants');
    if (!Array.isArray(res.data) || res.data.length === 0) return RESTAURANTS_CATALOG;
    return res.data.map((raw, idx) => {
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
  } catch {
    return RESTAURANTS_CATALOG;
  }
}

export async function fetchHotels(): Promise<Hotel[]> {
  try {
    const res = await api.get<Array<Record<string, unknown>>>('hotels');
    if (!Array.isArray(res.data) || res.data.length === 0) return HOTELS_CATALOG;
    return res.data.map((raw, idx) => {
      const fb = HOTELS_CATALOG[idx % HOTELS_CATALOG.length];
      return {
        ...fb,
        id: String(raw.id ?? fb.id),
        name: String(raw.name || fb.name),
        description: String(raw.description || fb.description),
        address: String(raw.address || fb.address),
        city: String(raw.city || fb.city),
        rating: Number(raw.rating ?? fb.rating),
      };
    });
  } catch {
    return HOTELS_CATALOG;
  }
}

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
    // ignore offline
  } finally {
    setAuthToken(null);
  }
}

export async function verifyEmailOtpApi(code: string) {
  const res = await api.post<{ user: AuthUser }>('auth/otp/verify', { code });
  return res.data.user;
}

export async function sendEmailOtpApi() {
  const res = await api.post<{ message: string; dev_otp?: string }>('auth/otp/send');
  return res.data;
}

export async function setupTotpApi() {
  const res = await api.post<{ secret: string; otpauth: string }>('auth/totp/setup');
  return res.data;
}

export async function enableTotpApi(code: string) {
  const res = await api.post<{ user: AuthUser }>('auth/totp/enable', { code });
  return res.data.user;
}

export async function disableTotpApi(code: string) {
  const res = await api.post<{ user: AuthUser }>('auth/totp/disable', { code });
  return res.data.user;
}

export async function submitHotelBookingApi(payload: {
  room_id: number | string;
  booking_code: string;
  check_in_date: string;
  check_out_date: string;
  guests: number;
  total_price: number;
  payment_method: PaymentMethod;
}) {
  try {
    await api.post('hotel-reservations', {
      room_id: Number(payload.room_id) || 1,
      booking_code: payload.booking_code,
      check_in_date: payload.check_in_date,
      check_out_date: payload.check_out_date,
      guests: payload.guests,
      total_price: payload.total_price,
    });
    if (payload.payment_method !== 'on_site') {
      await api.post('payments', {
        amount: payload.total_price,
        payment_method: payload.payment_method,
      });
    }
    return true;
  } catch {
    return false;
  }
}

export async function submitTableBookingApi(payload: {
  restaurant_id: string;
  booking_code: string;
  date: string;
  time: string;
  guests: number;
  preOrderTotal: number;
}) {
  try {
    await api.post('table-reservations', {
      table_id: Number(payload.restaurant_id) || 1,
      booking_code: payload.booking_code,
      reservation_date: payload.date,
      reservation_time: payload.time,
      number_of_people: payload.guests,
    });
    if (payload.preOrderTotal > 0) {
      await api.post('orders', {
        restaurant_id: Number(payload.restaurant_id) || 1,
        total_price: payload.preOrderTotal,
      });
    }
    return true;
  } catch {
    return false;
  }
}

export async function verifyQrApi(code: string, checkIn = false) {
  const res = await api.post<{ found: boolean; kind?: string; reservation?: Record<string, unknown> }>(
    'reservations/verify',
    { code, check_in: checkIn }
  );
  return res.data;
}
