import { http } from './http';
import { adminCommissionPath, adminRefundPath, ENDPOINTS, HOST_CATALOG, roomAvailabilityPath, venueReviewsPath } from '../shared/apiContract';
import type {
  AdminPaymentsResponse,
  AdminRefund,
  AdminReservation,
  AdminUser,
  AdminUsersResponse,
  AdminVenue,
  AdminVenueAction,
  ApiMenuItem,
  ApiOpening,
  ApiReservationStatus,
  ApiRoom,
  ClaimDecision,
  ClaimDetail,
  ClaimInput,
  ClaimStatus,
  ClaimSummary,
  CommissionStatement,
  HostDashboard,
  HostPlanning,
  HostVenueDetail,
  OpeningDayInput,
  RoomCalendar,
  HostReservation,
  HostReservationAction,
  HostReview,
  MyReviewsResponse,
  NotificationsResponse,
  OwnVenue,
  RefundQuote,
  PaymentStatus,
  UserRole,
  VenueProposal,
  VenueStatus,
  VenueReview,
  VenueReviewsResponse,
} from '../shared/apiContract';
import type { HostVenues, MeResponse, PaymentPolicy, ReservationEvent } from '../types';

/* Personal spaces API. The server decides the role and the spaces; never trust the local copy. */

/** GET /me — fresh user (role, email verification…) and the spaces it may open. */
export async function fetchMe() {
  return (await http.get<MeResponse>('me')).data;
}

/** PATCH /me — profile fields only (name, phone). */
export async function updateMe(patch: { name?: string; phone?: string | null }) {
  return (await http.patch<MeResponse>('me', patch)).data;
}

/** DELETE /account — anonymises the account; requires the current password. */
export async function deleteAccount(password: string) {
  return (await http.delete<{ message: string }>('account', { data: { password } })).data;
}

/** GET /host/venues — host/admin only (403 otherwise). */
export async function fetchHostVenues() {
  return (await http.get<HostVenues>('host/venues')).data;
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
  return (await http.get<{ data: HostReservation[] }>(ENDPOINTS.hostReservations, { params })).data.data;
}

/** PATCH /host/reservations/{code} — confirm, cancel (reason required) or no_show. */
export async function hostReservationAction(code: string, action: HostReservationAction, reason?: string) {
  const body = { action, ...(reason ? { reason } : {}) };
  return (await http.patch<{ data: HostReservation }>(`${ENDPOINTS.hostReservations}/${encodeURIComponent(code)}`, body)).data.data;
}

/** GET /host/reservations/{code}/events — status history, oldest first. */
export async function fetchReservationEvents(code: string): Promise<ReservationEvent[]> {
  const { data } = await http.get<{ data: ReservationEvent[] } | ReservationEvent[]>(
    `${ENDPOINTS.hostReservations}/${encodeURIComponent(code)}/events`
  );
  return Array.isArray(data) ? data : Array.isArray(data?.data) ? data.data : [];
}

/* ------------------------------------------------------------------ Client: notification center */

export async function fetchNotifications() {
  return (await http.get<NotificationsResponse>(ENDPOINTS.myNotifications)).data;
}

export async function markNotificationRead(id: string) {
  return (await http.post<{ unread_count: number }>(`${ENDPOINTS.myNotifications}/${encodeURIComponent(id)}/read`)).data;
}

export async function markAllNotificationsRead() {
  return (await http.post<{ unread_count: number }>(`${ENDPOINTS.myNotifications}/read-all`)).data;
}

/* ------------------------------------------------------------------ Verified reviews */

/** Public: published reviews of an API venue, with average and count. */
export async function fetchVenueReviews(kind: 'hotel' | 'restaurant', venueId: number) {
  return (await http.get<VenueReviewsResponse>(venueReviewsPath(kind, venueId))).data;
}

/** My reviews and the checked-in bookings I can still review. */
export async function fetchMyReviews() {
  return (await http.get<MyReviewsResponse>(ENDPOINTS.myReviews)).data;
}

export async function postReview(bookingCode: string, rating: number, comment: string) {
  const body = { booking_code: bookingCode, rating, ...(comment.trim() ? { comment: comment.trim() } : {}) };
  return (await http.post<{ data: VenueReview }>(ENDPOINTS.myReviews, body)).data.data;
}

/** Pro: reviews of the host's venues, and a public reply. */
export async function fetchHostReviews() {
  return (await http.get<{ data: HostReview[] }>(ENDPOINTS.hostReviews)).data.data;
}

export async function replyToReview(id: number, reply: string) {
  return (await http.post<{ data: VenueReview }>(`${ENDPOINTS.hostReviews}/${id}/reply`, { reply })).data.data;
}

/* ------------------------------------------------------------------ Pro: catalog management (own venues) */

export async function fetchHostVenueDetail(type: 'hotels' | 'restaurants', id: number) {
  return (await http.get<HostVenueDetail>(HOST_CATALOG.venue(type, id))).data;
}

/** A room as the host manages it, with its payment rule (not yet in the shared contract). */
import type { CancellationFields } from '../lib/cancellation';

export type HostRoom = ApiRoom & { payment_policy?: PaymentPolicy | null; deposit_percent?: number | null };

type RoomInput = {
  room_number?: string;
  type?: string;
  capacity?: number;
  price?: number;
  status?: 'available' | 'maintenance';
  payment_policy?: PaymentPolicy;
  /** 10–90, only with `deposit`. */
  deposit_percent?: number | null;
} & CancellationFields;

export async function createRoom(
  hotelId: number,
  room: Required<Pick<RoomInput, 'room_number' | 'type' | 'capacity' | 'price'>> & RoomInput
) {
  return (await http.post<{ data: HostRoom }>(HOST_CATALOG.rooms(hotelId), room)).data.data;
}

export async function updateRoom(roomId: number, patch: RoomInput) {
  return (await http.patch<{ data: HostRoom }>(HOST_CATALOG.room(roomId), patch)).data.data;
}

export async function fetchPlanning(hotelId: number, from?: string, to?: string) {
  return (await http.get<HostPlanning>(HOST_CATALOG.planning(hotelId), { params: { from, to } })).data;
}

export async function createRoomBlock(roomId: number, startsOn: string, endsOn: string, reason?: string) {
  const body = { starts_on: startsOn, ends_on: endsOn, ...(reason ? { reason } : {}) };
  return (await http.post(HOST_CATALOG.roomBlocks(roomId), body)).data;
}

export async function deleteRoomBlock(blockId: number) {
  return (await http.delete(HOST_CATALOG.roomBlock(blockId))).data;
}

type MenuInput = { name?: string; description?: string | null; price?: number; available?: boolean };

export async function createMenuItem(restaurantId: number, item: MenuInput & { name: string; price: number }) {
  return (await http.post<{ data: ApiMenuItem }>(HOST_CATALOG.menuItems(restaurantId), item)).data.data;
}

export async function updateMenuItem(itemId: number, patch: MenuInput) {
  return (await http.patch<{ data: ApiMenuItem }>(HOST_CATALOG.menuItem(itemId), patch)).data.data;
}

export async function deleteMenuItem(itemId: number) {
  return (await http.delete(HOST_CATALOG.menuItem(itemId))).data;
}

export async function saveOpenings(restaurantId: number, days: OpeningDayInput[]) {
  return (await http.put<{ data: ApiOpening[] }>(HOST_CATALOG.openings(restaurantId), { days })).data.data;
}

/** Public real-time calendar of one room (booked or closed ranges). */
export async function fetchRoomCalendar(roomId: number, from?: string, to?: string) {
  return (await http.get<RoomCalendar>(roomAvailabilityPath(roomId), { params: { from, to } })).data;
}

/** Pro dashboard: booking statistics and revenue of the host's venues (YYYY-MM-DD, `to` inclusive). */
export async function fetchHostDashboard(from: string, to: string) {
  return (await http.get<HostDashboard>(ENDPOINTS.hostDashboard, { params: { from, to } })).data;
}

/* ------------------------------------------------------------------ Venues I propose (validated by Staydine) */

export async function fetchMyVenues() {
  return (await http.get<{ data: OwnVenue[] }>(ENDPOINTS.myVenues)).data.data;
}

export async function proposeVenue(proposal: VenueProposal) {
  return (await http.post<{ data: OwnVenue }>(ENDPOINTS.myVenues, proposal)).data.data;
}

/* ------------------------------------------------------------------ Admin space */

export async function fetchAdminVenues(status?: VenueStatus) {
  return (await http.get<{ data: AdminVenue[] }>(ENDPOINTS.adminVenues, { params: { status } })).data.data;
}

export async function adminVenueAction(type: 'hotels' | 'restaurants', id: number, action: AdminVenueAction, reason?: string) {
  const body = reason ? { reason } : {};
  return (await http.post<{ data: AdminVenue }>(`${ENDPOINTS.adminVenues}/${type}/${id}/${action}`, body)).data.data;
}

export async function fetchAdminUsers(params: { q?: string; role?: UserRole; suspended?: boolean; page?: number }) {
  const query = { ...params, suspended: params.suspended === undefined ? undefined : params.suspended ? 1 : 0 };
  return (await http.get<AdminUsersResponse>(ENDPOINTS.adminUsers, { params: query })).data;
}

export async function adminSetRole(id: number, role: UserRole) {
  return (await http.patch<{ data: AdminUser }>(`${ENDPOINTS.adminUsers}/${id}`, { role })).data.data;
}

export async function adminSuspend(id: number, reason: string) {
  return (await http.post<{ data: AdminUser }>(`${ENDPOINTS.adminUsers}/${id}/suspend`, { reason })).data.data;
}

export async function adminReactivate(id: number) {
  return (await http.post<{ data: AdminUser }>(`${ENDPOINTS.adminUsers}/${id}/reactivate`)).data.data;
}

/* ------------------------------------------------------------------ Admin: transactions & commissions */

export async function fetchAdminReservations(params: { kind?: 'hotel' | 'restaurant'; status?: ApiReservationStatus; from?: string; to?: string; q?: string }) {
  return (await http.get<{ data: AdminReservation[] }>(ENDPOINTS.adminReservations, { params })).data.data;
}

export async function fetchAdminPayments(params: { status?: PaymentStatus; from?: string; to?: string }) {
  return (await http.get<AdminPaymentsResponse>(ENDPOINTS.adminPayments, { params })).data;
}

/** Downloads the CSV with the session token (a plain link would not be authenticated). */
export async function downloadAdminPaymentsCsv(params: { status?: PaymentStatus; from?: string; to?: string }) {
  const res = await http.get<Blob>(ENDPOINTS.adminPayments, { params: { ...params, format: 'csv' }, responseType: 'blob' });
  const url = URL.createObjectURL(res.data);
  const a = document.createElement('a');
  a.href = url;
  a.download = `staydine-paiements-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function fetchCommissionStatement(from?: string, to?: string) {
  return (await http.get<CommissionStatement>(ENDPOINTS.adminCommissions, { params: { from, to } })).data;
}

export async function setVenueCommission(type: 'hotels' | 'restaurants', id: number, rate: number | null) {
  return (await http.patch(adminCommissionPath(type, id), { rate })).data;
}

/** What cancelling one of my bookings now would refund (cancellation policy). */
export async function fetchRefundQuote(bookingCode: string) {
  return (await http.get<RefundQuote>(`${ENDPOINTS.refundQuote}/${encodeURIComponent(bookingCode)}`)).data;
}

/** Admin: refund part or all of a payment (commission reversed pro rata). */
export async function adminRefund(paymentId: number, amount: number, reason: string) {
  return (await http.post<{ data: AdminRefund }>(adminRefundPath(paymentId), { amount, reason })).data.data;
}

/* ------------------------------------------------------------------ Claims (guest, host, admin) */

export type ClaimSpace = 'guest' | 'host' | 'admin';
const CLAIM_BASE: Record<ClaimSpace, string> = { guest: ENDPOINTS.myClaims, host: ENDPOINTS.hostClaims, admin: ENDPOINTS.adminClaims };

export async function fetchClaims(space: ClaimSpace, status?: ClaimStatus) {
  return (await http.get<{ data: ClaimSummary[] }>(CLAIM_BASE[space], { params: { status } })).data.data;
}

export async function fetchClaim(space: ClaimSpace, id: number) {
  return (await http.get<{ data: ClaimDetail }>(`${CLAIM_BASE[space]}/${id}`)).data.data;
}

export async function replyToClaim(space: ClaimSpace, id: number, body: string) {
  return (await http.post<{ data: ClaimDetail }>(`${CLAIM_BASE[space]}/${id}/messages`, { body })).data.data;
}

export async function openClaim(input: ClaimInput) {
  return (await http.post<{ data: ClaimDetail }>(ENDPOINTS.myClaims, input)).data.data;
}

export async function decideClaim(id: number, decision: ClaimDecision) {
  return (await http.post<{ data: ClaimDetail }>(`${ENDPOINTS.adminClaims}/${id}/decide`, decision)).data.data;
}
