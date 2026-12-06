import { KeyRound } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { cancelManagedBooking, lookupManagedBooking } from '../../api/bookingChanges';
import { Alert, Button, ConfirmModal, Field, Input } from '../../components/ui';
import { BOOKING_STATE } from '../../lib/paymentPolicy';
import { formatFCFA } from '../../lib/utils';
import type { ManagedBooking } from '../../shared/apiContract';

const ACTIVE = ['availability_checked', 'payment_pending', 'confirmed'];

/**
 * "Gérer ma réservation" without signing in (Booking.com style): the reference and the PIN of the
 * confirmation e-mail open the booking; it can then be cancelled under its cancellation policy.
 * Changing dates needs the account (the booking and its payments belong to it).
 */
export function ManageBookingPage() {
  const [code, setCode] = useState('');
  const [pin, setPin] = useState('');
  const [booking, setBooking] = useState<ManagedBooking | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState('');

  const open = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      setBooking(await lookupManagedBooking(code, pin));
    } catch (err) {
      setBooking(null);
      setError(err instanceof Error ? err.message : 'Réservation introuvable.');
    } finally {
      setBusy(false);
    }
  };

  const cancel = async () => {
    setBusy(true);
    setError('');
    try {
      setBooking(await cancelManagedBooking(code, pin));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Annulation impossible.');
    } finally {
      setBusy(false);
      setConfirming(false);
    }
  };

  const quote = booking?.cancellation;
  const refundLine = quote && quote.paid > 0 ? `Remboursement : ${formatFCFA(quote.refundable)} sur ${formatFCFA(quote.paid)} payés en ligne. ` : '';

  return (
    <section className="mx-auto mt-8 max-w-[560px]">
      <h1 className="mb-1 text-2xl font-bold">Gérer ma réservation</h1>
      <p className="mb-5 text-sm text-ink-secondary">
        Saisissez la référence et le code PIN reçus dans l’e-mail de confirmation.
      </p>

      <form onSubmit={open} className="rounded border border-line bg-surface p-5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_140px]">
          <Field label="Référence">
            <Input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="SD-HTL-…" required maxLength={40} />
          </Field>
          <Field label="Code PIN">
            <Input value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} inputMode="numeric" required maxLength={6} minLength={6} autoComplete="off" />
          </Field>
        </div>
        <Button type="submit" disabled={busy}>
          <KeyRound size={15} /> {busy && !booking ? 'Recherche…' : 'Ouvrir la réservation'}
        </Button>
      </form>

      {error ? <Alert tone="danger" className="mt-4">{error}</Alert> : null}

      {booking ? (
        <article className="mt-5 rounded border border-line bg-surface p-5">
          <div className="mb-3 flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold">{booking.venue.name ?? 'Établissement'}</h2>
              <p className="text-xs text-ink-secondary">
                {[booking.venue.address, booking.venue.city].filter(Boolean).join(', ')}
              </p>
            </div>
            <span className="text-xs font-bold text-ink">{BOOKING_STATE[booking.status]?.label ?? booking.status}</span>
          </div>
          <dl className="grid grid-cols-2 gap-2 text-sm">
            <dt className="text-ink-secondary">{booking.kind === 'hotel' ? 'Séjour' : 'Date'}</dt>
            <dd className="font-semibold">
              {booking.starts_at}
              {booking.ends_at ? ` → ${booking.ends_at}` : ''}
              {booking.time ? ` · ${booking.time}` : ''}
            </dd>
            <dt className="text-ink-secondary">{booking.kind === 'hotel' ? 'Chambre' : 'Table'}</dt>
            <dd className="font-semibold">{booking.unit ?? '—'}</dd>
            <dt className="text-ink-secondary">Personnes</dt>
            <dd className="font-semibold">{booking.guests}</dd>
            {booking.amount_total > 0 ? (
              <>
                <dt className="text-ink-secondary">Total</dt>
                <dd className="font-semibold">{formatFCFA(booking.amount_total)}</dd>
              </>
            ) : null}
            {booking.special_requests ? (
              <>
                <dt className="text-ink-secondary">Demandes</dt>
                <dd>{booking.special_requests}</dd>
              </>
            ) : null}
          </dl>
          <p className="mt-3 text-xs text-ink-secondary">{quote?.policy}</p>
          {ACTIVE.includes(booking.status) ? (
            <Button variant="danger" className="mt-4" disabled={busy} onClick={() => setConfirming(true)}>
              Annuler la réservation
            </Button>
          ) : null}
        </article>
      ) : null}

      {confirming && booking ? (
        <ConfirmModal
          title="Annuler la réservation"
          message={`Annuler la réservation ${booking.booking_code} ? ${refundLine}${quote?.policy ?? ''}`}
          confirmLabel="Annuler la réservation"
          cancelLabel="Conserver"
          busy={busy}
          onConfirm={cancel}
          onCancel={() => setConfirming(false)}
        />
      ) : null}
    </section>
  );
}
