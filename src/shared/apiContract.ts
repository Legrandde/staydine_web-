// GENERATED from GuestHub/clients/contract/apiContract.ts — do not edit here.
// Change the GuestHub file, then run `node scripts/sync-client-contract.mjs` in GuestHub.

/**
 * Staydine API contract: the single source of truth shared by the mobile app (Expo) and the
 * web app (Vite). It describes what GuestHub sends and expects, plus the common client rules
 * (base URL, timeout, error model). Domain view-models (images, labels…) stay in each app.
 *
 * Pure TypeScript, no runtime dependency: it must compile under both apps' tsconfig
 * (web: verbatimModuleSyntax + erasableSyntaxOnly — no enums, no parameter properties).
 */

/* ------------------------------------------------------------------ Client rules */

/** Same timeout on every client (ms). */
export const API_TIMEOUT_MS = 15_000;

/** Trailing slash for axios `baseURL`; plain http is upgraded to https outside development. */
export function normalizeBaseUrl(url: string, isDev: boolean): string {
  const withSlash = `${url.replace(/\/+$/, '')}/`;
  return isDev ? withSlash : withSlash.replace(/^http:\/\//, 'https://');
}

/** Relative paths (the base URL already ends with `/api/`). */
export const ENDPOINTS = {
  login: 'login',
  register: 'register',
  /** One-time value for google.accounts.id.initialize({ nonce }); burnt at sign-in. */
  googleNonce: 'auth/google/nonce',
  /** POST { credential, totp_code? } — Google ID token -> same responses as `login`. */
  googleOneTap: 'auth/google/one-tap',
  logout: 'logout',
  logoutAll: 'logout-all',
  me: 'me',
  accountExport: 'account/export',
  account: 'account',
  otpSend: 'auth/otp/send',
  otpVerify: 'auth/otp/verify',
  totpSetup: 'auth/totp/setup',
  totpEnable: 'auth/totp/enable',
  totpDisable: 'auth/totp/disable',
  pushToken: 'push-token',
  hotels: 'hotels',
  rooms: 'rooms',
  restaurants: 'restaurants',
  hotelReservations: 'hotel-reservations',
  tableReservations: 'table-reservations',
  orders: 'orders',
  payments: 'payments',
  verifyPass: 'reservations/verify',
  hostVenues: 'host/venues',
  /**
   * GET ?status=&from=&to=&venue_type=&venue_id= · PATCH `${hostReservations}/${code}` { action, reason? }
   * · GET hostReservationEventsPath(code) → { data: ReservationStatusEvent[] }
   */
  hostReservations: 'host/reservations',
  /** GET → { data, unread_count } · POST `${myNotifications}/${id}/read` · POST `${myNotifications}/read-all` */
  myNotifications: 'me/notifications',
  /** GET → MyReviewsResponse · POST { booking_code, rating 1-5, comment? } (checked-in bookings only) */
  myReviews: 'me/reviews',
  /** GET → { data: HostReview[] } · POST `${hostReviews}/${id}/reply` { reply } */
  hostReviews: 'host/reviews',
  /** GET ?from=&to= (YYYY-MM-DD, default: last 30 days) → HostDashboard */
  hostDashboard: 'host/dashboard',
  /** GET → { data: OwnVenue[] } · POST VenueProposal (verified e-mail; pending until validated) */
  myVenues: 'me/venues',
  /** GET ?status= → { data: AdminVenue[] } · POST `${adminVenues}/${type}/${id}/${action}` { reason? } */
  adminVenues: 'admin/venues',
  /** GET ?q=&role=&suspended=&page= · PATCH `${adminUsers}/${id}` { role } · POST …/suspend { reason } · POST …/reactivate */
  adminUsers: 'admin/users',
  /** GET ?kind=&status=&from=&to=&q= (booking code or guest e-mail) → { data: AdminReservation[] } */
  adminReservations: 'admin/reservations',
  /** GET ?status=&from=&to=&format=json|csv → AdminPaymentsResponse (or a CSV file) */
  adminPayments: 'admin/payments',
  /** GET ?from=&to= (default: current month) → CommissionStatement · PATCH `admin/venues/${type}/${id}/commission` { rate | null } */
  adminCommissions: 'admin/commissions',
  /** GET → { data: AdminRefund[] } · POST `admin/payments/${id}/refund` { amount, reason } */
  adminRefunds: 'admin/refunds',
  /** POST AdminLoginPayload → AdminLoginResponse (admin app only; see ADMIN_AUTH_ERRORS) */
  adminLogin: 'admin/auth/login',
  /** POST (admin-session token) → revokes it */
  adminLogout: 'admin/auth/logout',
  /** GET (admin-session token) → AdminSessionInfo */
  adminMe: 'admin/auth/me',
  /** GET ?q=&method=&user_id=&from=&to=&page= (AdminAuditLogsQuery) → AdminAuditLogsResponse (non-GET admin requests, newest first) */
  adminAuditLogs: 'admin/audit-logs',
  /** GET `${refundQuote}/${bookingCode}` → RefundQuote (own bookings) */
  refundQuote: 'me/refund-quote',
  /** GET · POST ClaimInput · GET `${id}` · POST `${id}/messages` { body } */
  myClaims: 'me/claims',
  /** GET · GET `${id}` · POST `${id}/messages` { body } (own venues) */
  hostClaims: 'host/claims',
  /** GET ?status= · GET `${id}` · POST `${id}/messages` · POST `${id}/decide` ClaimDecision */
  adminClaims: 'admin/claims',
  /** GET · POST FavoriteRef (idempotent) · POST `${myFavorites}/sync` { items: FavoriteRef[] } · DELETE `${myFavorites}/${type}/${id}` → { data: SavedFavorite[] } */
  myFavorites: 'me/favorites',
  /** GET · POST SearchInput · DELETE (clear all) · DELETE `${id}` → { data: RecentSearch[] } (10 most recent) */
  mySearches: 'me/searches',
  /** GET → { data: ConversationSummary[] } · POST ContactInput → ConversationDetail · GET `${id}` (marks read) · POST `${id}/messages` { body } */
  myConversations: 'me/conversations',
  /** GET · GET `${id}` (marks read) · POST `${id}/messages` { body } (own venues) */
  hostConversations: 'host/conversations',
  /** PATCH `${hostStaff}/${id}` { role: StaffRole } · DELETE `${hostStaff}/${id}` (owner only; list/add: venueStaffPath) */
  hostStaff: 'host/staff',
} as const;

/** `GET` → { data: ReservationStatusEvent[] }: status history, oldest first (owner, manager, admin; 404 otherwise). */
export function hostReservationEventsPath(bookingCode: string): string {
  return `host/reservations/${encodeURIComponent(bookingCode)}/events`;
}

/** `GET` → { data: StaffMember[] } · `POST` StaffInput → { data: StaffMember } (venue owner and admins only). */
export function venueStaffPath(type: 'hotels' | 'restaurants', venueId: number | string): string {
  return `host/venues/${type}/${venueId}/staff`;
}

/** `GET hotels/{id}/reviews` or `restaurants/{id}/reviews` → VenueReviewsResponse (public). */
export function venueReviewsPath(kind: 'hotel' | 'restaurant', venueId: number | string): string {
  return `${kind === 'hotel' ? ENDPOINTS.hotels : ENDPOINTS.restaurants}/${venueId}/reviews`;
}

/** Host catalog management (own venues only, 404 otherwise). */
export const HOST_CATALOG = {
  /** GET → HostVenueDetail */
  venue: (type: 'hotels' | 'restaurants', id: number) => `host/venues/${type}/${id}`,
  /** POST HostRoomInput */
  rooms: (hotelId: number) => `host/hotels/${hotelId}/rooms`,
  /** PATCH Partial<HostRoomInput> (`deposit_percent` stays required while the policy is `deposit`) */
  room: (roomId: number) => `host/rooms/${roomId}`,
  /** GET ?from=&to= → HostPlanning */
  planning: (hotelId: number) => `host/hotels/${hotelId}/availability`,
  /** POST { starts_on, ends_on (exclusive), reason? } */
  roomBlocks: (roomId: number) => `host/rooms/${roomId}/blocks`,
  /** DELETE */
  roomBlock: (blockId: number) => `host/room-blocks/${blockId}`,
  /** POST { name, price, description?, available? } */
  menuItems: (restaurantId: number) => `host/restaurants/${restaurantId}/menu-items`,
  /** PATCH (fields above) · DELETE (refused 422 once the dish was ordered) */
  menuItem: (itemId: number) => `host/menu-items/${itemId}`,
  /** PUT { days: OpeningDayInput[] × 7 } */
  openings: (restaurantId: number) => `host/restaurants/${restaurantId}/openings`,
  /** GET → { data: ApiRestaurantTable[] } (main → vip → private) · POST HostTableInput → { data: ApiRestaurantTable } */
  tables: (restaurantId: number) => `host/restaurants/${restaurantId}/tables`,
  /** PATCH Partial<HostTableInput> · DELETE (refused 422 while bookings are still to come) */
  table: (tableId: number) => `host/tables/${tableId}`,
} as const;

/** `GET rooms/{id}/availability?from=&to=` → RoomCalendar (public, no guest data). */
export const roomAvailabilityPath = (roomId: number | string) => `${ENDPOINTS.rooms}/${roomId}/availability`;

/* ------------------------------------------------------------------ Accounts */

export type UserRole = 'guest' | 'host' | 'admin';

/** Personal spaces: client, Pro (host/admin) and admin (web only). */
export type Space = 'account' | 'pro' | 'admin';

export interface ApiUser {
  id: number;
  name: string;
  email: string;
  email_verified_at?: string | null;
  totp_enabled?: boolean;
  role?: UserRole;
  phone?: string | null;
  avatar?: string | null;
}

/** `POST /register` (201) and `POST /login` (200). */
export interface AuthResponse {
  token: string;
  user: ApiUser;
  requires_email_verification?: boolean;
  /** Local/testing environments only. */
  dev_otp?: string;
}

/** `POST /login` answers 202 `{ requires_totp: true }` when a TOTP code is needed. */
export type LoginResponse = AuthResponse | { requires_totp: true; message?: string };

export function loginNeedsTotp(data: LoginResponse): data is { requires_totp: true; message?: string } {
  return 'requires_totp' in data && data.requires_totp === true;
}

/** `GET /me` and `PATCH /me` (PATCH accepts only `name` and `phone`). */
export interface MeResponse {
  user: ApiUser;
  spaces: Space[];
}

/** `GET /account/export` (data-subject access right). */
export interface AccountExport {
  exported_at: string;
  profile: ApiUser & { created_at?: string; updated_at?: string };
  push_token_saved: boolean;
  hotel_reservations: ApiHotelReservation[];
  table_reservations: ApiTableReservation[];
  orders: unknown[];
  payments: ApiPayment[];
  active_sessions: { id: number; name: string; last_used_at: string | null; created_at: string }[];
}

/* ------------------------------------------------------------------ Pro space */

/** `GET /host/venues`: venues the signed-in host operates (admins: all). */
export interface HostVenue {
  id: number;
  name: string;
  address: string;
  city: string;
  phone?: string | null;
  rooms_count?: number;
  tables_count?: number;
  /** Publication status (only `published` venues are public and bookable). */
  status?: VenueStatus;
  /** The signed-in user's access on this venue (owner for admins). */
  my_role?: VenueAccessRole;
}

export interface HostVenues {
  hotels: HostVenue[];
  restaurants: HostVenue[];
}

/** Host action on a received booking (`PATCH host/reservations/{code}`); `cancel` needs a reason. */
export type HostReservationAction = 'confirm' | 'cancel' | 'no_show';

/** One booking received by the host's venues (`GET host/reservations` → `{ data: HostReservation[] }`). */
export interface HostReservation {
  id: number;
  booking_code: string;
  kind: 'hotel' | 'restaurant';
  venue: { id: number | null; name: string | null };
  /** "Deluxe n° 101" or "Table 4". */
  unit: string;
  /** Check-in date (stay) or reservation date (table), YYYY-MM-DD. */
  starts_at: string;
  ends_at: string | null;
  /** HH:MM for tables, null for stays. */
  time: string | null;
  guests: number;
  status: ApiReservationStatus;
  status_reason: string | null;
  status_changed_by: StatusActor | null;
  /** ISO 8601 date of the latest status change. */
  status_changed_at: string | null;
  total_price: number | null;
  /** Latest non-cancelled online payment attempt (stays and tables). */
  payment_status: PaymentStatus | null;
  payment_method: PaymentMethod;
  payment_policy: PaymentPolicy | null;
  amount_total: number;
  amount_due_online: number;
  amount_due_on_site: number;
  amount_paid_online: number;
  /** ISO 8601, set while `payment_pending`. */
  payment_deadline: string | null;
  special_requests: string | null;
  /** HH:MM announced by the guest (stays only). */
  arrival_time: string | null;
  cancellation_policy: CancellationPolicy | null;
  free_cancellation_until: string | null;
  /** Only what the reception needs: no e-mail. */
  guest: { name: string | null; phone: string | null };
}

/* ------------------------------------------------------------------ Notifications */

/**
 * `payment_required`: the venue accepted the booking, pay online before `payment_deadline`.
 * `expired`: no payment received in time, the booking was cancelled automatically.
 */
export type BookingNotificationEvent =
  | 'created'
  | 'confirmed'
  | 'payment_required'
  | 'cancelled_by_host'
  | 'cancelled_by_guest'
  | 'no_show'
  | 'expired';
/** Moderation of a venue you proposed (step 5). */
export type VenueNotificationEvent = 'venue_published' | 'venue_rejected' | 'venue_suspended';
/** Refunds and claims (step 7). */
export type MoneyNotificationEvent = 'refund_issued' | 'claim_message' | 'claim_resolved';

/** One entry of the notification center (`GET me/notifications`). */
export interface AppNotification {
  id: string;
  read_at: string | null;
  created_at: string | null;
  event: BookingNotificationEvent | VenueNotificationEvent | MoneyNotificationEvent;
  /** 'guest' = about your booking; 'host' = about your venue or a booking at your venue. */
  audience: 'guest' | 'host';
  /** Booking events only. */
  booking_code?: string;
  kind?: 'hotel' | 'restaurant';
  when?: string;
  /** Venue events only. */
  venue_type?: 'hotels' | 'restaurants';
  venue_id?: number;
  /** Refund and claim events. */
  amount?: number;
  claim_id?: number;
  venue_name: string;
  reason: string | null;
  title: string;
  message: string;
}

export interface NotificationsResponse {
  data: AppNotification[];
  unread_count: number;
}

/* ------------------------------------------------------------------ Verified reviews */

/** Public review: always from a checked-in booking; the author is shown as "Awa D.". */
export interface VenueReview {
  id: number;
  kind: 'hotel' | 'restaurant';
  venue_id: number;
  rating: number;
  comment: string | null;
  author: string;
  created_at: string | null;
  host_reply: string | null;
  replied_at: string | null;
  verified: true;
}

export interface VenueReviewsResponse {
  summary: { average: number | null; count: number };
  data: VenueReview[];
}

/** A checked-in booking the user has not reviewed yet. */
export interface ReviewableBooking {
  booking_code: string;
  kind: 'hotel' | 'restaurant';
  venue_name: string | null;
  date: string;
}

export type OwnReview = VenueReview & { booking_code: string; venue_name: string | null; status: 'published' | 'hidden' };

export interface MyReviewsResponse {
  to_review: ReviewableBooking[];
  data: OwnReview[];
}

/** Reviews of the host's venues (`GET host/reviews`). */
export type HostReview = OwnReview;

/* ------------------------------------------------------------------ Bookings & payments */

export type PaymentMethod = 'on_site' | 'wave' | 'orange_money' | 'card';
/** Methods sent to `POST /payments` (on-site payment never reaches the API). */
export type OnlinePaymentMethod = Exclude<PaymentMethod, 'on_site'>;
/** `refunded` = fully refunded (a partial refund keeps `completed`, see `refunded_amount`). */
export type PaymentStatus = 'pending' | 'completed' | 'refunded' | 'failed' | 'cancelled';

/**
 * Booking lifecycle (server state machine, every change is in the status history):
 *  - `pending`              initiated (transient while the booking is created; legacy bookings)
 *  - `availability_checked` availability verified; waits for the venue's confirmation
 *  - `payment_pending`      waits for the online payment until `payment_deadline` (30 min), then `cancelled`
 *  - `confirmed`            → `completed` (check-in, or the day after the stay / meal), `cancelled`, `no_show`
 *  - `cancelled`, `completed`, `no_show` are final.
 * The first four hold the room / table.
 */
export type ApiReservationStatus =
  | 'pending'
  | 'availability_checked'
  | 'payment_pending'
  | 'confirmed'
  | 'cancelled'
  | 'completed'
  | 'no_show';

export const ACTIVE_RESERVATION_STATUSES: readonly ApiReservationStatus[] = ['pending', 'availability_checked', 'payment_pending', 'confirmed'];

export const RESERVATION_STATUS_LABELS: Record<ApiReservationStatus, string> = {
  pending: 'Initiée',
  availability_checked: 'En attente de confirmation',
  payment_pending: 'Paiement en attente',
  confirmed: 'Confirmée',
  cancelled: 'Annulée',
  completed: 'Terminée',
  no_show: 'Non présenté',
};

/**
 * Statuses from which each host action is accepted (`PATCH host/reservations/{code}`), to show the
 * right buttons. `confirm` leads to `confirmed`, or to `payment_pending` when something is due online.
 * `no_show` also needs the booking day to have come.
 */
export const HOST_ACTION_FROM: Record<HostReservationAction, readonly ApiReservationStatus[]> = {
  confirm: ['pending', 'availability_checked'],
  cancel: ['pending', 'availability_checked', 'payment_pending', 'confirmed'],
  no_show: ['confirmed'],
};

/** Who made a status change. */
export type StatusActor = 'guest' | 'host' | 'system' | 'payment';

/** One row of a booking's status history (`GET hostReservationEventsPath(code)`). */
export interface ReservationStatusEvent {
  id: number;
  /** null for the creation of the booking. */
  from_status: ApiReservationStatus | null;
  to_status: ApiReservationStatus;
  actor: StatusActor;
  /** Name of the guest / host user who acted (null for system and payment). */
  actor_name: string | null;
  /** e.g. "Paiement non reçu dans le délai de 30 minutes", the venue's cancellation reason. */
  reason: string | null;
  /** ISO 8601. */
  created_at: string;
}

/** Status shown to guests on both clients. */
export type ReservationStatus = 'upcoming' | 'completed' | 'cancelled';

export function toReservationStatus(status?: ApiReservationStatus | null): ReservationStatus {
  // A no-show is over and was not honoured: it must never look "upcoming" (no pay / cancel buttons).
  if (status === 'cancelled' || status === 'no_show') return 'cancelled';
  if (status === 'completed') return 'completed';
  return 'upcoming';
}

/**
 * "Paiement ou garantie" of a room or table:
 *  - `on_site`  everything is paid at the venue (online methods refused);
 *  - `prepay`   everything online (a table with nothing to prepay — no pre-order, no supplement — is on site);
 *  - `deposit`  part online: `deposit_percent` % of the stay, or `deposit_per_guest` FCFA × guests for a table;
 *  - `choice`   the guest picks: online method → everything online, `on_site` → everything on site.
 * Rooms default to `choice`, tables to `on_site`.
 */
export type PaymentPolicy = 'on_site' | 'prepay' | 'deposit' | 'choice';

export const PAYMENT_POLICY_LABELS: Record<PaymentPolicy, string> = {
  on_site: 'Paiement sur place',
  prepay: 'Paiement en ligne à la réservation',
  deposit: 'Acompte en ligne',
  choice: 'En ligne ou sur place, au choix',
};

/** 422 messages on `payment_method` when creating a booking. */
export const PAYMENT_POLICY_ERRORS = {
  mustPayOnline: 'Cette offre exige un paiement en ligne.',
  onSiteOnly: 'Cette offre se règle uniquement sur place.',
} as const;

/** Payment split of a booking (FCFA, computed by the server; on_site = total − online). */
export interface ReservationPaymentFields {
  payment_policy?: PaymentPolicy | null;
  amount_total?: number;
  amount_due_online?: number;
  amount_due_on_site?: number;
  amount_paid_online?: number;
  /** ISO 8601: the booking is cancelled if not paid by then (only while `payment_pending`). */
  payment_deadline?: string | null;
  /** Reason of the latest status change (expiry, venue's cancellation reason…). */
  status_reason?: string | null;
  status_changed_by?: StatusActor | null;
  /** ISO 8601. */
  status_changed_at?: string | null;
}

export interface ApiPayment {
  /** Server ids are numbers. */
  id: number;
  status: PaymentStatus;
  amount?: number | string;
  payment_method: OnlinePaymentMethod;
  booking_code?: string;
  provider?: string | null;
  provider_reference?: string | null;
  /** Provider page the payer must open (GuestHub sandbox page in development). */
  checkout_url?: string | null;
  paid_at?: string | null;
}

export function isOnlinePaymentMethod(method?: PaymentMethod | null): method is OnlinePaymentMethod {
  return method === 'wave' || method === 'orange_money' || method === 'card';
}

/**
 * Single "Pay" rule for both clients: `POST payments` is only accepted while the booking is
 * `payment_pending` (pass `apiStatus`), with no payment yet or only a failed / cancelled attempt.
 * Pending attempts reuse their checkout page; completed or refunded payments are final.
 * Without `apiStatus` (older screens): an upcoming booking whose chosen method is online.
 */
export function canStartPayment(input: {
  status: ReservationStatus;
  method?: PaymentMethod | null;
  paymentStatus?: PaymentStatus | null;
  apiStatus?: ApiReservationStatus | null;
}): boolean {
  if (input.apiStatus !== undefined) {
    if (input.apiStatus !== 'payment_pending') return false;
  } else if (input.status !== 'upcoming' || !isOnlinePaymentMethod(input.method)) {
    return false;
  }
  return input.paymentStatus == null || ['pending', 'failed', 'cancelled'].includes(input.paymentStatus);
}

/** `POST payments` (hotel and table bookings): the amount is `amount_due_online`, never sent by the client. */
export interface StartPaymentPayload {
  booking_code: string;
  payment_method: OnlinePaymentMethod;
  return_url?: string;
}

/** `POST hotel-reservations`: price, code and availability are decided by the server. */
export interface CreateHotelReservationPayload {
  room_id: number;
  check_in_date: string;
  check_out_date: string;
  guests: number;
  /**
   * Checked against the room's `payment_policy` (422 on `payment_method`, see PAYMENT_POLICY_ERRORS).
   * Required (online) for `prepay` / `deposit`; default `on_site`. When something is due online the
   * booking is created `payment_pending`: pay through `POST payments` before `payment_deadline`.
   */
  payment_method?: PaymentMethod;
  /** ≤ 500 characters, shown to the venue. */
  special_requests?: string | null;
  /** HH:MM. */
  arrival_time?: string | null;
}

/* ------------------------------------------------------------------ Dining areas */

/** Where a table stands: main room, VIP room or private room. */
export type DiningArea = 'main' | 'vip' | 'private';

/** Default names, used when the area's tables do not all share one `label`. */
export const DINING_AREA_LABELS: Record<DiningArea, string> = {
  main: 'Salle principale',
  vip: 'Salle VIP',
  private: 'Salle privée',
};

/** One table, as in `GET restaurants/{id}` → `tables` and the host table endpoints. */
export interface ApiRestaurantTable {
  id: number;
  restaurant_id: number;
  table_number: string;
  capacity: number;
  area: DiningArea;
  /** e.g. "Salon Baobab". */
  label: string | null;
  description: string | null;
  /** Smallest party accepted on this table. */
  min_guests: number | null;
  /** FCFA, per booking. */
  supplement: number | null;
  /** Default `on_site`. */
  payment_policy: PaymentPolicy;
  /** FCFA per guest, set when `payment_policy` is `deposit` (≥ 500). */
  deposit_per_guest: number | null;
  /** Default `flexible` (see CancellationPolicy). */
  cancellation_policy: CancellationPolicy;
  /** Free cancellation until this many hours before arrival; null = platform default (48 h). 0–720. */
  free_cancellation_hours: number | null;
  /** % of the online payment kept after the free delay (flexible). 0–100, default 100. */
  late_cancellation_fee_percent: number;
}

/**
 * `GET restaurants/{id}` → `areas`: ordered main → vip → private, only areas with at least one table.
 * `min_guests` / `supplement` are the smallest non-null values of the area's tables;
 * `payment_policy` is the most restrictive of its tables (prepay > deposit > choice > on_site) and
 * `deposit_per_guest` the highest.
 */
export interface ApiRestaurantArea {
  area: DiningArea;
  label: string;
  description: string | null;
  max_capacity: number;
  min_guests: number | null;
  supplement: number | null;
  payment_policy: PaymentPolicy;
  deposit_per_guest: number | null;
  /** `non_refundable` when one table of the area is; else the longest free-cancellation notice. */
  cancellation_policy: CancellationPolicy;
  free_cancellation_hours: number | null;
}

/** Extra fields of `GET restaurants/{id}` for dining areas. */
export interface ApiRestaurantDiningAreas {
  tables: ApiRestaurantTable[];
  areas: ApiRestaurantArea[];
}

/** `POST host/restaurants/{id}/tables` (PATCH host/tables/{id}: every field optional). */
export interface HostTableInput {
  /** ≤ 20 characters, unique in the restaurant. */
  table_number: string;
  /** 1–60. */
  capacity: number;
  /** Default `main`. */
  area?: DiningArea;
  label?: string | null;
  description?: string | null;
  /** ≤ capacity. */
  min_guests?: number | null;
  supplement?: number | null;
  /** Default `on_site`. */
  payment_policy?: PaymentPolicy;
  /** FCFA, 500 minimum; required when `payment_policy` is `deposit`. */
  deposit_per_guest?: number | null;
  /** Default `flexible` (see CancellationPolicy). */
  cancellation_policy?: CancellationPolicy;
  /** Free cancellation until this many hours before arrival; null = platform default (48 h). 0–720. */
  free_cancellation_hours?: number | null;
  /** % of the online payment kept after the free delay (flexible). 0–100, default 100. */
  late_cancellation_fee_percent?: number;
}

/** `POST host/hotels/{id}/rooms` (PATCH host/rooms/{id}: every field optional). */
export interface HostRoomInput {
  room_number: string;
  type: string;
  /** 1–20. */
  capacity: number;
  price: number;
  status?: 'available' | 'maintenance';
  /** Default `choice`. */
  payment_policy?: PaymentPolicy;
  /** 10–90; required when `payment_policy` is `deposit`. */
  deposit_percent?: number | null;
  /** Default `flexible` (see CancellationPolicy). */
  cancellation_policy?: CancellationPolicy;
  /** Free cancellation until this many hours before arrival; null = platform default (48 h). 0–720. */
  free_cancellation_hours?: number | null;
  /** % of the online payment kept after the free delay (flexible). 0–100, default 100. */
  late_cancellation_fee_percent?: number;
}

/**
 * `POST table-reservations` (C4): send the restaurant, the server picks the smallest free table
 * that seats the party. `table_id` is only a preference (kept when it fits and is free).
 * `area` restricts the tables considered (default: the main room). 422 on `area` when the
 * restaurant has no such area, on `number_of_people` below the area's `min_guests`.
 */
export interface CreateTableReservationPayload {
  restaurant_id: number;
  table_id?: number | null;
  area?: DiningArea;
  reservation_date: string;
  reservation_time: string;
  number_of_people: number;
  /** Checked against the assigned table's `payment_policy` (see CreateHotelReservationPayload). */
  payment_method?: PaymentMethod;
  /** ≤ 500 characters, shown to the venue. */
  special_requests?: string | null;
}

/**
 * `POST orders` (C3): with `booking_code` the pre-order is attached to that table booking and its
 * total is added to the booking's `amount_total` (on site, or online while `payment_pending` for
 * `prepay` / `choice`: the checkout must then be restarted).
 */
export interface CreateOrderPayload {
  booking_code?: string;
  /** Required without `booking_code`; must match the booking's restaurant otherwise. */
  restaurant_id?: number;
  items: { menu_item_id: number; quantity: number }[];
}

export interface ApiOrder {
  id: number;
  restaurant_id: number;
  reservation_id?: number | null;
  total_price: number | string;
  status: 'pending' | 'preparing' | 'served' | 'paid';
  items?: { id: number; quantity: number; price: number | string; menu_item?: { id: number; name: string } | null }[];
}

export interface ApiHotelReservation extends ReservationPaymentFields, ReservationPolicyFields {
  id: number;
  booking_code?: string | null;
  room_id?: number;
  check_in_date?: string;
  check_out_date?: string;
  guests?: number;
  total_price?: number | string;
  /** Method chosen at booking time (C7), kept even when no payment row exists yet. */
  payment_method?: PaymentMethod;
  status?: ApiReservationStatus;
  created_at?: string;
  /** HH:MM announced by the guest. */
  arrival_time?: string | null;
  room?: { id?: number; hotel_id?: number; type?: string; room_number?: string };
  /** Latest non-cancelled payment attempt (server source of truth). */
  payment?: Pick<ApiPayment, 'id' | 'status' | 'payment_method' | 'checkout_url'> | null;
}

export interface ApiTableReservation extends ReservationPaymentFields, ReservationPolicyFields {
  id: number;
  booking_code?: string | null;
  table_id?: number;
  reservation_date?: string;
  reservation_time?: string;
  number_of_people?: number;
  status?: ApiReservationStatus;
  created_at?: string;
  /** Area and supplement (FCFA) as booked; null on bookings made before dining areas. */
  area?: DiningArea | null;
  supplement?: number | null;
  payment_method?: PaymentMethod;
  /** Latest non-cancelled payment attempt (deposit or prepayment). */
  payment?: Pick<ApiPayment, 'id' | 'status' | 'payment_method' | 'checkout_url'> | null;
  table?: {
    id?: number;
    restaurant_id?: number;
    table_number?: string;
    capacity?: number;
    area?: DiningArea;
    label?: string | null;
  };
  /** Pre-orders attached to this booking (C3). */
  orders?: ApiOrder[];
}

/** `POST /reservations/verify` (host/admin). */
export interface ApiVerifyResponse {
  found: boolean;
  kind?: 'hotel' | 'restaurant';
  venue_name?: string | null;
  /** Holder's initials ("M. N."): lets the host spot a pass shown by someone else. */
  holder_initials?: string | null;
  message?: string;
  reservation?: ApiHotelReservation & ApiTableReservation;
}

/* ------------------------------------------------------------------ Errors */

/**
 * One error model for both clients. Screens branch on `kind`, never on raw status codes:
 *  - network          server unreachable / timeout
 *  - unauthorized     401: token missing, revoked or expired → sign out
 *  - email_unverified 403 with `requires_email_verification` → open the email OTP step
 *  - forbidden        403: role or ownership refused
 *  - not_found        404
 *  - conflict         409: e.g. 2FA already active, pass already validated
 *  - validation       422: `fieldErrors` holds Laravel's messages
 *  - rate_limited     429
 *  - server           5xx and anything else
 */
export type ApiErrorKind =
  | 'network'
  | 'unauthorized'
  | 'email_unverified'
  | 'forbidden'
  | 'not_found'
  | 'conflict'
  | 'validation'
  | 'rate_limited'
  | 'server';

export class ApiError extends Error {
  readonly kind: ApiErrorKind;
  readonly status: number | null;
  readonly fieldErrors: Record<string, string[]>;

  constructor(kind: ApiErrorKind, message: string, status: number | null, fieldErrors: Record<string, string[]> = {}) {
    super(message);
    this.name = 'ApiError';
    this.kind = kind;
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

interface LaravelErrorBody {
  message?: string;
  errors?: Record<string, string[]>;
  requires_email_verification?: boolean;
}

interface HttpLikeError {
  isAxiosError?: boolean;
  response?: { status: number; data?: unknown };
}

const DEFAULT_MESSAGES: Record<ApiErrorKind, string> = {
  network: 'Vérifiez votre connexion internet.',
  unauthorized: 'Session expirée : reconnectez-vous pour continuer.',
  email_unverified: 'Vérifiez votre adresse email avant de réserver.',
  forbidden: 'Action réservée à un autre type de compte.',
  not_found: 'Élément introuvable.',
  conflict: 'Cette action a déjà été effectuée.',
  validation: 'Certaines informations sont invalides.',
  rate_limited: 'Trop de tentatives. Patientez une minute.',
  server: 'Une erreur est survenue. Réessayez dans un instant.',
};

function kindFor(status: number, body: LaravelErrorBody | undefined): ApiErrorKind {
  if (status === 401) return 'unauthorized';
  if (status === 403) return body?.requires_email_verification ? 'email_unverified' : 'forbidden';
  if (status === 404) return 'not_found';
  if (status === 409) return 'conflict';
  if (status === 422) return 'validation';
  if (status === 429) return 'rate_limited';
  return 'server';
}

/** Turns anything thrown by axios (or by app code) into an `ApiError` with a French message. */
export function toApiError(error: unknown, fallback?: string): ApiError {
  if (error instanceof ApiError) return error;

  const http = error as HttpLikeError | null;
  if (!http || typeof http !== 'object' || http.isAxiosError !== true) {
    const message = error instanceof Error && error.message ? error.message : fallback ?? DEFAULT_MESSAGES.server;
    return new ApiError('server', message, null);
  }
  if (!http.response) return new ApiError('network', DEFAULT_MESSAGES.network, null);

  const { status } = http.response;
  const body = (http.response.data ?? undefined) as LaravelErrorBody | undefined;
  const kind = kindFor(status, body);
  const fieldErrors = body?.errors ?? {};
  const firstField = Object.values(fieldErrors)[0]?.[0];
  // Laravel's generic 401 text is English; keep ours for that one.
  const serverMessage = body?.message && body.message !== 'Unauthenticated.' ? body.message : undefined;
  // A 401 with its own message (wrong email or password at sign-in) shows that message;
  // the generic "Unauthenticated." of an expired token shows "Session expirée".
  const message =
    kind === 'unauthorized'
      ? serverMessage || DEFAULT_MESSAGES.unauthorized
      : firstField || serverMessage || fallback || DEFAULT_MESSAGES[kind];

  return new ApiError(kind, message, status, fieldErrors);
}

export function isApiErrorKind(error: unknown, kind: ApiErrorKind): boolean {
  return error instanceof ApiError && error.kind === kind;
}

/* ------------------------------------------------------------------ Catalog management (step 3) */

export type OpeningDayKey = 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday';

/** Week order and French labels (the API stores English keys). */
export const OPENING_DAYS: { key: OpeningDayKey; label: string }[] = [
  { key: 'monday', label: 'Lundi' },
  { key: 'tuesday', label: 'Mardi' },
  { key: 'wednesday', label: 'Mercredi' },
  { key: 'thursday', label: 'Jeudi' },
  { key: 'friday', label: 'Vendredi' },
  { key: 'saturday', label: 'Samedi' },
  { key: 'sunday', label: 'Dimanche' },
];

/** "12:00:00" → "12:00". */
export const hhmm = (time?: string | null) => (time ? time.slice(0, 5) : '');

export interface ApiOpening {
  id: number;
  day: OpeningDayKey;
  open_time: string | null;
  close_time: string | null;
  is_closed: boolean;
}

export interface OpeningDayInput {
  day: OpeningDayKey;
  is_closed: boolean;
  open_time?: string;
  close_time?: string;
}

export interface ApiRoom {
  id: number;
  hotel_id: number;
  room_number: string;
  type: string;
  capacity: number;
  price: string | number;
  status: 'available' | 'reserved' | 'maintenance';
  /** Default `choice`. */
  payment_policy: PaymentPolicy;
  /** % of the stay paid online when `payment_policy` is `deposit` (10–90). */
  deposit_percent: number | null;
  /** Default `flexible` (see CancellationPolicy). */
  cancellation_policy: CancellationPolicy;
  /** Free cancellation until this many hours before arrival; null = platform default (48 h). 0–720. */
  free_cancellation_hours: number | null;
  /** % of the online payment kept after the free delay (flexible). 0–100, default 100. */
  late_cancellation_fee_percent: number;
}

export interface ApiMenuItem {
  id: number;
  restaurant_id: number;
  name: string;
  description: string | null;
  price: string | number;
  available: boolean;
  menu_categorie_id: number | null;
}

/** `GET host/venues/{type}/{id}` */
export interface HostVenueDetail {
  type: 'hotels' | 'restaurants';
  venue: HostVenue & {
    rooms?: ApiRoom[];
    tables?: ApiRestaurantTable[];
    menu_items?: ApiMenuItem[];
    opening?: ApiOpening[];
  };
}

export interface DateRange {
  from: string;
  /** Exclusive (like a check-out date). */
  to: string;
}

/** `GET rooms/{id}/availability` */
export interface RoomCalendar {
  room_id: number;
  from: string;
  to: string;
  unavailable: DateRange[];
}

/** `GET host/hotels/{id}/availability` */
export interface HostPlanning {
  from: string;
  to: string;
  rooms: {
    id: number;
    room_number: string;
    type: string;
    capacity: number;
    price: number;
    status: ApiRoom['status'];
    bookings: (DateRange & { booking_code: string; status: ApiReservationStatus; guest_name: string | null })[];
    blocks: (DateRange & { id: number; reason: string | null })[];
  }[];
}

/* ------------------------------------------------------------------ Pro dashboard (step 4) */

/** `GET host/dashboard` — statistics of the host's venues; amounts in FCFA. */
export interface HostDashboard {
  period: { from: string; to: string; days: number };
  venues: { hotels: number; restaurants: number; rooms: number };
  bookings: {
    total: number;
    stays: number;
    tables: number;
    by_status: Record<ApiReservationStatus, number>;
    /** Percentage (0-100). */
    cancellation_rate: number;
  };
  /**
   * collected = completed payments (server-verified); commission = Staydine's share frozen on each
   * payment; net = collected − commission (owed to the venue); expected = honoured stays of the period.
   */
  revenue: { collected: number; commission: number; net: number; expected: number; currency: 'XOF' };
  occupancy: { room_nights: number; rate: number };
  covers: number;
  today: { arrivals: number; departures: number };
  daily: { date: string; bookings: number; revenue: number }[];
}

/* ------------------------------------------------------------------ Administration (step 5) */

/** pending → published | rejected; published ⇄ suspended. Only published venues are public. */
export type VenueStatus = 'pending' | 'published' | 'rejected' | 'suspended';
export type AdminVenueAction = 'approve' | 'reject' | 'suspend' | 'republish';

export interface VenueProposal {
  type: 'hotels' | 'restaurants';
  name: string;
  address: string;
  city: string;
  country?: string;
  phone?: string;
  description?: string;
}

/** A venue I own or proposed, with its moderation status. */
export interface OwnVenue {
  id: number;
  type: 'hotels' | 'restaurants';
  name: string;
  address: string;
  city: string;
  phone: string | null;
  status: VenueStatus;
  /** Reason given by Staydine when rejected or suspended. */
  status_reason: string | null;
  reviewed_at: string | null;
  created_at: string | null;
}

/* Isolated admin space: separate admin app, dedicated login with mandatory 2FA and a short-lived
 * "admin-session" token — the only token accepted on admin routes (client / Pro tokens get 401). */

/** `POST admin/auth/login`. `totp_code` is mandatory (admins must enable 2FA from their account first). */
export interface AdminLoginPayload {
  email: string;
  password: string;
  totp_code: string;
}

/** `POST admin/auth/login` (200). Send `token` as Bearer on admin routes until `expires_at` (ISO 8601). */
export interface AdminLoginResponse {
  token: string;
  user: ApiUser;
  expires_at: string;
}

/** `GET admin/auth/me`. */
export interface AdminSessionInfo {
  user: ApiUser;
  expires_at: string | null;
}

/**
 * Admin auth errors (`code` in the JSON body):
 * - 401 (no code): wrong credentials or not an admin — never tells which;
 * - 403 `admin_totp_required`: the admin has no 2FA enabled;
 * - 422 `{ requires_totp: true }`: TOTP code missing, wrong or already used (429 after 5 wrong codes);
 * - 403 `admin_ip_denied`: address outside ADMIN_ALLOWED_IPS (login and every admin route);
 * - 401 `admin_session_required`: admin route called without a live admin-session token (expired, revoked,
 *   or a client / Pro token) → back to the admin login screen.
 */
export const ADMIN_AUTH_ERRORS = {
  totpRequired: 'admin_totp_required',
  ipDenied: 'admin_ip_denied',
  sessionRequired: 'admin_session_required',
} as const;
export type AdminAuthErrorCode = (typeof ADMIN_AUTH_ERRORS)[keyof typeof ADMIN_AUTH_ERRORS];

/** `GET admin/audit-logs`: one state-changing (non-GET) request made in the admin space. */
export interface AdminAuditLog {
  id: number;
  user: { id: number; name: string; email: string } | null;
  method: 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  /** e.g. `/api/admin/users/12/suspend` */
  path: string;
  route_name: string | null;
  ip: string | null;
  /** Truncated to 255 characters. */
  user_agent: string | null;
  status_code: number;
  created_at: string;
}

/** Filters of GET admin/audit-logs. `q` searches path, route name, IP and the admin's name / email (case-insensitive, max 100 chars). */
export interface AdminAuditLogsQuery {
  q?: string;
  method?: 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  user_id?: number;
  from?: string;
  to?: string;
  page?: number;
}

export interface AdminAuditLogsResponse {
  data: AdminAuditLog[];
  meta: { page: number; last_page: number; total: number };
}

export interface AdminVenue extends OwnVenue {
  owner: { id: number; name: string; email: string; role: UserRole } | null;
}

export interface AdminUser {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  role: UserRole;
  email_verified: boolean;
  totp_enabled: boolean;
  suspended_at: string | null;
  suspension_reason: string | null;
  created_at: string | null;
  counts: { hotels: number | null; restaurants: number | null; stays: number | null; tables: number | null };
}

export interface AdminUsersResponse {
  data: AdminUser[];
  meta: { page: number; last_page: number; total: number };
}

export const VENUE_STATUS_LABELS: Record<VenueStatus, string> = {
  pending: 'En attente de validation',
  published: 'Publié',
  rejected: 'Refusé',
  suspended: 'Suspendu',
};

/* ------------------------------------------------------------------ Transactions & commissions (step 6) */

export const adminCommissionPath = (type: 'hotels' | 'restaurants', id: number) => `admin/venues/${type}/${id}/commission`;

export interface AdminReservation {
  kind: 'hotel' | 'restaurant';
  booking_code: string;
  status: ApiReservationStatus;
  venue: string | null;
  unit: string | null;
  starts_at: string;
  ends_at: string | null;
  guests: number;
  /** Stays only (tables have no price). */
  amount: number | null;
  payment_status: PaymentStatus | null;
  guest: { name: string | null; email: string | null };
  created_at: string | null;
}

export interface AdminPayment {
  id: number;
  booking_code: string | null;
  venue: string | null;
  guest_email: string | null;
  method: string;
  provider: string | null;
  provider_reference: string | null;
  status: PaymentStatus;
  amount: number;
  /** Sum of completed refunds. */
  refunded: number;
  /** Frozen when the payment completed (null before), net of refunds. */
  commission_rate: number | null;
  commission: number | null;
  payout: number | null;
  created_at: string | null;
  paid_at: string | null;
}

export interface AdminPaymentsResponse {
  data: AdminPayment[];
  /** collected is net of refunds. */
  totals: { count: number; collected: number; refunded: number; commission: number; payout: number };
}

export interface CommissionStatement {
  period: { from: string; to: string };
  /** In %. */
  default_rate: number;
  totals: { payments: number; collected: number; commission: number; payout: number };
  venues: {
    venue: { type: 'hotels'; id: number; name: string; commission_rate: number; custom_rate: boolean } | null;
    payments: number;
    collected: number;
    commission: number;
    payout: number;
  }[];
}

/* ------------------------------------------------------------------ Refunds (step 7a) */

export const adminRefundPath = (paymentId: number) => `admin/payments/${paymentId}/refund`;

/** What cancelling now would refund (shown before the guest confirms). */
export interface RefundQuote {
  paid: number;
  refundable: number;
  cancellation_policy: CancellationPolicy;
  free_cancellation_until: string | null;
  late_cancellation_fee_percent: number;
  /** One sentence, e.g. "Annulation gratuite jusqu’au 12/12/2026 à 14:00, puis 50 % du montant payé retenus." */
  policy: string;
}

export interface AdminRefund {
  id: number;
  payment_id: number;
  booking_code: string | null;
  amount: number;
  commission_refund: number;
  payout_refund: number;
  reason: string;
  initiated_by: 'guest' | 'host' | 'admin';
  status: 'pending' | 'completed' | 'failed';
  processed_at: string | null;
}

/* ------------------------------------------------------------------ Claims (step 7b) */

export type ClaimCategory = 'service' | 'billing' | 'safety' | 'other';
export type ClaimStatus = 'open' | 'in_review' | 'resolved' | 'rejected';

export const CLAIM_CATEGORY_LABELS: Record<ClaimCategory, string> = {
  service: 'Service ou prestation',
  billing: 'Facturation ou paiement',
  safety: 'Sécurité ou hygiène',
  other: 'Autre',
};

export const CLAIM_STATUS_LABELS: Record<ClaimStatus, string> = {
  open: 'Ouverte',
  in_review: 'En cours d’examen',
  resolved: 'Résolue',
  rejected: 'Rejetée',
};

export interface ClaimInput {
  booking_code: string;
  category: ClaimCategory;
  subject: string;
  message: string;
}

export interface ClaimSummary {
  id: number;
  booking_code: string;
  kind: 'hotel' | 'restaurant';
  venue_name: string | null;
  category: ClaimCategory;
  subject: string;
  status: ClaimStatus;
  resolution: string | null;
  refund_amount: number | null;
  guest_name: string | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface ClaimMessageItem {
  id: number;
  author_role: 'guest' | 'host' | 'admin';
  author_name: string | null;
  body: string;
  created_at: string | null;
}

export interface ClaimDetail extends ClaimSummary {
  messages: ClaimMessageItem[];
}

/** Admin decision: `resolved` may refund the booking's online payment. */
export interface ClaimDecision {
  status: 'resolved' | 'rejected';
  resolution: string;
  refund_amount?: number;
}

// --- Favorites and recent searches (roadmap step 8a) -------------------------

/** Hotel and restaurant ids overlap: a favorite is always (type, id). */
export type FavoriteType = 'hotel' | 'restaurant';

export interface FavoriteRef {
  type: FavoriteType;
  id: number;
}

export interface SavedFavorite extends FavoriteRef {
  created_at: string | null;
}

export interface SearchInput {
  query: string;
  type?: FavoriteType | null;
  city?: string | null;
}

export interface RecentSearch {
  id: number;
  query: string;
  type: FavoriteType | null;
  city: string | null;
  searched_at: string | null;
}

// --- Direct contact with a venue (roadmap step 8b) ---------------------------

/** Start a thread with a venue (or add to the existing one with that venue). */
export interface ContactInput {
  venue_type: FavoriteType;
  venue_id: number;
  subject: string;
  message: string;
}

export interface ConversationSummary {
  id: number;
  venue_type: FavoriteType;
  venue_id: number;
  venue_name: string | null;
  venue_phone: string | null;
  subject: string;
  /** Host side only. */
  guest_name: string | null;
  last_message_at: string | null;
  /** A message from the other side not opened yet. */
  unread: boolean;
  created_at: string | null;
}

export interface ConversationMessage {
  id: number;
  author_role: 'guest' | 'host';
  author_name: string | null;
  body: string;
  created_at: string | null;
}

export interface ConversationDetail extends ConversationSummary {
  messages: ConversationMessage[];
}

// --- Venue team and access levels (roadmap step 8c) ---------------------------

/** Access level on a venue: owner (or admin) · manager (all but the team) · reception (bookings, check-in, messages, claims). */
export type VenueAccessRole = 'owner' | 'manager' | 'reception';
export type StaffRole = Exclude<VenueAccessRole, 'owner'>;

export const VENUE_ACCESS_LABELS: Record<VenueAccessRole, string> = {
  owner: 'Propriétaire',
  manager: 'Gérant',
  reception: 'Réception',
};

export const VENUE_ACCESS_HINTS: Record<VenueAccessRole, string> = {
  owner: 'Tout, y compris l’équipe',
  manager: 'Catalogue, prix, horaires, chiffre d’affaires, avis, réservations',
  reception: 'Réservations, check-in, messages et réclamations',
};

export interface StaffMember {
  /** null for the owner row. */
  id: number | null;
  user_id: number;
  name: string | null;
  email: string | null;
  role: VenueAccessRole;
  added_at: string | null;
}

/** The person must already have a Staydine account with this e-mail. */
export interface StaffInput {
  email: string;
  role: StaffRole;
}

/* ------------------------------------------------------------------ Table availability */

/**
 * Same rule as `POST table-reservations`: a time is free when a table of the area seats the
 * party and no active booking on it starts less than 2 h away. Times follow the opening hours
 * (every 30 min, last seating 1 h before closing; today, at least 30 min from now).
 */
export type TableAvailabilityStatus = 'available' | 'full' | 'closed';

/** `GET restaurants/availability?date=Y-m-d&time=H:i&guests=n` (public). */
export interface ApiRestaurantsAvailability {
  date: string;
  time: string;
  guests: number;
  /** Published restaurants by id. `closed`: not a bookable time that day. */
  restaurants: Record<string, TableAvailabilityStatus>;
}

/** `GET restaurants/{id}/slots?date=Y-m-d&guests=n[&area=vip]` (public). */
export interface ApiRestaurantSlots {
  date: string;
  guests: number;
  area: DiningArea | null;
  /** Empty when the restaurant is closed that day. */
  slots: { time: string; available: boolean }[];
}

export const AVAILABILITY_ENDPOINTS = {
  restaurants: 'restaurants/availability',
  restaurantSlots: (restaurantId: number | string) => `restaurants/${restaurantId}/slots`,
};

/* ------------------------------------------------------------------ Cancellation, changes, PIN */

/**
 * Cancellation policy of an offer (room, table), copied on the booking when it is made:
 *  - `flexible`        free until `free_cancellation_until`, then `late_cancellation_fee_percent` of
 *                      the online payment is kept (100 = nothing back);
 *  - `non_refundable`  nothing paid online comes back; dates and party cannot be changed.
 * A cancellation by the venue is always fully refunded.
 */
export type CancellationPolicy = 'flexible' | 'non_refundable';

export const CANCELLATION_POLICY_LABELS: Record<CancellationPolicy, string> = {
  flexible: 'Annulation gratuite',
  non_refundable: 'Non remboursable',
};

/** Fields of a booking about its cancellation policy and the guest's notes. */
export interface ReservationPolicyFields {
  cancellation_policy?: CancellationPolicy | null;
  /** ISO 8601; null for `non_refundable` or bookings made before policies. */
  free_cancellation_until?: string | null;
  late_cancellation_fee_percent?: number | null;
  special_requests?: string | null;
}

/**
 * `PATCH me/bookings/{code}`: only the fields sent change.
 * Dates / time / party only while cancellation is free and not `non_refundable`, on the same room
 * or a table of the same restaurant and area (the server may move the booking to another table).
 * Once something was paid online, a change that would alter the online amount is refused (422 `status`).
 * Notes (`special_requests`, `arrival_time`) can change until arrival. Answer: the updated booking.
 */
export interface ChangeHotelReservationPayload {
  check_in_date?: string;
  check_out_date?: string;
  guests?: number;
  arrival_time?: string | null;
  special_requests?: string | null;
}

export interface ChangeTableReservationPayload {
  reservation_date?: string;
  reservation_time?: string;
  number_of_people?: number;
  special_requests?: string | null;
}

/** Field → before / after (amount_total, table, dates, time, party, notes). */
export type ReservationChangeSet = Record<string, { from: string | number | null; to: string | number | null }>;

export interface ReservationChangeEntry {
  id: number;
  actor: 'guest' | 'host';
  actor_name: string | null;
  changes: ReservationChangeSet;
  created_at: string | null;
}

/** `GET me/bookings/{code}/changes`: what may change now (and why not), plus the history. */
export interface ReservationChangeOptions {
  can_change_notes: boolean;
  can_change_schedule: boolean;
  /** Why dates / party are locked (shown as is), null when they may change. */
  reason: string | null;
  cancellation: RefundQuote;
  history: ReservationChangeEntry[];
}

/** `POST bookings/manage` and `POST bookings/manage/cancel` (no account; throttled; 422 on `pin`). */
export interface ManageBookingInput {
  booking_code: string;
  /** 6 digits, from the confirmation e-mail. */
  pin: string;
}

/** A booking opened with code + PIN: no account data. */
export interface ManagedBooking {
  booking_code: string;
  kind: 'hotel' | 'restaurant';
  venue: { id: number | null; name: string | null; address: string | null; city: string | null };
  unit: string | null;
  starts_at: string;
  ends_at: string | null;
  /** Table time, or the arrival time announced for a stay. */
  time: string | null;
  guests: number;
  status: ApiReservationStatus;
  special_requests: string | null;
  amount_total: number;
  amount_paid_online: number;
  amount_due_on_site: number;
  cancellation: RefundQuote;
}

export const BOOKING_CHANGE_ENDPOINTS = {
  options: (code: string) => `me/bookings/${encodeURIComponent(code)}/changes`,
  change: (code: string) => `me/bookings/${encodeURIComponent(code)}`,
  manage: 'bookings/manage',
  manageCancel: 'bookings/manage/cancel',
  hostHistory: (code: string) => `host/reservations/${encodeURIComponent(code)}/changes`,
} as const;
