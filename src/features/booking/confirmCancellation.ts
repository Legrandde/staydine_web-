import { fetchRefundQuote } from '../../api/spaces';
import { formatFCFA } from '../../lib/utils';
import type { Reservation } from '../../types';

/**
 * Builds the cancellation confirmation message, showing first what the cancellation policy refunds
 * when the booking was paid online (GET me/refund-quote/{code}).
 */
export async function buildCancellationMessage(reservation: Reservation): Promise<string> {
  let refundLine = '';
  if (reservation.serverId && reservation.payment?.status === 'completed') {
    try {
      const quote = await fetchRefundQuote(reservation.code);
      refundLine =
        quote.refundable > 0
          ? `\n\nRemboursement : ${formatFCFA(quote.refundable)} sur ${formatFCFA(quote.paid)}. ${quote.policy}`
          : `\n\nAucun remboursement. ${quote.policy}`;
    } catch {
      refundLine = '';
    }
  }
  return `Annuler votre réservation chez ${reservation.venueName} (${reservation.code}) ?${refundLine}`;
}
