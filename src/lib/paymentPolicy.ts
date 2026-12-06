import type { BookingAmounts, BookingState, OfferCancellationRule, OfferPaymentRule, PaymentMethod, PaymentPolicy, Reservation } from '../types';
import type { CancellationPolicy, StatusActor } from '../shared/apiContract';
import { formatFCFA } from './utils';

/* Payment / guarantee rules of offers and bookings (plain-French wording shared by guest and pro views). */

export const PAYMENT_METHOD_LABEL: Record<PaymentMethod, string> = {
  on_site: 'Sur place',
  wave: 'Wave',
  orange_money: 'Orange Money',
  card: 'Carte bancaire',
};

const ONLINE_METHODS: PaymentMethod[] = ['wave', 'orange_money', 'card'];
const ALL_METHODS: PaymentMethod[] = ['on_site', ...ONLINE_METHODS];

export const PAYMENT_POLICIES: PaymentPolicy[] = ['on_site', 'prepay', 'deposit', 'choice'];

/** Short names for the pro forms. */
export const PAYMENT_POLICY_LABEL: Record<PaymentPolicy, string> = {
  on_site: 'Paiement sur place',
  prepay: 'Paiement en ligne requis',
  deposit: 'Acompte / garantie en ligne',
  choice: 'Au choix du client',
};

export function toPaymentPolicy(value: unknown): PaymentPolicy | undefined {
  return PAYMENT_POLICIES.includes(value as PaymentPolicy) ? (value as PaymentPolicy) : undefined;
}

const BOOKING_STATES: BookingState[] = [
  'pending',
  'availability_checked',
  'payment_pending',
  'confirmed',
  'cancelled',
  'completed',
  'no_show',
];

export function toBookingState(value: unknown): BookingState | undefined {
  return BOOKING_STATES.includes(value as BookingState) ? (value as BookingState) : undefined;
}

type Tone = 'ok' | 'warning' | 'danger' | 'subtle';

/** Guest-facing wording of each status. */
export const BOOKING_STATE: Record<BookingState, { label: string; tone: Tone }> = {
  pending: { label: 'En attente', tone: 'warning' },
  availability_checked: { label: 'En attente de confirmation de l’établissement', tone: 'warning' },
  payment_pending: { label: 'Paiement en attente', tone: 'warning' },
  confirmed: { label: 'Confirmée', tone: 'ok' },
  cancelled: { label: 'Annulée', tone: 'danger' },
  completed: { label: 'Check-in validé', tone: 'subtle' },
  no_show: { label: 'Non présenté', tone: 'danger' },
};

/** Methods the guest may pick under a policy. */
export function methodsFor(policy: PaymentPolicy): PaymentMethod[] {
  if (policy === 'on_site') return ['on_site'];
  if (policy === 'choice') return ALL_METHODS;
  return ONLINE_METHODS;
}

/** The chosen method when the policy allows it, otherwise the policy's first method. */
export function allowedMethod(policy: PaymentPolicy, method: PaymentMethod): PaymentMethod {
  const methods = methodsFor(policy);
  return methods.includes(method) ? method : methods[0];
}

/** Online part of a booking (estimate: GuestHub computes the real amounts). */
function onlineShare(rule: OfferPaymentRule, total: number, guests: number): number {
  // Tables and dining areas: a guarantee per guest.
  if (rule.depositPerGuest) return rule.depositPerGuest * guests;
  if (rule.policy === 'deposit') return Math.round((total * (rule.depositPercent ?? 30)) / 100);
  return total;
}

/** Estimated amount paid now (online) and left to pay on site. */
export function splitEstimate(
  rule: OfferPaymentRule,
  method: PaymentMethod,
  total: number,
  guests: number
): { now: number; onSite: number } {
  if (rule.policy === 'on_site' || method === 'on_site') return { now: 0, onSite: total };
  const now = onlineShare(rule, total, guests);
  // A per-guest guarantee is deducted from the bill on site.
  return { now, onSite: Math.max(0, total - now) };
}

/** The condition in plain French, e.g. "Acompte de garantie de 30 % (12 000 FCFA) en ligne, le reste sur place". */
export function describeRule(rule: OfferPaymentRule, total: number, guests: number): string {
  switch (rule.policy) {
    case 'on_site':
      return 'Paiement sur place';
    case 'prepay':
      return rule.depositPerGuest
        ? `Paiement en ligne requis : ${formatFCFA(rule.depositPerGuest)} par personne`
        : 'Paiement en ligne requis';
    case 'deposit':
      if (rule.depositPerGuest) return `Garantie de ${formatFCFA(rule.depositPerGuest)} par personne`;
      return `Acompte de garantie de ${rule.depositPercent ?? 30} %${
        total > 0 ? ` (${formatFCFA(onlineShare(rule, total, guests))})` : ''
      } en ligne, le reste sur place`;
    default:
      return 'Au choix : sur place ou en ligne';
  }
}

/* ------------------------------------------------------------------ Bookings */

/** True while the guest still has to pay online (status + deadline not passed). */
export function awaitsPayment(res: Reservation, now = Date.now()): boolean {
  if (res.state !== 'payment_pending') return false;
  return !res.paymentDeadline || Date.parse(res.paymentDeadline) > now;
}

/** Booking auto-cancelled because the online payment never arrived (inferred when no reason is sent). */
export function cancelledUnpaid(res: Reservation): boolean {
  if (res.state !== 'cancelled' || !res.paymentDeadline) return false;
  if (res.statusReason) return /paiement/i.test(res.statusReason);
  const { dueOnline = 0, paidOnline = 0 } = res.amounts ?? {};
  return dueOnline > 0 && paidOnline === 0 && Date.parse(res.paymentDeadline) <= Date.now();
}

const isCancelled = (res: Reservation) => res.state === 'cancelled' || (!res.state && res.status === 'cancelled');

/** "Annulée : <raison>": the server's reason first, the unpaid inference only as a fallback. */
export function cancellationLabel(res: Reservation): string | null {
  if (!isCancelled(res)) return null;
  if (res.statusReason) return `Annulée : ${res.statusReason}`;
  if (cancelledUnpaid(res)) return 'Annulée : paiement non reçu';
  return null;
}

/**
 * Whether the QR pass can be honoured at the venue: only a confirmed booking (or an already
 * checked-in one) is valid; pending ones are not yet, cancelled / no-show ones never.
 */
export type PassValidity = 'valid' | 'awaiting_payment' | 'awaiting_venue' | 'cancelled';

export function passValidity(res: Reservation): PassValidity {
  switch (res.state) {
    case 'payment_pending':
      return 'awaiting_payment';
    case 'pending':
    case 'availability_checked':
      return 'awaiting_venue';
    case 'cancelled':
    case 'no_show':
      return 'cancelled';
    case undefined:
      return res.status === 'cancelled' ? 'cancelled' : 'valid';
    default:
      return 'valid';
  }
}

type Num = number | string | null | undefined;
const num = (v: Num) => (v == null || v === '' || !Number.isFinite(Number(v)) ? undefined : Number(v));

/** Payment fields of a reservation row (create response or list). */
export interface ApiPaymentFields {
  status?: string | null;
  payment_policy?: string | null;
  amount_total?: Num;
  amount_due_online?: Num;
  amount_due_on_site?: Num;
  amount_paid_online?: Num;
  payment_deadline?: string | null;
  status_reason?: string | null;
  status_changed_by?: StatusActor | null;
  status_changed_at?: string | null;
  cancellation_policy?: string | null;
  free_cancellation_until?: string | null;
  special_requests?: string | null;
  arrival_time?: string | null;
}

export function paymentFieldsOf(row: ApiPaymentFields): Pick<
  Reservation,
  | 'state'
  | 'paymentPolicy'
  | 'amounts'
  | 'paymentDeadline'
  | 'statusReason'
  | 'statusChangedAt'
  | 'statusChangedBy'
  | 'cancellationPolicy'
  | 'freeCancellationUntil'
  | 'specialRequests'
  | 'arrivalTime'
> {
  const amounts: BookingAmounts = {
    total: num(row.amount_total),
    dueOnline: num(row.amount_due_online),
    dueOnSite: num(row.amount_due_on_site),
    paidOnline: num(row.amount_paid_online),
  };
  const hasAmounts = Object.values(amounts).some((v) => v !== undefined);
  return {
    state: toBookingState(row.status),
    paymentPolicy: toPaymentPolicy(row.payment_policy),
    amounts: hasAmounts ? amounts : undefined,
    paymentDeadline: row.payment_deadline ?? null,
    statusReason: row.status_reason?.trim() || undefined,
    statusChangedAt: row.status_changed_at || undefined,
    statusChangedBy: row.status_changed_by || undefined,
    cancellationPolicy: toCancellationPolicy(row.cancellation_policy),
    freeCancellationUntil: row.free_cancellation_until ?? null,
    specialRequests: row.special_requests?.trim() || undefined,
    arrivalTime: row.arrival_time?.slice(0, 5) || undefined,
  };
}

export function toCancellationPolicy(value: unknown): CancellationPolicy | undefined {
  return value === 'flexible' || value === 'non_refundable' ? value : undefined;
}

/** Cancellation rule of an offer row (room, table, area) as sent by GuestHub. */
export function cancellationRuleOf(raw: Record<string, unknown>): OfferCancellationRule | undefined {
  const policy = toCancellationPolicy(raw.cancellation_policy);
  if (!policy) return undefined;
  return {
    policy,
    freeHours: raw.free_cancellation_hours != null ? Number(raw.free_cancellation_hours) : null,
    lateFeePercent: raw.late_cancellation_fee_percent != null ? Number(raw.late_cancellation_fee_percent) : undefined,
  };
}

/* ------------------------------------------------------------------ Pro forms */

/** Rooms: amount (%) only with a deposit. Tables: guarantee per guest with every online policy. */
export function policyNeedsAmount(kind: 'percent' | 'perGuest', policy: PaymentPolicy): boolean {
  return kind === 'percent' ? policy === 'deposit' : policy !== 'on_site';
}

/** API fields of a rule: the amount only when the policy uses it, null otherwise. */
export function policyPayload(kind: 'percent' | 'perGuest', policy: PaymentPolicy, amount: string) {
  const value = policyNeedsAmount(kind, policy) && amount.trim() !== '' ? Number(amount) : null;
  return kind === 'percent'
    ? { payment_policy: policy, deposit_percent: value }
    : { payment_policy: policy, deposit_per_guest: value };
}
