import { api } from './client';
import { ENDPOINTS, venueReviewsPath } from '../shared/apiContract';
import type {
  ApiReservationStatus,
  HostReservation,
  HostReservationAction,
  HostReview,
  MyReviewsResponse,
  NotificationsResponse,
  VenueReview,
  VenueReviewsResponse,
} from '../shared/apiContract';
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

/* ------------------------------------------------------------------ Pro: bookings received */

export interface HostReservationFilters {
  status?: ApiReservationStatus;
  from?: string;
  to?: string;
}

/** GET /host/reservations — bookings of the host's venues (admins: all), soonest first. */
export async function fetchHostReservations(filters: HostReservationFilters = {}) {
  const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v));
  return (await api.get<{ data: HostReservation[] }>(ENDPOINTS.hostReservations, { params })).data.data;
}

/** PATCH /host/reservations/{code} — confirm, cancel (reason required) or no_show. */
export async function hostReservationAction(code: string, action: HostReservationAction, reason?: string) {
  const body = { action, ...(reason ? { reason } : {}) };
  return (await api.patch<{ data: HostReservation }>(`${ENDPOINTS.hostReservations}/${encodeURIComponent(code)}`, body)).data.data;
}

/* ------------------------------------------------------------------ Client: notification center */

export async function fetchNotifications() {
  return (await api.get<NotificationsResponse>(ENDPOINTS.myNotifications)).data;
}

export async function markNotificationRead(id: string) {
  return (await api.post<{ unread_count: number }>(`${ENDPOINTS.myNotifications}/${encodeURIComponent(id)}/read`)).data;
}

export async function markAllNotificationsRead() {
  return (await api.post<{ unread_count: number }>(`${ENDPOINTS.myNotifications}/read-all`)).data;
}

/* ------------------------------------------------------------------ Verified reviews */

/** Public: published reviews of an API venue, with average and count. */
export async function fetchVenueReviews(kind: 'hotel' | 'restaurant', venueId: number) {
  return (await api.get<VenueReviewsResponse>(venueReviewsPath(kind, venueId))).data;
}

/** My reviews and the checked-in bookings I can still review. */
export async function fetchMyReviews() {
  return (await api.get<MyReviewsResponse>(ENDPOINTS.myReviews)).data;
}

export async function postReview(bookingCode: string, rating: number, comment: string) {
  const body = { booking_code: bookingCode, rating, ...(comment.trim() ? { comment: comment.trim() } : {}) };
  return (await api.post<{ data: VenueReview }>(ENDPOINTS.myReviews, body)).data.data;
}

/** Pro: reviews of the host's venues, and a public reply. */
export async function fetchHostReviews() {
  return (await api.get<{ data: HostReview[] }>(ENDPOINTS.hostReviews)).data.data;
}

export async function replyToReview(id: number, reply: string) {
  return (await api.post<{ data: VenueReview }>(`${ENDPOINTS.hostReviews}/${id}/reply`, { reply })).data.data;
}
