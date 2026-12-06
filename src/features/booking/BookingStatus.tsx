import { Ban, Hourglass, Timer, XCircle } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { Alert, Badge } from '../../components/ui';
import { awaitsPayment, BOOKING_STATE, cancellationLabel, passValidity, type PassValidity } from '../../lib/paymentPolicy';
import { cx, formatFCFA } from '../../lib/utils';
import type { Reservation } from '../../types';

/* Booking state shown to the guest (list + QR pass): badge, payment countdown, amounts, notices. */

const LEGACY: Record<Reservation['status'], { label: string; tone: 'ok' | 'danger' | 'subtle' }> = {
  upcoming: { label: 'À venir', tone: 'ok' },
  completed: { label: 'Check-in validé', tone: 'subtle' },
  cancelled: { label: 'Annulée', tone: 'danger' },
};

/** Long reasons stay in the notice below; the badge keeps them when they fit. */
const BADGE_MAX = 48;

export function BookingStateBadge({ reservation }: { reservation: Reservation }) {
  const cancelled = cancellationLabel(reservation);
  if (cancelled) return <Badge tone="danger">{cancelled.length <= BADGE_MAX ? cancelled : 'Annulée'}</Badge>;
  const state = reservation.state ? BOOKING_STATE[reservation.state] : LEGACY[reservation.status];
  return <Badge tone={state.tone}>{state.label}</Badge>;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** Seconds left before `deadline`, refreshed every second (0 once passed). */
function useSecondsLeft(deadline: string | null | undefined): number | null {
  const target = deadline ? Date.parse(deadline) : NaN;
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (Number.isNaN(target)) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [target]);
  if (Number.isNaN(target)) return null;
  return Math.max(0, Math.floor((target - now) / 1000));
}

function CountdownAlert({ deadline, left }: { deadline: string | null | undefined; left: number | null }) {
  if (left === null) {
    return (
      <Alert tone="warning">
        <Timer size={15} className="shrink-0" /> Paiement en ligne attendu pour confirmer la réservation
      </Alert>
    );
  }
  if (left === 0) {
    return (
      <Alert tone="danger">
        <XCircle size={15} className="shrink-0" /> Délai de paiement dépassé : la réservation va être annulée
      </Alert>
    );
  }
  const at = new Date(deadline as string).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  return (
    <Alert tone="warning">
      <Timer size={15} className="shrink-0" />
      <span>
        Paiement avant {at} <span className="font-mono">({pad(Math.floor(left / 60))}:{pad(left % 60)})</span>
      </span>
    </Alert>
  );
}

/**
 * "Paiement avant HH:MM (mm:ss)" for a `payment_pending` booking, then `children` (the pay
 * actions) while the deadline is not passed. Other bookings just render `children`.
 */
export function PaymentDue({
  reservation,
  className,
  children,
}: {
  reservation: Reservation;
  className?: string;
  children: ReactNode;
}) {
  const pending = reservation.state === 'payment_pending';
  const left = useSecondsLeft(pending ? reservation.paymentDeadline : null);
  if (!pending) return <>{children}</>;
  return (
    <div className={cx('flex flex-col gap-2', className)}>
      <CountdownAlert deadline={reservation.paymentDeadline} left={left} />
      {left === 0 ? null : children}
    </div>
  );
}

const formatDay = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });
};

/** Waiting for the venue, or cancelled (with the server's reason when it sent one). */
export function BookingStateNotice({ reservation, className }: { reservation: Reservation; className?: string }) {
  if (reservation.state === 'availability_checked') {
    return (
      <Alert tone="warning" className={className}>
        <Hourglass size={15} className="shrink-0" /> En attente de confirmation de l’établissement. Vous serez prévenu dès sa
        réponse.
      </Alert>
    );
  }
  const cancelled = cancellationLabel(reservation);
  if (cancelled) {
    const day = reservation.statusChangedAt ? formatDay(reservation.statusChangedAt) : '';
    return (
      <Alert tone="danger" className={className}>
        <XCircle size={15} className="shrink-0" />
        <span>
          {cancelled}
          {day ? <span className="text-ink-secondary"> (le {day})</span> : null}
        </span>
      </Alert>
    );
  }
  return null;
}

const PASS_NOTICE: Record<Exclude<PassValidity, 'valid'>, { text: string; tone: 'warning' | 'danger' }> = {
  awaiting_payment: { text: 'Pass pas encore valable — paiement en attente', tone: 'warning' },
  awaiting_venue: { text: 'Pass pas encore valable — en attente de confirmation de l’établissement', tone: 'warning' },
  cancelled: { text: 'Pass annulé', tone: 'danger' },
};

/** Why the QR pass cannot be shown at the venue yet (nothing for a valid pass). */
export function PassValidityNotice({ reservation, className }: { reservation: Reservation; className?: string }) {
  const validity = passValidity(reservation);
  if (validity === 'valid') return null;
  const notice = PASS_NOTICE[validity];
  const Icon = validity === 'cancelled' ? Ban : Hourglass;
  return (
    <Alert tone={notice.tone} className={className}>
      <Icon size={15} className="shrink-0" /> {notice.text}
    </Alert>
  );
}

/** Paid online / due online / due on site, as computed by GuestHub. */
export function BookingAmountLines({ reservation, className }: { reservation: Reservation; className?: string }) {
  const a = reservation.amounts;
  if (!a) return null;
  const rows: [string, number][] = [];
  if (a.paidOnline) rows.push(['Payé en ligne', a.paidOnline]);
  const toPayOnline = (a.dueOnline ?? 0) - (a.paidOnline ?? 0);
  if (toPayOnline > 0 && awaitsPayment(reservation)) rows.push(['À payer en ligne', toPayOnline]);
  if (a.dueOnSite) rows.push(['À régler sur place', a.dueOnSite]);
  if (!rows.length) return null;
  return (
    <dl className={className ?? 'flex flex-col gap-1 text-xs text-ink-secondary'}>
      {rows.map(([label, value]) => (
        <div key={label} className="flex justify-between gap-3">
          <dt>{label}</dt>
          <dd className="font-semibold text-ink">{formatFCFA(value)}</dd>
        </div>
      ))}
    </dl>
  );
}
