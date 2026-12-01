import { AlertTriangle, CheckCircle2, Download } from 'lucide-react';
import QRCode from 'qrcode';
import { useEffect, useState } from 'react';
import { formatFCFA, themeColor } from '../lib/utils';
import type { Reservation } from '../types';
import { PaymentActions, PaymentBadge } from './PaymentStatus';
import { Alert, Badge, Button, Modal } from './ui';

function InfoTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-linen p-3">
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

  const payload = [
    'STAYDINE',
    reservation.code,
    reservation.kind.toUpperCase(),
    reservation.venueName,
    reservation.dateLabel,
    reservation.timeOrNights,
    `${reservation.guests}P`,
  ].join('|');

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

  return (
    <Modal
      title="Pass de réservation"
      subtitle={`${reservation.venueName} · ${reservation.venueCity}`}
      onClose={onClose}
      className="max-w-[460px]"
    >
      <div className="flex flex-col items-center gap-3.5 pt-3 pb-5 text-center">
        <div className="flex flex-wrap justify-center gap-2">
          <Badge>
            <CheckCircle2 size={14} /> Confirmée
          </Badge>
          <PaymentBadge reservation={reservation} />
        </div>
        <div className="inline-block rounded-xl border border-line bg-surface p-3.5">
          {qrUrl ? <img src={qrUrl} alt={reservation.code} width={210} height={210} /> : null}
        </div>
        <div>
          <div className="text-lg font-extrabold tracking-[0.12em]">{reservation.code}</div>
          <p className="mt-1 text-xs text-ink-secondary">
            {isHotel
              ? 'Présentez ce QR code à la réception de l’hôtel.'
              : 'Présentez ce QR code à l’accueil du restaurant.'}
          </p>
        </div>
      </div>

      {reservation.notice ? (
        <Alert tone="danger" className="mb-[18px]">
          <AlertTriangle size={15} className="shrink-0" /> {reservation.notice}
        </Alert>
      ) : null}

      <div className="mb-[18px] grid grid-cols-1 gap-3 sm:grid-cols-2">
        <InfoTile label="Date" value={reservation.dateLabel} />
        <InfoTile label={isHotel ? 'Durée' : 'Horaire'} value={reservation.timeOrNights} />
        <InfoTile label="Convives" value={`${reservation.guests} pers.`} />
        <InfoTile
          label="Montant"
          value={reservation.totalPrice ? formatFCFA(reservation.totalPrice) : 'Sur place'}
        />
      </div>

      <PaymentActions
        reservation={reservation}
        busy={paymentBusy}
        onPay={onPay}
        onRefresh={onRefreshPayment}
        className="mb-3"
      />

      <div className="flex gap-2.5">
        <Button variant="linen" className="flex-1" onClick={handleDownload}>
          <Download size={16} /> Télécharger QR (PNG)
        </Button>
        <Button variant="secondary" className="flex-1" onClick={onClose}>
          Fermer
        </Button>
      </div>
    </Modal>
  );
}
