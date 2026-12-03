import { fetchRefundQuote } from '../../api/spaces';
import { formatFCFA } from '../../lib/utils';
import type { Reservation } from '../../types';

/**
 * Asks the guest to confirm a cancellation, showing first what the cancellation policy refunds
 * when the booking was paid online (GET me/refund-quote/{code}). Resolves to true to proceed.
 */
export async function confirmCancellation(reservation: Reservation | undefined): Promise<boolean> {
  if (!reservation) return false;
  let refundLine = '';
  if (reservation.serverId && reservation.payment?.status === 'completed') {
    try {
      const quote = await fetchRefundQuote(reservation.code);
      refundLine = quote.refundable > 0 ? `\n\nRemboursement : ${formatFCFA(quote.refundable)}.` : `\n\nAucun remboursement : ${quote.policy}`;
    } catch {
      refundLine = '';
    }
  }
  return window.confirm(`Annuler votre réservation chez ${reservation.venueName} (${reservation.code}) ?${refundLine}`);
}
