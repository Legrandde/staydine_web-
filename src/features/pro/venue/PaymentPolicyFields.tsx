import { Field, Input, Select } from '../../../components/ui';
import { PAYMENT_POLICIES, PAYMENT_POLICY_LABEL, policyNeedsAmount, toPaymentPolicy } from '../../../lib/paymentPolicy';
import type { PaymentPolicy } from '../../../types';

/**
 * Payment rule of an offer, for the pro forms.
 * Rooms (`percent`): deposit of 10–90 % of the stay, only with "Acompte".
 * Tables (`perGuest`): guarantee in FCFA per guest (≥ 500), with every online policy.
 */
export function PaymentPolicyFields({
  kind,
  policy,
  amount,
  onPolicy,
  onAmount,
}: {
  kind: 'percent' | 'perGuest';
  policy: PaymentPolicy;
  amount: string;
  onPolicy: (policy: PaymentPolicy) => void;
  onAmount: (value: string) => void;
}) {
  const needsAmount = policyNeedsAmount(kind, policy);
  return (
    <>
      <Field label="Paiement ou garantie">
        <Select value={policy} onChange={(e) => onPolicy(toPaymentPolicy(e.target.value) ?? 'on_site')}>
          {PAYMENT_POLICIES.map((p) => (
            <option key={p} value={p}>
              {PAYMENT_POLICY_LABEL[p]}
            </option>
          ))}
        </Select>
      </Field>
      {needsAmount ? (
        kind === 'percent' ? (
          <Field label="Acompte (% du séjour, 10 à 90)">
            <Input type="number" min={10} max={90} step={5} value={amount} onChange={(e) => onAmount(e.target.value)} required />
          </Field>
        ) : (
          <Field label="Garantie par personne (FCFA, min. 500)">
            <Input type="number" min={500} step={500} value={amount} onChange={(e) => onAmount(e.target.value)} required />
          </Field>
        )
      ) : null}
    </>
  );
}
