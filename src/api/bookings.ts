import { api, extractError, hasAuthToken, toApiError, toApiId } from './client';
import { ENDPOINTS, toReservationStatus } from '../shared/apiContract';
import type {
  ApiHotelReservation,
  ApiOrder,
  ApiTableReservation,
  CreateHotelReservationPayload,
  CreateOrderPayload,
  CreateTableReservationPayload,
  PaymentMethod,
} from '../shared/apiContract';
import type { DiningAreaKind, Hotel, PreOrderItem, Reservation, Restaurant } from '../types';
import { areaName, toAreaKind } from '../lib/areas';
import { paymentFieldsOf, type ApiPaymentFields } from '../lib/paymentPolicy';

/**
 * Booking failure with a user-facing French message.
 * `needsAuth` asks the UI to open login; `needsEmailVerification` to open the email OTP step.
 */
export class BookingError extends Error {
  readonly needsAuth: boolean;
  readonly needsEmailVerification: boolean;
  constructor(message: string, needsAuth = false, needsEmailVerification = false) {
    super(message);
    this.needsAuth = needsAuth;
    this.needsEmailVerification = needsEmailVerification;
  }

  /** Maps any API failure through the shared error model. */
  static from(err: unknown, fallback: string): BookingError {
    const apiError = toApiError(err, fallback);
    return new BookingError(apiError.message, apiError.kind === 'unauthorized', apiError.kind === 'email_unverified');
  }
}

export interface BookingResult {
  id: number;
  bookingCode: string;
  totalPrice?: number;
  /** Table the server assigned (C4): may differ from the one the guest preferred. */
  tableId?: number;
  tableNumber?: number | string;
  /** Dining area the booking was made in, and its supplement (FCFA, paid on site). */
  area?: DiningAreaKind;
  supplement?: number;
  /** Set when the booking exists but a secondary step (payment, pre-order) failed. */
  notice?: string;
  /** Status, payment rule, amounts and deadline decided by GuestHub. */
  payment: ReturnType<typeof paymentFieldsOf>;
}

interface ServerReservation extends ApiPaymentFields {
  id: number;
  booking_code?: string;
  total_price?: number | string;
  table?: { id?: number; table_number?: number | string; label?: string | null };
  area?: string | null;
  supplement?: number | string | null;
}

/** Fields GuestHub adds to table bookings for dining areas (not yet in the shared contract). */
type AreaFields = {
  area?: string | null;
  supplement?: number | string | null;
  table?: { label?: string | null };
};

/** Payment fields GuestHub now also returns on table bookings (same shape as hotel bookings). */
type TablePaymentFields = Pick<ApiHotelReservation, 'payment_method' | 'payment'>;

/** Area name and supplement of a table booking; the name only when it is not the main room. */
function areaOf(row: AreaFields): Pick<Reservation, 'areaLabel' | 'supplement'> {
  const area = toAreaKind(row.area);
  const supplement = row.supplement != null && Number(row.supplement) > 0 ? Number(row.supplement) : undefined;
  return { areaLabel: area === 'main' ? undefined : areaName(area, row.table?.label), supplement };
}

const LOGIN_REQUIRED = 'Connectez-vous pour réserver : la réservation est liée à votre compte.';
const NOT_BOOKABLE = 'Cet établissement n’est pas réservable en ligne pour le moment.';

function requireAuth() {
  if (!hasAuthToken()) throw new BookingError(LOGIN_REQUIRED, true);
}

async function post<T>(url: string, body: object, fallback: string): Promise<T> {
  try {
    return (await api.post<T>(url, body)).data;
  } catch (err) {
    throw BookingError.from(err, fallback);
  }
}

/** Special requests and arrival time, only when filled in. */
function notesPayload(specialRequests?: string, arrivalTime?: string) {
  const requests = specialRequests?.trim();
  return {
    ...(requests ? { special_requests: requests } : {}),
    ...(arrivalTime ? { arrival_time: arrivalTime } : {}),
  };
}

function toResult(data: ServerReservation): BookingResult {
  if (!data?.booking_code) throw new BookingError('Réponse serveur invalide : code de réservation absent.');
  return {
    id: data.id,
    bookingCode: data.booking_code,
    totalPrice: data.total_price != null ? Number(data.total_price) : undefined,
    payment: paymentFieldsOf(data),
  };
}

/**
 * POST hotel-reservations (server computes total_price and booking_code).
 * Online payment is started afterwards by `usePayment` (see api/payments.ts).
 */
export async function bookHotelRoom(input: {
  roomId: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  paymentMethod: PaymentMethod;
  /** Sent to the venue; empty = none. */
  specialRequests?: string;
  /** HH:MM, empty = not announced. */
  arrivalTime?: string;
}): Promise<BookingResult> {
  requireAuth();
  const roomId = toApiId(input.roomId);
  if (!roomId) throw new BookingError(NOT_BOOKABLE);

  const payload: CreateHotelReservationPayload = {
    room_id: roomId,
    check_in_date: input.checkIn,
    check_out_date: input.checkOut,
    guests: input.guests,
    payment_method: input.paymentMethod,
    ...notesPayload(input.specialRequests, input.arrivalTime),
  };
  return toResult(
    await post<ServerReservation>(
      ENDPOINTS.hotelReservations,
      payload,
      'Réservation de la chambre impossible.'
    )
  );
}

/**
 * POST table-reservations with the restaurant: GuestHub picks the smallest free table that seats
 * the party (C4), keeping the preferred one when it fits. Then POST orders tied to the booking
 * code (C3), so the pre-order shows up on the booking and on the host's pass scan.
 */
export async function bookTable(input: {
  restaurantId: string;
  date: string;
  time: string;
  guests: number;
  preferredTableId?: number;
  /** Dining area to book in; without it GuestHub books the main room. */
  area?: DiningAreaKind;
  /** 422 when it does not match the offer's payment policy. */
  paymentMethod: PaymentMethod;
  items: { menuItemId: string; quantity: number }[];
  /** Sent to the venue; empty = none. */
  specialRequests?: string;
}): Promise<BookingResult> {
  requireAuth();
  const restaurantId = toApiId(input.restaurantId);
  if (!restaurantId) throw new BookingError(NOT_BOOKABLE);

  const items = input.items.filter((i) => i.quantity > 0);
  const orderItems = items.map((i) => ({ menu_item_id: toApiId(i.menuItemId), quantity: i.quantity }));
  if (orderItems.some((i) => i.menu_item_id === null)) {
    throw new BookingError('Pré-commande indisponible : la carte de ce restaurant n’est pas encore en ligne.');
  }

  const payload: CreateTableReservationPayload & { area?: DiningAreaKind; payment_method: PaymentMethod } = {
    restaurant_id: restaurantId,
    table_id: input.preferredTableId ?? null,
    ...(input.area ? { area: input.area } : {}),
    reservation_date: input.date,
    reservation_time: input.time,
    number_of_people: input.guests,
    payment_method: input.paymentMethod,
    ...notesPayload(input.specialRequests),
  };
  const data = await post<ServerReservation>(ENDPOINTS.tableReservations, payload, 'Réservation de la table impossible.');
  const result = toResult(data);
  result.totalPrice = undefined;
  result.tableId = data.table?.id;
  result.tableNumber = data.table?.table_number;
  result.area = data.area ? toAreaKind(data.area) : input.area;
  result.supplement = data.supplement != null && Number(data.supplement) > 0 ? Number(data.supplement) : undefined;

  if (orderItems.length) {
    const order: CreateOrderPayload = {
      booking_code: result.bookingCode,
      items: orderItems as CreateOrderPayload['items'],
    };
    try {
      const { data: saved } = await api.post<ApiOrder>(ENDPOINTS.orders, order);
      if (saved.total_price != null) result.totalPrice = Number(saved.total_price);
    } catch (err) {
      result.notice = `Table réservée, mais pré-commande refusée : ${extractError(err, 'erreur inconnue')}.`;
    }
  }
  return result;
}

/** PUT {hotel|table}-reservations/{id} { status: 'cancelled' } (guests may only cancel). */
export async function cancelBooking(kind: 'hotel' | 'restaurant', serverId: number): Promise<void> {
  requireAuth();
  const resource = kind === 'hotel' ? ENDPOINTS.hotelReservations : ENDPOINTS.tableReservations;
  try {
    await api.put(`${resource}/${serverId}`, { status: 'cancelled' });
  } catch (err) {
    throw BookingError.from(err, 'Impossible d’annuler la réservation.');
  }
}

function diffNights(checkIn: string, checkOut: string): number {
  const a = Date.parse(checkIn);
  const b = Date.parse(checkOut);
  if (Number.isNaN(a) || Number.isNaN(b) || b <= a) return 1;
  return Math.max(1, Math.round((b - a) / (24 * 60 * 60 * 1000)));
}

/** Lines of the booking's pre-orders (C3), priced as the server stored them. */
function toPreOrderItems(orders: ApiOrder[] | undefined): PreOrderItem[] {
  return (orders ?? []).flatMap((order) =>
    (order.items ?? []).map((line) => ({
      id: String(line.menu_item?.id ?? line.id),
      name: line.menu_item?.name ?? 'Plat',
      quantity: Number(line.quantity) || 0,
      price: Number(line.price) || 0,
    }))
  );
}

/** Fetches the authenticated user's hotel and table reservations from GuestHub. */
export async function fetchMyReservations(
  hotels: Hotel[],
  restaurants: Restaurant[]
): Promise<Reservation[]> {
  if (!hasAuthToken()) return [];

  const [hotelRes, tableRes] = await Promise.all([
    api.get<(ApiHotelReservation & ApiPaymentFields)[]>(ENDPOINTS.hotelReservations).then((r) => (Array.isArray(r.data) ? r.data : [])),
    api.get<(ApiTableReservation & AreaFields & ApiPaymentFields & TablePaymentFields)[]>(ENDPOINTS.tableReservations).then((r) => (Array.isArray(r.data) ? r.data : [])),
  ]);

  const mappedHotels: Reservation[] = hotelRes.map((row) => {
    const room = row.room ?? {};
    const hotelId = String(room.hotel_id ?? '');
    const hotel = hotels.find((h) => h.id === hotelId) ?? hotels[0];
    const checkIn = String(row.check_in_date ?? '').slice(0, 10);
    const checkOut = String(row.check_out_date ?? '').slice(0, 10);
    const nights = diffNights(checkIn, checkOut);
    const paymentRow = row.payment ?? undefined;
    // The booking keeps the chosen method (C7), even before any payment attempt exists.
    const payMethod: PaymentMethod = paymentRow?.payment_method ?? row.payment_method ?? 'on_site';

    return {
      id: `htl-${String(row.id)}`,
      serverId: Number(row.id),
      code: String(row.booking_code || `SD-HTL-${String(row.id)}`),
      kind: 'hotel',
      venueId: hotel?.id ?? hotelId,
      venueName: hotel?.name ?? 'Hôtel Staydine',
      venueCity: hotel ? `${hotel.neighborhood}, ${hotel.city}` : 'Sénégal',
      venueImage: hotel?.image ?? '/images/hero-hotel.jpg',
      dateLabel: checkIn || 'À confirmer',
      timeOrNights: `${nights} nuit${nights > 1 ? 's' : ''}`,
      guests: Number(row.guests) || 2,
      totalPrice: row.total_price != null ? Number(row.total_price) : undefined,
      roomName: room.type || undefined,
      paymentMethod: payMethod,
      payment: paymentRow
        ? {
            id: paymentRow.id,
            method: payMethod,
            status: paymentRow.status,
            checkoutUrl: paymentRow.checkout_url || undefined,
          }
        : undefined,
      status: toReservationStatus(row.status),
      ...paymentFieldsOf(row),
      createdAt: String(row.created_at ?? new Date().toISOString()),
    };
  });

  const mappedTables: Reservation[] = tableRes.map((row) => {
    const table = row.table ?? {};
    const restId = String(table.restaurant_id ?? '');
    const rest = restaurants.find((r) => r.id === restId) ?? restaurants[0];
    const date = String(row.reservation_date ?? '').slice(0, 10);
    const time = String(row.reservation_time ?? '20:00').slice(0, 5);
    const preOrderItems = toPreOrderItems(row.orders);
    const paymentRow = row.payment ?? undefined;
    const payMethod: PaymentMethod = paymentRow?.payment_method ?? row.payment_method ?? 'on_site';

    return {
      id: `rst-${String(row.id)}`,
      serverId: Number(row.id),
      code: String(row.booking_code || `SD-RST-${String(row.id)}`),
      kind: 'restaurant',
      venueId: rest?.id ?? restId,
      venueName: rest?.name ?? 'Restaurant Staydine',
      venueCity: rest ? `${rest.neighborhood}, ${rest.city}` : 'Sénégal',
      venueImage: rest?.image ?? '/images/restaut.jpg',
      dateLabel: date || 'À confirmer',
      timeOrNights: time,
      guests: Number(row.number_of_people) || 2,
      tableName: table.table_number != null ? `Table ${table.table_number}` : undefined,
      ...areaOf(row),
      preOrderItems: preOrderItems.length ? preOrderItems : undefined,
      totalPrice: preOrderItems.length ? preOrderItems.reduce((s, i) => s + i.price * i.quantity, 0) : undefined,
      paymentMethod: payMethod,
      payment: paymentRow
        ? { id: paymentRow.id, method: payMethod, status: paymentRow.status, checkoutUrl: paymentRow.checkout_url || undefined }
        : undefined,
      status: toReservationStatus(row.status),
      ...paymentFieldsOf(row),
      createdAt: String(row.created_at ?? new Date().toISOString()),
    };
  });

  return [...mappedHotels, ...mappedTables].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
