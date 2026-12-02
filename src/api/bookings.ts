import { api, extractError, fetchRestaurantDetail, hasAuthToken, isUnauthorized, toApiId } from './client';
import type { Hotel, PaymentMethod, PaymentStatus, Reservation, Restaurant, RestaurantTable } from '../types';

/** Booking failure with a user-facing French message. `needsAuth` asks the UI to open login. */
export class BookingError extends Error {
  readonly needsAuth: boolean;
  constructor(message: string, needsAuth = false) {
    super(message);
    this.needsAuth = needsAuth;
  }
}

export interface BookingResult {
  id: number;
  bookingCode: string;
  totalPrice?: number;
  /** Set when the booking exists but a secondary step (payment, pre-order) failed. */
  notice?: string;
}

interface ServerReservation {
  id: number;
  booking_code?: string;
  total_price?: number | string;
}

const LOGIN_REQUIRED = 'Connectez-vous pour réserver : la réservation est liée à votre compte.';
const DEMO_VENUE = 'Cet établissement de démonstration n’est pas réservable en ligne pour le moment.';

function requireAuth() {
  if (!hasAuthToken()) throw new BookingError(LOGIN_REQUIRED, true);
}

async function post<T>(url: string, body: object, fallback: string): Promise<T> {
  try {
    return (await api.post<T>(url, body)).data;
  } catch (err) {
    throw new BookingError(extractError(err, fallback), isUnauthorized(err));
  }
}

function toResult(data: ServerReservation): BookingResult {
  if (!data?.booking_code) throw new BookingError('Réponse serveur invalide : code de réservation absent.');
  return {
    id: data.id,
    bookingCode: data.booking_code,
    totalPrice: data.total_price != null ? Number(data.total_price) : undefined,
  };
}

/** Smallest table able to seat the party. */
export function pickTable(tables: RestaurantTable[], guests: number): RestaurantTable | null {
  return (
    [...tables].filter((t) => t.capacity >= guests).sort((a, b) => a.capacity - b.capacity)[0] ??
    null
  );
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
}): Promise<BookingResult> {
  requireAuth();
  const roomId = toApiId(input.roomId);
  if (!roomId) throw new BookingError(DEMO_VENUE);

  return toResult(
    await post<ServerReservation>(
      'hotel-reservations',
      { room_id: roomId, check_in_date: input.checkIn, check_out_date: input.checkOut, guests: input.guests },
      'Réservation de la chambre impossible.'
    )
  );
}

/**
 * POST table-reservations on a real table of the restaurant (smallest capacity ≥ guests),
 * then POST orders with the pre-ordered menu items (total computed server side).
 */
export async function bookTable(input: {
  restaurantId: string;
  date: string;
  time: string;
  guests: number;
  preferredTableId?: number;
  items: { menuItemId: string; quantity: number }[];
}): Promise<BookingResult> {
  requireAuth();
  const restaurantId = toApiId(input.restaurantId);
  if (!restaurantId) throw new BookingError(DEMO_VENUE);

  const items = input.items.filter((i) => i.quantity > 0);
  const orderItems = items.map((i) => ({ menu_item_id: toApiId(i.menuItemId), quantity: i.quantity }));
  if (orderItems.some((i) => i.menu_item_id === null)) {
    throw new BookingError('Pré-commande indisponible : la carte de ce restaurant n’est pas encore en ligne.');
  }

  let tables: RestaurantTable[];
  try {
    tables = (await fetchRestaurantDetail(restaurantId, '')).tables;
  } catch (err) {
    throw new BookingError(extractError(err, 'Impossible de charger les tables du restaurant.'));
  }
  const preferred = input.preferredTableId
    ? tables.find((t) => t.id === input.preferredTableId && t.capacity >= input.guests)
    : undefined;
  const table = preferred ?? pickTable(tables, input.guests);
  if (!table) throw new BookingError(`Aucune table disponible pour ${input.guests} personne(s).`);

  const result = toResult(
    await post<ServerReservation>(
      'table-reservations',
      {
        table_id: table.id,
        reservation_date: input.date,
        reservation_time: input.time,
        number_of_people: input.guests,
      },
      'Réservation de la table impossible.'
    )
  );
  result.totalPrice = undefined;

  if (orderItems.length) {
    try {
      const order = (await api.post<{ total_price?: number | string }>('orders', {
        restaurant_id: restaurantId,
        items: orderItems,
      })).data;
      if (order.total_price != null) result.totalPrice = Number(order.total_price);
    } catch (err) {
      result.notice = `Table confirmée, mais pré-commande refusée : ${extractError(err, 'erreur inconnue')}.`;
    }
  }
  return result;
}

/** PUT {hotel|table}-reservations/{id} { status: 'cancelled' } (guests may only cancel). */
export async function cancelBooking(kind: 'hotel' | 'restaurant', serverId: number): Promise<void> {
  requireAuth();
  const resource = kind === 'hotel' ? 'hotel-reservations' : 'table-reservations';
  try {
    await api.put(`${resource}/${serverId}`, { status: 'cancelled' });
  } catch (err) {
    throw new BookingError(extractError(err, 'Impossible d’annuler la réservation.'), isUnauthorized(err));
  }
}

type RawRecord = Record<string, unknown>;

function mapServerStatus(raw: unknown): Reservation['status'] {
  const s = String(raw ?? 'pending');
  if (s === 'cancelled') return 'cancelled';
  if (s === 'completed') return 'completed';
  return 'upcoming';
}

function diffNights(checkIn: string, checkOut: string): number {
  const a = Date.parse(checkIn);
  const b = Date.parse(checkOut);
  if (Number.isNaN(a) || Number.isNaN(b) || b <= a) return 1;
  return Math.max(1, Math.round((b - a) / (24 * 60 * 60 * 1000)));
}

/** Fetches the authenticated user's hotel and table reservations from GuestHub. */
export async function fetchMyReservations(
  hotels: Hotel[],
  restaurants: Restaurant[]
): Promise<Reservation[]> {
  if (!hasAuthToken()) return [];

  const [hotelRes, tableRes] = await Promise.all([
    api.get<RawRecord[]>('hotel-reservations').then((r) => (Array.isArray(r.data) ? r.data : [])),
    api.get<RawRecord[]>('table-reservations').then((r) => (Array.isArray(r.data) ? r.data : [])),
  ]);

  const mappedHotels: Reservation[] = hotelRes.map((row) => {
    const room = (row.room as RawRecord | undefined) ?? {};
    const hotelId = String(room.hotel_id ?? '');
    const hotel = hotels.find((h) => h.id === hotelId) ?? hotels[0];
    const checkIn = String(row.check_in_date ?? '').slice(0, 10);
    const checkOut = String(row.check_out_date ?? '').slice(0, 10);
    const nights = diffNights(checkIn, checkOut);
    const paymentRow = row.payment as RawRecord | undefined;
    const payMethod = (paymentRow?.payment_method as PaymentMethod | undefined) ?? 'on_site';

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
      roomName: room.type ? String(room.type) : undefined,
      paymentMethod: payMethod,
      payment: paymentRow
        ? {
            id: Number(paymentRow.id),
            method: payMethod,
            status: String(paymentRow.status ?? 'pending') as PaymentStatus,
            checkoutUrl: paymentRow.checkout_url ? String(paymentRow.checkout_url) : undefined,
          }
        : undefined,
      status: mapServerStatus(row.status),
      createdAt: String(row.created_at ?? new Date().toISOString()),
    };
  });

  const mappedTables: Reservation[] = tableRes.map((row) => {
    const table = (row.table as RawRecord | undefined) ?? {};
    const restId = String(table.restaurant_id ?? '');
    const rest = restaurants.find((r) => r.id === restId) ?? restaurants[0];
    const date = String(row.reservation_date ?? '').slice(0, 10);
    const time = String(row.reservation_time ?? '20:00').slice(0, 5);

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
      status: mapServerStatus(row.status),
      createdAt: String(row.created_at ?? new Date().toISOString()),
    };
  });

  return [...mappedHotels, ...mappedTables].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
