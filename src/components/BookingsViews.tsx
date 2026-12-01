import { Calendar, CheckCircle2, QrCode, XCircle } from 'lucide-react';
import { useState } from 'react';
import { extractError, verifyQrApi } from '../api/client';
import { formatFCFA } from '../lib/utils';
import type { Reservation } from '../types';
import { PaymentActions, PaymentBadge } from './PaymentStatus';
import { Alert, Badge, Button, CardGrid, Input, SectionHeader } from './ui';
import { CardBody, CardFooter, CardMeta, CardShell, CardTitle, PriceValue } from './VenueCards';

const STATUS_LABEL: Record<Reservation['status'], string> = {
  upcoming: 'À venir',
  completed: 'Check-in validé',
  cancelled: 'Annulée',
};

export function BookingsView({
  reservations,
  onCancel,
  onShowPass,
  paymentBusyId,
  onPay,
  onRefreshPayment,
}: {
  reservations: Reservation[];
  onCancel: (id: string) => void;
  onShowPass: (res: Reservation) => void;
  paymentBusyId: string | null;
  onPay: (res: Reservation) => void;
  onRefreshPayment: (res: Reservation) => void;
}) {
  return (
    <section className="mt-10">
      <SectionHeader level={1} title="Mes réservations" sub="Vos séjours, tables et Pass QR" />
      <CardGrid>
        {reservations.map((item) => (
          <CardShell key={item.id}>
            <CardBody>
              <div className="flex items-center justify-between">
                <Badge tone="subtle">{item.kind === 'hotel' ? 'Hôtel' : 'Restaurant'}</Badge>
                <span className="text-xs font-bold text-ink-muted">{item.code}</span>
              </div>
              <CardTitle className="mt-1.5">{item.venueName}</CardTitle>
              <CardMeta>
                <Calendar size={13} /> {item.dateLabel} · {item.timeOrNights} · {item.guests} pers.
              </CardMeta>
              {item.totalPrice ? <PriceValue className="mt-1">{formatFCFA(item.totalPrice)}</PriceValue> : null}
              <div className="mt-2 flex flex-wrap gap-1.5">
                <Badge tone={item.status === 'cancelled' ? 'danger' : 'ok'}>{STATUS_LABEL[item.status]}</Badge>
                <PaymentBadge reservation={item} />
              </div>
              <PaymentActions
                reservation={item}
                busy={paymentBusyId === item.id}
                onPay={onPay}
                onRefresh={onRefreshPayment}
                className="mt-3"
              />
              {item.status === 'upcoming' ? (
                <CardFooter>
                  <Button variant="danger" onClick={() => onCancel(item.id)}>
                    Annuler
                  </Button>
                  <Button variant="secondary" onClick={() => onShowPass(item)}>
                    <QrCode size={15} /> Pass QR
                  </Button>
                </CardFooter>
              ) : null}
            </CardBody>
          </CardShell>
        ))}
      </CardGrid>
    </section>
  );
}

interface CheckResult {
  valid: boolean;
  code: string;
  venue: string;
  message: string;
}

/** Host/admin QR control: server-side verification only (403 for client accounts). */
export function ProScannerView({ onCheckedIn }: { onCheckedIn: (code: string) => void }) {
  const [input, setInput] = useState('');
  const [result, setResult] = useState<CheckResult | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    const raw = input.trim().toUpperCase();
    if (!raw) return;
    const code = raw.startsWith('STAYDINE|') ? raw.split('|')[1] || raw : raw;
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const res = await verifyQrApi(code);
      const status = String(res.reservation?.status ?? '');
      const kind = res.kind === 'hotel' ? 'Séjour Hôtel' : 'Table Restaurant';
      setResult({
        valid: res.found && status !== 'cancelled' && status !== 'completed',
        code,
        venue: res.venue_name ? `${res.venue_name} · ${kind}` : kind,
        message:
          status === 'cancelled'
            ? 'Réservation annulée'
            : status === 'completed'
              ? 'Déjà validée (Check-in effectué)'
              : 'Pass authentique · Vérifié',
      });
    } catch (err) {
      setError(extractError(err, 'Vérification impossible.'));
    } finally {
      setLoading(false);
    }
  };

  const handleCheckIn = async (code: string) => {
    setLoading(true);
    setError('');
    try {
      await verifyQrApi(code, true);
      onCheckedIn(code);
      setResult((prev) => (prev ? { ...prev, valid: false, message: 'Check-in validé' } : null));
    } catch (err) {
      setError(extractError(err, 'Check-in impossible.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="mx-auto my-10 max-w-[540px]">
      <h1 className="text-[22px] font-extrabold tracking-[-0.02em]">Espace Pro · Contrôle Pass QR</h1>
      <p className="mt-0.5 mb-5 text-sm text-ink-secondary">
        Vérifiez la référence d’un client et validez son check-in en un clic. Réservé aux comptes
        établissement (hôte) connectés.
      </p>
      <form onSubmit={handleVerify} className="flex gap-2.5">
        <Input
          placeholder="Référence ou QR (ex. SD-RST-4821)"
          value={input}
          onChange={(e) => setInput(e.target.value)}
        />
        <Button type="submit" variant="secondary" disabled={loading}>
          {loading ? 'Vérification...' : 'Vérifier'}
        </Button>
      </form>

      {error ? (
        <Alert tone="danger" className="mt-5">
          <XCircle size={15} className="shrink-0" /> {error}
        </Alert>
      ) : null}

      {result ? (
        <div className="mt-5 rounded-xl border border-line bg-surface p-[18px]">
          <Badge tone={result.valid || result.message === 'Check-in validé' ? 'ok' : 'danger'}>
            <CheckCircle2 size={14} /> {result.message}
          </Badge>
          <div className="mt-3 text-base font-bold">
            {result.code} — {result.venue}
          </div>
          {result.valid ? (
            <Button className="mt-3.5" disabled={loading} onClick={() => handleCheckIn(result.code)}>
              Valider le check-in
            </Button>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
