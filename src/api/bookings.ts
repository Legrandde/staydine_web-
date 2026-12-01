import { api, extractError, fetchRestaurantDetail, hasAuthToken, isUnauthorized, toApiId } from './client';
import type { PaymentMethod, RestaurantTable } from '../types';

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
 * POST hotel-reservations (server computes total_price and booking_code),
 * then POST payments for online methods (amount computed server side, status pending).
 */
export async function bookHotelRoom(input: {
  roomId: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  paymentMethod: PaymentMethod;
}): Promise<BookingResult> {
  requireAuth();
  const roomId = toApiId(input.roomId);
  if (!roomId) throw new BookingError(DEMO_VENUE);

  const result = toResult(
    await post<ServerReservation>(
      'hotel-reservations',
      { room_id: roomId, check_in_date: input.checkIn, check_out_date: input.checkOut, guests: input.guests },
      'Réservation de la chambre impossible.'
    )
  );

  if (input.paymentMethod !== 'on_site') {
    try {
      await api.post('payments', { booking_code: result.bookingCode, payment_method: input.paymentMethod });
    } catch (err) {
      result.notice = `Paiement non initié : ${extractError(err, 'erreur inconnue')}. Vous pourrez régler sur place.`;
    }
  }
  return result;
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
  const table = pickTable(tables, input.guests);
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

/** PUT {hotel|table}-reservations/{id} { status: 'cancelled' } — guests may only cancel. */
export async function cancelBooking(kind: 'hotel' | 'restaurant', serverId: number): Promise<void> {
  requireAuth();
  const resource = kind === 'hotel' ? 'hotel-reservations' : 'table-reservations';
  try {
    await api.put(`${resource}/${serverId}`, { status: 'cancelled' });
  } catch (err) {
    throw new BookingError(extractError(err, 'Impossible d’annuler la réservation.'), isUnauthorized(err));
  }
}
