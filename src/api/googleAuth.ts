import { api } from './client';
import { ENDPOINTS, type LoginResponse } from '../shared/apiContract';

/**
 * Google One Tap / "Sign in with Google": sends the Google ID token (`credential`) to GuestHub,
 * which verifies it server-side and answers like POST /login (token, or 202 `requires_totp`).
 */
export async function googleOneTapApi(credential: string, totpCode?: string): Promise<LoginResponse> {
  const body = { credential, ...(totpCode ? { totp_code: totpCode } : {}) };
  return (await api.post<LoginResponse>(ENDPOINTS.googleOneTap, body)).data;
}
