import type { CancellationPolicy } from '../shared/apiContract';
import type { OfferCancellationRule } from '../types';

/* Cancellation policy wording (offer cards, booking forms, change dialog). */

export const DEFAULT_FREE_CANCELLATION_HOURS = 48;

/** "Annulation gratuite jusqu’à 48 h avant l’arrivée, puis …" — before booking (no date yet). */
export function describeCancellation(rule: OfferCancellationRule): string {
  if (rule.policy === 'non_refundable') {
    return 'Non remboursable : le montant payé en ligne n’est pas rendu, et les dates ne peuvent pas être modifiées.';
  }
  const hours = rule.freeHours ?? DEFAULT_FREE_CANCELLATION_HOURS;
  const fee = rule.lateFeePercent ?? 100;
  const delay = hours >= 48 && hours % 24 === 0 ? `${hours / 24} jours` : `${hours} h`;
  const after = fee >= 100 ? 'aucun remboursement ensuite' : fee <= 0 ? 'remboursement intégral ensuite aussi' : `puis ${fee} % du montant payé retenus`;
  return `Annulation et modification gratuites jusqu’à ${delay} avant l’arrivée, ${after}.`;
}

/* ------------------------------------------------------------------ Pro forms */

export const FREE_CANCELLATION_HOURS_CHOICES = [24, 48, 72, 168];
export const LATE_FEE_CHOICES = [100, 50, 30, 0];

/** Form state of an offer's cancellation policy (strings, like the other pro fields). */
export interface CancellationDraft {
  policy: CancellationPolicy;
  hours: string;
  fee: string;
}

export interface CancellationFields {
  cancellation_policy?: CancellationPolicy | null;
  free_cancellation_hours?: number | null;
  late_cancellation_fee_percent?: number | null;
}

export function cancellationDraftOf(row: CancellationFields | null | undefined): CancellationDraft {
  return {
    policy: row?.cancellation_policy === 'non_refundable' ? 'non_refundable' : 'flexible',
    hours: String(row?.free_cancellation_hours ?? DEFAULT_FREE_CANCELLATION_HOURS),
    fee: String(row?.late_cancellation_fee_percent ?? 100),
  };
}

/** API fields of the draft (a non-refundable offer keeps the defaults for the other two). */
export function cancellationPayload(draft: CancellationDraft) {
  return {
    cancellation_policy: draft.policy,
    free_cancellation_hours: Number(draft.hours),
    late_cancellation_fee_percent: Number(draft.fee),
  };
}

export function sameCancellation(a: CancellationDraft, b: CancellationDraft): boolean {
  return a.policy === b.policy && (a.policy === 'non_refundable' || (a.hours === b.hours && a.fee === b.fee));
}
