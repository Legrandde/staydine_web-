import { CreditCard, ShieldCheck, Store } from 'lucide-react';
import { Chip, Field } from '../../components/ui';
import { formatFCFA } from '../../lib/utils';
import { describeRule, methodsFor, PAYMENT_METHOD_LABEL, splitEstimate } from '../../lib/paymentPolicy';
import type { OfferPaymentRule, PaymentMethod } from '../../types';

/**
 * Booking step "Paiement ou garantie": the offer's condition in plain French, what is paid now
 * (online) versus on site (estimate, GuestHub computes the real amounts), and the payment
 * methods the policy allows. `method` must already be allowed (see `allowedMethod`).
 */
export function PaymentGuaranteeStep({
  rule,
  method,
  onChange,
  total,
  guests,
}: {
  rule: OfferPaymentRule;
  method: PaymentMethod;
  onChange: (method: PaymentMethod) => void;
  /** Estimated amount of the booking (FCFA), 0 when unknown (table without pre-order). */
  total: number;
  guests: number;
}) {
  const methods = methodsFor(rule.policy);
  const { now, onSite } = splitEstimate(rule, method, total, guests);
  const Icon = rule.policy === 'on_site' ? Store : rule.policy === 'choice' ? CreditCard : ShieldCheck;

  return (
    <Field label="Paiement ou garantie" group>
      <div className="flex items-start gap-2 rounded bg-linen px-3 py-2.5 text-sm font-semibold text-ink">
        <Icon size={16} className="mt-0.5 shrink-0 text-espresso" aria-hidden="true" />
        <span>{describeRule(rule, total, guests)}</span>
      </div>

      {methods.length > 1 ? (
        <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Moyen de paiement">
          {methods.map((m) => (
            <Chip key={m} role="radio" aria-checked={method === m} active={method === m} onClick={() => onChange(m)}>
              {PAYMENT_METHOD_LABEL[m]}
            </Chip>
          ))}
        </div>
      ) : null}

      {now > 0 || onSite > 0 ? (
        <dl className="flex flex-col gap-1 text-xs text-ink-secondary">
          {now > 0 ? (
            <div className="flex justify-between gap-2">
              <dt>À payer maintenant (en ligne)</dt>
              <dd className="font-bold text-ink">{formatFCFA(now)}</dd>
            </div>
          ) : null}
          {onSite > 0 ? (
            <div className="flex justify-between gap-2">
              <dt>Sur place (estimation)</dt>
              <dd className="font-semibold text-ink">{formatFCFA(onSite)}</dd>
            </div>
          ) : null}
        </dl>
      ) : null}
      {now > 0 ? (
        <p className="text-[11px] text-ink-muted">
          Le paiement s’ouvre après la réservation (une fois acceptée par l’établissement). Sans paiement sous 30 minutes, elle est annulée.
        </p>
      ) : null}
    </Field>
  );
}
