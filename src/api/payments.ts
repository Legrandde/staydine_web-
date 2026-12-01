import { api, extractError, isUnauthorized } from './client';
import { BookingError } from './bookings';
import type { PaymentMethod, PaymentStatus, Reservation } from '../types';

export type OnlinePaymentMethod = Exclude<PaymentMethod, 'on_site'>;

/** GuestHub `POST /payments` and `GET /payments/{id}` payload. */
export interface PaymentDTO {
  id: number;
  status: PaymentStatus;
  amount: number | string;
  payment_method: OnlinePaymentMethod;
  booking_code: string;
  provider?: string | null;
  provider_reference?: string | null;
  checkout_url?: string | null;
  paid_at?: string | null;
}

export const FINAL_PAYMENT_STATUSES: PaymentStatus[] = ['completed', 'failed', 'cancelled'];

export function isFinalPaymentStatus(status: PaymentStatus): boolean {
  return FINAL_PAYMENT_STATUSES.includes(status);
}

export function isOnlineMethod(method: PaymentMethod | undefined): method is OnlinePaymentMethod {
  return method === 'wave' || method === 'orange_money' || method === 'card';
}

export function paymentMethodOf(res: Reservation): PaymentMethod | undefined {
  return res.payment?.method ?? res.paymentMethod;
}

/** True when an online payment can be (re)started for this server booking. */
export function canPayOnline(res: Reservation): boolean {
  return (
    res.status === 'upcoming' &&
    Boolean(res.serverId) &&
    isOnlineMethod(paymentMethodOf(res)) &&
    res.payment?.status !== 'completed'
  );
}

/**
 * Where the provider sends the payer back. GuestHub only honours prefixes listed in
 * `PAYMENT_ALLOWED_RETURN_PREFIXES` (http://localhost by default): add the site URL in production.
 */
export function paymentReturnUrl(): string {
  return `${window.location.origin}/?payment=return`;
}

function fail(err: unknown, fallback: string): never {
  throw new BookingError(extractError(err, fallback), isUnauthorized(err));
}

/** Creates a pending payment for a booking (amount computed server side). 422 if already paid. */
export async function startPayment(
  bookingCode: string,
  method: OnlinePaymentMethod,
  returnUrl: string = paymentReturnUrl()
): Promise<PaymentDTO> {
  try {
    const { data } = await api.post<PaymentDTO>('payments', {
      booking_code: bookingCode,
      payment_method: method,
      return_url: returnUrl,
    });
    return data;
  } catch (err) {
    return fail(err, 'Impossible d’initier le paiement.');
  }
}

/** Current payment state — always re-fetch instead of trusting the return query string. */
export async function getPayment(id: number): Promise<PaymentDTO> {
  try {
    return (await api.get<PaymentDTO>(`payments/${id}`)).data;
  } catch (err) {
    return fail(err, 'Statut du paiement indisponible.');
  }
}

/* ----------------------------- Checkout window ----------------------------- */

let checkoutWindow: Window | null = null;

/**
 * Opens a blank tab synchronously, inside the click handler, so popup blockers allow it;
 * the checkout URL is loaded into it once the payment exists. Idempotent.
 */
export function reserveCheckoutWindow() {
  if (checkoutWindow && !checkoutWindow.closed) return;
  checkoutWindow = window.open('', '_blank');
  if (checkoutWindow) {
    checkoutWindow.document.title = 'Paiement Staydine';
    checkoutWindow.document.body.textContent = 'Ouverture de la page de paiement…';
  }
}

export function releaseCheckoutWindow() {
  checkoutWindow?.close();
  checkoutWindow = null;
}

/** Loads the checkout page in the reserved tab (or a new one). Returns false when blocked. */
export function openCheckout(url: string): boolean {
  const target = checkoutWindow && !checkoutWindow.closed ? checkoutWindow : window.open('', '_blank');
  checkoutWindow = null;
  if (!target) return false;
  target.opener = null; // the provider page must not control this tab
  target.location.href = url;
  return true;
}
