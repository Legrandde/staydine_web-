import { Field, Select } from '../../../components/ui';
import { describeCancellation, FREE_CANCELLATION_HOURS_CHOICES, LATE_FEE_CHOICES, type CancellationDraft } from '../../../lib/cancellation';
import { CANCELLATION_POLICY_LABELS } from '../../../shared/apiContract';

const hoursLabel = (h: number) => (h % 24 === 0 && h >= 48 ? `${h / 24} jours avant` : `${h} h avant`);
const feeLabel = (f: number) => (f >= 100 ? 'Rien n’est rendu' : f <= 0 ? 'Tout est rendu' : `${f} % retenus`);

/** Cancellation policy of an offer (room or table), for the pro forms. Applies to new bookings only. */
export function CancellationPolicyFields({ value, onChange }: { value: CancellationDraft; onChange: (next: CancellationDraft) => void }) {
  const flexible = value.policy === 'flexible';
  return (
    <>
      <Field label="Annulation">
        <Select value={value.policy} onChange={(e) => onChange({ ...value, policy: e.target.value === 'non_refundable' ? 'non_refundable' : 'flexible' })}>
          {(['flexible', 'non_refundable'] as const).map((p) => (
            <option key={p} value={p}>
              {CANCELLATION_POLICY_LABELS[p]}
            </option>
          ))}
        </Select>
      </Field>
      {flexible ? (
        <>
          <Field label="Gratuite jusqu’à">
            <Select value={value.hours} onChange={(e) => onChange({ ...value, hours: e.target.value })}>
              {(FREE_CANCELLATION_HOURS_CHOICES.includes(Number(value.hours)) ? FREE_CANCELLATION_HOURS_CHOICES : [Number(value.hours), ...FREE_CANCELLATION_HOURS_CHOICES]).map((h) => (
                <option key={h} value={String(h)}>
                  {hoursLabel(h)}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Annulation tardive">
            <Select value={value.fee} onChange={(e) => onChange({ ...value, fee: e.target.value })}>
              {(LATE_FEE_CHOICES.includes(Number(value.fee)) ? LATE_FEE_CHOICES : [Number(value.fee), ...LATE_FEE_CHOICES]).map((f) => (
                <option key={f} value={String(f)}>
                  {feeLabel(f)}
                </option>
              ))}
            </Select>
          </Field>
        </>
      ) : null}
      <p className="mb-3.5 text-xs text-ink-muted sm:col-span-full">
        {describeCancellation({ policy: value.policy, freeHours: Number(value.hours), lateFeePercent: Number(value.fee) })} Les réservations déjà faites gardent leurs conditions.
      </p>
    </>
  );
}
