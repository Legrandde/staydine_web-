import { CircleCheck, Clock, ExternalLink, RefreshCw, Store, Wallet, XCircle } from 'lucide-react';
import { canPayOnline, isOnlineMethod, paymentMethodOf } from '../api/payments';
import { cx } from '../lib/utils';
import type { PaymentMethod, Reservation } from '../types';
import { Badge, Button } from './ui';

const PAYMENT_METHOD_LABEL: Record<PaymentMethod, string> = {
  on_site: 'Sur place',
  wave: 'Wave',
  orange_money: 'Orange Money',
  card: 'Carte bancaire',
};

/** Payment badge: Payé, Paiement en attente, Paiement échoué, À régler sur place. */
export function PaymentBadge({ reservation }: { reservation: Reservation }) {
  const method = paymentMethodOf(reservation);
  if (!method) return null;
  if (!isOnlineMethod(method)) {
    return (
      <Badge tone="subtle">
        <Store size={13} /> À régler sur place
      </Badge>
    );
  }
  const status = reservation.payment?.status ?? 'pending';
  const label = PAYMENT_METHOD_LABEL[method];
  if (status === 'completed') {
    return (
      <Badge tone="ok">
        <CircleCheck size={13} /> Payé, {label}
      </Badge>
    );
  }
  if (status === 'pending') {
    return (
      <Badge tone="warning">
        <Clock size={13} /> Paiement en attente, {label}
      </Badge>
    );
  }
  if (status === 'refunded') {
    return (
      <Badge tone="subtle">
        <CircleCheck size={13} /> Remboursé, {label}
      </Badge>
    );
  }
  return (
    <Badge tone="danger">
      <XCircle size={13} /> Paiement {status === 'cancelled' ? 'annulé' : 'échoué'}
    </Badge>
  );
}

/**
 * "Payer maintenant" (the view's gold CTA) + "Actualiser le statut", plus a fallback link
 * to the checkout page when the browser blocked the popup or the tab was closed.
 */
export function PaymentActions({
  reservation,
  busy,
  onPay,
  onRefresh,
  className,
}: {
  reservation: Reservation;
  busy: boolean;
  onPay: (res: Reservation) => void;
  onRefresh: (res: Reservation) => void;
  className?: string;
}) {
  if (!canPayOnline(reservation)) return null;
  const { payment } = reservation;
  const checkoutUrl = payment?.status === 'pending' ? payment.checkoutUrl : undefined;

  return (
    <div className={cx('flex flex-col gap-2', className)}>
      <div className="flex flex-wrap gap-2">
        <Button className="flex-1" disabled={busy} onClick={() => onPay(reservation)}>
          <Wallet size={15} /> {busy ? 'Patientez...' : 'Payer maintenant'}
        </Button>
        {payment?.id ? (
          <Button variant="outline" className="flex-1" disabled={busy} onClick={() => onRefresh(reservation)}>
            <RefreshCw size={15} /> Actualiser le statut
          </Button>
        ) : null}
      </div>
      {checkoutUrl ? (
        <a
          href={checkoutUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-espresso underline underline-offset-2"
        >
          <ExternalLink size={13} /> Ouvrir la page de paiement
        </a>
      ) : null}
    </div>
  );
}
