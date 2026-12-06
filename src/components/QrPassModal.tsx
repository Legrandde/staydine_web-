import { AlertTriangle, Download } from 'lucide-react';
import QRCode from 'qrcode';
import { useEffect, useState } from 'react';
import { passValidity } from '../lib/paymentPolicy';
import { cx, formatFCFA, themeColor } from '../lib/utils';
import type { Reservation } from '../types';
import { PaymentActions, PaymentBadge } from './PaymentStatus';
import { Alert, Button, Modal } from './ui';
import {
  BookingAmountLines,
  BookingStateBadge,
  BookingStateNotice,
  PassValidityNotice,
  PaymentDue,
} from '../features/booking/BookingStatus';

function InfoTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded bg-linen p-3">
      <div className="text-[11px] text-ink-muted">{label}</div>
      <div className="text-sm font-semibold">{value}</div>
    </div>
  );
}

export function QrPassModal({
  reservation,
  paymentBusy,
  onPay,
  onRefreshPayment,
  onClose,
}: {
  reservation: Reservation;
  paymentBusy: boolean;
  onPay: (res: Reservation) => void;
  onRefreshPayment: (res: Reservation) => void;
  onClose: () => void;
}) {
  const [qrUrl, setQrUrl] = useState('');

  const orderSummary = reservation.preOrderItems?.length
    ? reservation.preOrderItems.map((i) => `${i.quantity}x ${i.name}`).join('; ')
    : '';

  const payload = [
    'STAYDINE',
    reservation.code,
    reservation.kind.toUpperCase(),
    reservation.venueName,
    reservation.dateLabel,
    reservation.timeOrNights,
    `${reservation.guests}P`,
    [reservation.areaLabel, reservation.tableName || reservation.roomName].filter(Boolean).join(' '),
    orderSummary,
  ]
    .filter(Boolean)
    .join('|');

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(payload, { width: 240, margin: 2, color: { dark: themeColor('ink'), light: themeColor('surface') } }).then(
      (url) => active && setQrUrl(url)
    );
    return () => {
      active = false;
    };
  }, [payload]);

  const handleDownload = () => {
    if (!qrUrl) return;
    const link = document.createElement('a');
    link.href = qrUrl;
    link.download = `staydine-${reservation.code}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const isHotel = reservation.kind === 'hotel';
  const validity = passValidity(reservation);
  const valid = validity === 'valid';

  return (
    <Modal
      title="Pass de réservation"
      subtitle={`${reservation.venueName}, ${reservation.venueCity}`}
      onClose={onClose}
      className="max-w-[460px]"
    >
      <div className="flex flex-col items-center gap-3.5 pt-3 pb-5 text-center">
        <div className="flex flex-wrap justify-center gap-2">
          <BookingStateBadge reservation={reservation} />
          <PaymentBadge reservation={reservation} />
        </div>
        <div className="relative inline-block rounded border border-line bg-surface p-3.5">
          {qrUrl ? (
            <img
              src={qrUrl}
              alt={valid ? reservation.code : `${reservation.code} (pass non valable)`}
              width={210}
              height={210}
              className={cx(!valid && 'opacity-25 blur-[3px] select-none')}
            />
          ) : null}
          {!valid ? (
            <span className="absolute inset-0 grid place-items-center">
              <span
                className={cx(
                  'rounded border bg-surface px-3 py-1.5 text-xs font-bold',
                  validity === 'cancelled' ? 'border-danger text-danger' : 'border-line-strong text-ink'
                )}
              >
                {validity === 'cancelled' ? 'Pass annulé' : 'Pas encore valable'}
              </span>
            </span>
          ) : null}
        </div>
        <PassValidityNotice reservation={reservation} className="justify-center" />
        <div>
          <div className="text-lg font-extrabold tracking-[0.12em]">{reservation.code}</div>
          <p className="mt-1 text-xs text-ink-secondary">
            {isHotel
              ? 'Présentez ce QR code à la réception de l’hôtel.'
              : 'Le serveur scanne ce QR code sur votre téléphone pour retrouver instantanément votre table et votre commande.'}
          </p>
        </div>
      </div>

      {validity !== 'awaiting_venue' ? <BookingStateNotice reservation={reservation} className="mb-[18px]" /> : null}

      {reservation.notice ? (
        <Alert tone="danger" className="mb-[18px]">
          <AlertTriangle size={15} className="shrink-0" /> {reservation.notice}
        </Alert>
      ) : null}

      <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <InfoTile label="Date" value={reservation.dateLabel} />
        <InfoTile label={isHotel ? 'Durée' : 'Horaire'} value={reservation.timeOrNights} />
        <InfoTile label="Convives" value={`${reservation.guests} pers.`} />
        <InfoTile
          label="Montant"
          value={
            reservation.amounts?.total || reservation.totalPrice
              ? formatFCFA(reservation.amounts?.total || reservation.totalPrice || 0)
              : 'Sur place'
          }
        />
      </div>

      <BookingAmountLines
        reservation={reservation}
        className="mb-4 flex flex-col gap-1 rounded border border-line bg-canvas p-3.5 text-xs text-ink-secondary"
      />

      {!isHotel && (reservation.tableName || reservation.areaLabel || reservation.supplement || reservation.preOrderItems?.length) ? (
        <div className="mb-4 rounded border border-line bg-canvas p-3.5 text-sm">
          {reservation.areaLabel ? (
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-ink-muted">Espace</span>
              <span className="text-xs font-bold text-ink">{reservation.areaLabel}</span>
            </div>
          ) : null}
          {reservation.supplement ? (
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-ink-muted">Supplément, réglé sur place</span>
              <span className="text-xs font-bold text-ink">{formatFCFA(reservation.supplement)}</span>
            </div>
          ) : null}
          {reservation.tableName ? (
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-ink-muted">Table réservée</span>
              <span className="text-xs font-bold text-ink">{reservation.tableName}</span>
            </div>
          ) : null}
          {reservation.preOrderItems?.length ? (
            <div className="border-t border-line pt-2">
              <div className="mb-1.5 text-xs font-bold text-ink">Commande liée au QR code</div>
              <ul className="flex flex-col gap-1 text-xs text-ink-secondary">
                {reservation.preOrderItems.map((item) => (
                  <li key={item.id} className="flex justify-between gap-2">
                    <span>
                      <strong>{item.quantity} ×</strong> {item.name}
                    </span>
                    <span className="font-semibold text-ink">
                      {formatFCFA(item.price * item.quantity)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      ) : null}

      <PaymentDue reservation={reservation} className="mb-3">
        <PaymentActions
          reservation={reservation}
          busy={paymentBusy}
          onPay={onPay}
          onRefresh={onRefreshPayment}
          className="mb-3"
        />
      </PaymentDue>

      <div className="flex gap-2.5">
        <Button
          variant="linen"
          className="flex-1"
          onClick={handleDownload}
          disabled={!valid}
          title={valid ? undefined : 'Disponible une fois la réservation confirmée'}
        >
          <Download size={16} /> Télécharger QR (PNG)
        </Button>
        <Button variant="secondary" className="flex-1" onClick={onClose}>
          Fermer
        </Button>
      </div>
    </Modal>
  );
}
