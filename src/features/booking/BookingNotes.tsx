import { CalendarX2 } from 'lucide-react';
import { Field, Input } from '../../components/ui';
import { describeCancellation } from '../../lib/cancellation';
import type { OfferCancellationRule } from '../../types';

const TEXTAREA =
  'w-full rounded border border-line bg-surface px-[13px] py-2.5 text-sm text-ink outline-none focus:border-accent focus:ring-2 focus:ring-accent-soft';

const SPECIAL_REQUESTS_MAX = 500;

/**
 * Special requests sent to the venue with the booking (bed, allergy, late arrival…) and, for a
 * stay, the expected arrival time. Both stay editable afterwards from "Modifier la réservation".
 */
export function BookingNotesFields({
  requests,
  onRequestsChange,
  arrivalTime,
  onArrivalTimeChange,
}: {
  requests: string;
  onRequestsChange: (value: string) => void;
  /** Stays only: omit for a table. */
  arrivalTime?: string;
  onArrivalTimeChange?: (value: string) => void;
}) {
  return (
    <>
      {onArrivalTimeChange ? (
        <Field label="Heure d’arrivée prévue (facultatif)">
          <Input type="time" value={arrivalTime ?? ''} onChange={(e) => onArrivalTimeChange(e.target.value)} />
        </Field>
      ) : null}
      <Field label="Demandes spéciales (facultatif)">
        <textarea
          rows={2}
          maxLength={SPECIAL_REQUESTS_MAX}
          value={requests}
          onChange={(e) => onRequestsChange(e.target.value)}
          placeholder="Lit bébé, allergie, anniversaire… L’établissement fera son possible."
          className={TEXTAREA}
        />
      </Field>
    </>
  );
}

export function CancellationNotice({ rule }: { rule: OfferCancellationRule | undefined }) {
  return (
    <p className="mb-3.5 flex items-start gap-2 text-xs text-ink-secondary">
      <CalendarX2 size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
      <span>{describeCancellation(rule ?? {})}</span>
    </p>
  );
}
