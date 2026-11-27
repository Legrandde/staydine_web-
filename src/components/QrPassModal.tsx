import { CheckCircle2, Download, X } from 'lucide-react';
import QRCode from 'qrcode';
import { useEffect, useState } from 'react';
import { formatFCFA } from '../data/catalog';
import type { Reservation } from '../types';

interface Props {
  reservation: Reservation;
  onClose: () => void;
}

export function QrPassModal({ reservation, onClose }: Props) {
  const [qrUrl, setQrUrl] = useState<string>('');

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
    QRCode.toDataURL(payload, {
      width: 240,
      margin: 2,
      color: { dark: '#2E2522', light: '#FFFFFF' },
    }).then((url) => {
      if (active) setQrUrl(url);
    });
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

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" style={{ maxWidth: 460 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2 style={{ fontSize: 19, fontWeight: 700 }}>Pass de réservation</h2>
            <p style={{ fontSize: 13, color: 'var(--ink-secondary)' }}>
              {reservation.venueName} · {reservation.venueCity}
            </p>
          </div>
          <button className="icon-circle" onClick={onClose} aria-label="Fermer">
            <X size={18} />
          </button>
        </div>

        <div style={{ textAlign: 'center', padding: '12px 0 20px' }}>
          <span className="badge-ok" style={{ marginBottom: 14 }}>
            <CheckCircle2 size={14} /> Confirmée
          </span>
          <div
            style={{
              display: 'inline-block',
              padding: 14,
              borderRadius: 'var(--radius-lg)',
              border: '1px solid var(--border)',
              background: '#fff',
            }}
          >
            {qrUrl ? <img src={qrUrl} alt={reservation.code} width={210} height={210} /> : null}
          </div>
          <div style={{ marginTop: 12, fontSize: 18, fontWeight: 800, letterSpacing: '0.12em' }}>
            {reservation.code}
          </div>
          <p style={{ fontSize: 12, color: 'var(--ink-secondary)', marginTop: 4 }}>
            {reservation.kind === 'hotel'
              ? 'Présentez ce QR code à la réception de l’hôtel.'
              : 'Présentez ce QR code à l’accueil du restaurant.'}
          </p>
        </div>

        <div className="two-col" style={{ marginBottom: 18 }}>
          <div style={{ background: 'var(--linen)', padding: 12, borderRadius: 'var(--radius-md)' }}>
            <div className="price-label">Date</div>
            <div style={{ fontWeight: 600, fontSize: 14 }}>{reservation.dateLabel}</div>
          </div>
          <div style={{ background: 'var(--linen)', padding: 12, borderRadius: 'var(--radius-md)' }}>
            <div className="price-label">{reservation.kind === 'hotel' ? 'Durée' : 'Horaire'}</div>
            <div style={{ fontWeight: 600, fontSize: 14 }}>{reservation.timeOrNights}</div>
          </div>
          <div style={{ background: 'var(--linen)', padding: 12, borderRadius: 'var(--radius-md)' }}>
            <div className="price-label">Convives</div>
            <div style={{ fontWeight: 600, fontSize: 14 }}>{reservation.guests} pers.</div>
          </div>
          <div style={{ background: 'var(--linen)', padding: 12, borderRadius: 'var(--radius-md)' }}>
            <div className="price-label">Montant</div>
            <div style={{ fontWeight: 600, fontSize: 14 }}>
              {reservation.totalPrice ? formatFCFA(reservation.totalPrice) : 'Sur place'}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn-linen" style={{ flex: 1 }} onClick={handleDownload}>
            <Download size={16} /> Télécharger QR (PNG)
          </button>
          <button className="btn-primary" style={{ flex: 1 }} onClick={onClose}>
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
}
