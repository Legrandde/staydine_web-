import { api, extractError } from './client';
import { BOOKING_CHANGE_ENDPOINTS } from '../shared/apiContract';
import type {
  ChangeHotelReservationPayload,
  ChangeTableReservationPayload,
  ManagedBooking,
  ReservationChangeOptions,
} from '../shared/apiContract';

/** What the guest may change on one of their bookings right now, and the change history. */
export async function fetchChangeOptions(code: string): Promise<ReservationChangeOptions> {
  try {
    return (await api.get<ReservationChangeOptions>(BOOKING_CHANGE_ENDPOINTS.options(code))).data;
  } catch (err) {
    throw new Error(extractError(err, 'Impossible de charger la réservation.'), { cause: err });
  }
}

/** PATCH me/bookings/{code}: only the fields given change (422 messages are shown as is). */
export async function changeBooking(code: string, payload: ChangeHotelReservationPayload | ChangeTableReservationPayload) {
  try {
    return (await api.patch(BOOKING_CHANGE_ENDPOINTS.change(code), payload)).data;
  } catch (err) {
    throw new Error(extractError(err, 'Modification impossible.'), { cause: err });
  }
}

/** Code + PIN of the confirmation e-mail, without an account. */
export async function lookupManagedBooking(code: string, pin: string): Promise<ManagedBooking> {
  try {
    return (await api.post<ManagedBooking>(BOOKING_CHANGE_ENDPOINTS.manage, { booking_code: code.trim(), pin: pin.trim() })).data;
  } catch (err) {
    throw new Error(extractError(err, 'Réservation introuvable.'), { cause: err });
  }
}

export async function cancelManagedBooking(code: string, pin: string): Promise<ManagedBooking> {
  try {
    return (await api.post<ManagedBooking>(BOOKING_CHANGE_ENDPOINTS.manageCancel, { booking_code: code.trim(), pin: pin.trim() })).data;
  } catch (err) {
    throw new Error(extractError(err, 'Annulation impossible.'), { cause: err });
  }
}
