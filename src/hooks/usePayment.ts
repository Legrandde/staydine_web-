import { useCallback, useEffect, useRef, useState } from 'react';
import {
  getPayment,
  isFinalPaymentStatus,
  isOnlineMethod,
  openCheckout,
  releaseCheckoutWindow,
  reserveCheckoutWindow,
  startPayment,
  type PaymentDTO,
} from '../api/payments';
import type { PaymentStatus, Reservation } from '../types';

const POLL_INTERVAL_MS = 3000;
const POLL_TIMEOUT_MS = 3 * 60 * 1000;

type Match = (r: Reservation) => boolean;
type PatchReservations = (match: Match, patch: (r: Reservation) => Reservation) => void;

export interface PaymentReturnNotice {
  tone: 'ok' | 'warning' | 'danger';
  message: string;
}

const byId = (id: string): Match => (r) => r.id === id;

const errorMessage = (err: unknown, fallback: string) => (err instanceof Error ? err.message : fallback);

function returnNoticeFor(status: PaymentStatus): PaymentReturnNotice {
  if (status === 'completed') return { tone: 'ok', message: 'Paiement confirmé : votre réservation est réglée.' };
  if (status === 'pending') {
    return { tone: 'warning', message: 'Paiement en cours de traitement. Le statut se mettra à jour sur votre Pass.' };
  }
  return { tone: 'danger', message: 'Paiement échoué ou annulé. Vous pouvez réessayer depuis votre Pass QR.' };
}

/**
 * Online payment lifecycle shared by the booking flow, the QR pass and "Mes réservations":
 * create the payment, open the provider checkout, poll GuestHub (source of truth) and
 * handle the `?payment=return&payment_id=…` redirect.
 */
export function usePayment(patchReservations: PatchReservations) {
  const polls = useRef(new Map<string, { token: object; timer: number }>());
  const [busyId, setBusyId] = useState<string | null>(null);
  const [returnNotice, setReturnNotice] = useState<PaymentReturnNotice | null>(null);

  const applyPayment = useCallback(
    (match: Match, dto: PaymentDTO) =>
      patchReservations(match, (r) => ({
        ...r,
        notice: undefined,
        // Paid → GuestHub confirms the booking (refreshed on the next sync).
        state: dto.status === 'completed' && r.state === 'payment_pending' ? 'confirmed' : r.state,
        payment: {
          id: dto.id,
          method: dto.payment_method,
          status: dto.status,
          checkoutUrl: isFinalPaymentStatus(dto.status)
            ? undefined
            : (dto.checkout_url ?? r.payment?.checkoutUrl),
        },
      })),
    [patchReservations]
  );

  const stopPolling = useCallback((resId: string) => {
    const current = polls.current.get(resId);
    if (current) window.clearTimeout(current.timer);
    polls.current.delete(resId);
  }, []);

  const poll = useCallback(
    (resId: string, paymentId: number) => {
      stopPolling(resId);
      const token = {};
      const deadline = Date.now() + POLL_TIMEOUT_MS;
      const isCurrent = () => polls.current.get(resId)?.token === token;
      const schedule = () => polls.current.set(resId, { token, timer: window.setTimeout(tick, POLL_INTERVAL_MS) });
      async function tick() {
        try {
          const dto = await getPayment(paymentId);
          if (!isCurrent()) return;
          applyPayment(byId(resId), dto);
          if (isFinalPaymentStatus(dto.status)) return stopPolling(resId);
        } catch {
          // Transient network/server error: keep trying until the deadline.
        }
        if (!isCurrent()) return;
        if (Date.now() >= deadline) return stopPolling(resId);
        schedule();
      }
      schedule();
    },
    [applyPayment, stopPolling]
  );

  /** Creates a payment and opens its checkout. Call from a click handler (popup blockers). */
  const start = useCallback(
    async (res: Reservation) => {
      const method = res.payment?.method ?? res.paymentMethod;
      if (!isOnlineMethod(method) || !res.serverId || !res.code) return;
      reserveCheckoutWindow();
      stopPolling(res.id);
      setBusyId(res.id);
      try {
        const dto = await startPayment(res.code, method);
        if (dto.checkout_url) openCheckout(dto.checkout_url);
        else releaseCheckoutWindow();
        applyPayment(byId(res.id), dto);
        if (!isFinalPaymentStatus(dto.status)) poll(res.id, dto.id);
      } catch (err) {
        releaseCheckoutWindow();
        const message = errorMessage(err, 'Impossible d’initier le paiement.');
        // The booking itself is real: keep it and surface the error on the pass.
        patchReservations(byId(res.id), (r) => ({
          ...r,
          notice: `Paiement non initié : ${message}. Réessayez ou réglez sur place.`,
          payment: {
            ...r.payment,
            method,
            status: r.payment?.id ? r.payment.status : 'failed',
            error: message,
          },
        }));
      } finally {
        setBusyId(null);
      }
    },
    [applyPayment, patchReservations, poll, stopPolling]
  );

  /** Re-fetches the payment status from GuestHub. */
  const refresh = useCallback(
    async (res: Reservation) => {
      const paymentId = res.payment?.id;
      if (!paymentId) return;
      setBusyId(res.id);
      try {
        const dto = await getPayment(paymentId);
        applyPayment(byId(res.id), dto);
        if (!isFinalPaymentStatus(dto.status) && !polls.current.has(res.id)) poll(res.id, dto.id);
      } catch (err) {
        const message = errorMessage(err, 'Statut du paiement indisponible.');
        patchReservations(byId(res.id), (r) => ({ ...r, notice: message }));
      } finally {
        setBusyId(null);
      }
    },
    [applyPayment, patchReservations, poll]
  );

  // Provider redirect: never trust the query string, re-fetch the payment from the server.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('payment') !== 'return') return;
    const paymentId = Number(params.get('payment_id'));
    ['payment', 'payment_id', 'status'].forEach((key) => params.delete(key));
    const query = params.toString();
    window.history.replaceState(
      window.history.state,
      '',
      `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`
    );
    if (!Number.isInteger(paymentId) || paymentId <= 0) return;
    getPayment(paymentId)
      .then((dto) => {
        applyPayment((r) => r.payment?.id === dto.id || r.code === dto.booking_code, dto);
        setReturnNotice(returnNoticeFor(dto.status));
      })
      .catch((err) =>
        setReturnNotice({ tone: 'danger', message: errorMessage(err, 'Statut du paiement indisponible.') })
      );
  }, [applyPayment]);

  useEffect(() => {
    const active = polls.current;
    return () => {
      active.forEach(({ timer }) => window.clearTimeout(timer));
      active.clear();
    };
  }, []);

  return { start, refresh, busyId, returnNotice, dismissReturnNotice: () => setReturnNotice(null) };
}
