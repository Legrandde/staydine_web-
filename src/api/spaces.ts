import { api } from './client';
import type { HostVenues, MeResponse } from '../types';

/* Personal spaces API. The server decides the role and the spaces; never trust the local copy. */

/** GET /me — fresh user (role, email verification…) and the spaces it may open. */
export async function fetchMe() {
  return (await api.get<MeResponse>('me')).data;
}

/** PATCH /me — profile fields only (name, phone). */
export async function updateMe(patch: { name?: string; phone?: string | null }) {
  return (await api.patch<MeResponse>('me', patch)).data;
}

/** DELETE /account — anonymises the account; requires the current password. */
export async function deleteAccount(password: string) {
  return (await api.delete<{ message: string }>('account', { data: { password } })).data;
}

/** GET /host/venues — host/admin only (403 otherwise). */
export async function fetchHostVenues() {
  return (await api.get<HostVenues>('host/venues')).data;
}
