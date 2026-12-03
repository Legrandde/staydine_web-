import { BedDouble, Phone, UtensilsCrossed, Users } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Alert, Badge, Button, Field, Input, Modal } from '../../components/ui';
import { cx, formatFCFA } from '../../lib/utils';
import type { ApiReservationStatus, HostReservation } from '../../shared/apiContract';
import { useHostReservations, type ReservationTab } from './useHostReservations';

const TABS: { id: ReservationTab; label: string }[] = [
  { id: 'upcoming', label: 'À venir' },
  { id: 'today', label: 'Aujourd’hui' },
  { id: 'past', label: 'Passées' },
  { id: 'all', label: 'Toutes' },
];

/** Status vocabulary shared with the mobile app (UI_UX_PLAN.md §3). */
const STATUS: Record<ApiReservationStatus, { label: string; tone: 'ok' | 'warning' | 'danger' | 'subtle' }> = {
  pending: { label: 'En attente', tone: 'warning' },
  confirmed: { label: 'Confirmée', tone: 'ok' },
  completed: { label: 'Arrivé·e', tone: 'subtle' },
  cancelled: { label: 'Annulée', tone: 'subtle' },
  no_show: { label: 'Non présenté', tone: 'danger' },
};

const PAYMENT: Record<string, string> = { completed: 'Payé', pending: 'Paiement en cours', failed: 'Paiement échoué', refunded: 'Remboursé' };

const today = () => new Date().toISOString().slice(0, 10);

function formatDay(iso: string) {
  return new Date(`${iso}T12:00:00`).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
}

function ReservationCard({
  r,
  busy,
  onConfirm,
  onCancel,
  onNoShow,
}: {
  r: HostReservation;
  busy: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  onNoShow: () => void;
}) {
  const active = r.status === 'pending' || r.status === 'confirmed';
  const started = r.starts_at <= today();
  const status = STATUS[r.status] ?? STATUS.confirmed;
  return (
    <article className="rounded-xl border border-line bg-surface p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-linen text-espresso">
            {r.kind === 'hotel' ? <BedDouble size={17} /> : <UtensilsCrossed size={17} />}
          </span>
          <div>
            <p className="font-semibold text-ink">{r.guest.name ?? 'Client'}</p>
            <p className="text-sm text-ink-secondary">
              {r.venue.name} · {r.unit}
            </p>
            <p className="text-sm text-ink-secondary">
              {r.ends_at ? `${formatDay(r.starts_at)} → ${formatDay(r.ends_at)}` : `${formatDay(r.starts_at)} · ${r.time}`}
            </p>
          </div>
        </div>
        <div className="flex flex-col items-end gap-1.5">
          <Badge tone={status.tone}>{status.label}</Badge>
          {r.payment_status && PAYMENT[r.payment_status] ? <Badge tone="outline">{PAYMENT[r.payment_status]}</Badge> : null}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-secondary">
        <span className="inline-flex items-center gap-1">
          <Users size={13} aria-hidden="true" /> {r.guests} pers.
        </span>
        {r.guest.phone ? (
          <a href={`tel:${r.guest.phone.replace(/\s/g, '')}`} className="inline-flex items-center gap-1 underline">
            <Phone size={13} aria-hidden="true" /> {r.guest.phone}
          </a>
        ) : null}
        <span>Réf. {r.booking_code}</span>
        {r.total_price ? <span>{formatFCFA(r.total_price)}</span> : null}
      </div>
      {r.status_reason ? <p className="mt-2 text-xs text-ink-secondary">Motif : {r.status_reason}</p> : null}

      {active ? (
        <div className="mt-3 flex flex-wrap gap-2">
          {r.status === 'pending' ? (
            <Button size="sm" onClick={onConfirm} disabled={busy}>
              Confirmer
            </Button>
          ) : null}
          {started ? (
            <Button size="sm" variant="outline" onClick={onNoShow} disabled={busy}>
              Non présenté
            </Button>
          ) : null}
          <Button size="sm" variant="danger" onClick={onCancel} disabled={busy}>
            Annuler
          </Button>
        </div>
      ) : null}
    </article>
  );
}

function CancelDialog({ code, onClose, onSubmit }: { code: string; onClose: () => void; onSubmit: (reason: string) => void }) {
  const [reason, setReason] = useState('');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    onSubmit(reason.trim());
  };
  return (
    <Modal title="Annuler la réservation" subtitle={`Réf. ${code} · le motif est envoyé au client.`} onClose={onClose}>
      <form onSubmit={submit}>
        <Field label="Motif de l’annulation">
          <Input value={reason} onChange={(e) => setReason(e.target.value)} maxLength={255} autoFocus placeholder="Ex. fermeture exceptionnelle" />
        </Field>
        <Button type="submit" variant="danger" block disabled={reason.trim().length < 3}>
          Confirmer l’annulation
        </Button>
      </form>
    </Modal>
  );
}

/** /pro/reservations — bookings received, with the host's actions. */
export function ProReservationsPage() {
  const s = useHostReservations();
  const [cancelling, setCancelling] = useState<string | null>(null);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-1 overflow-x-auto" role="tablist" aria-label="Période">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={s.tab === t.id}
            onClick={() => s.setTab(t.id)}
            className={cx(
              'shrink-0 rounded-md px-3 py-1.5 text-sm font-semibold',
              s.tab === t.id ? 'bg-espresso text-white' : 'bg-linen text-ink-secondary hover:text-ink'
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {s.actionError ? (
        <Alert tone="danger" className="justify-between">
          <span>{s.actionError}</span>
          <Button variant="ghost" size="xs" onClick={s.dismissActionError}>
            Fermer
          </Button>
        </Alert>
      ) : null}

      {s.error ? (
        <Alert tone="danger" className="justify-between">
          <span>{s.error}</span>
          <Button variant="ghost" size="xs" onClick={() => void s.retry()}>
            Réessayer
          </Button>
        </Alert>
      ) : !s.items ? (
        <p className="text-sm text-ink-secondary">Chargement des réservations…</p>
      ) : s.items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line bg-surface p-8 text-center">
          <p className="font-semibold text-ink">Aucune réservation</p>
          <p className="mt-1 text-sm text-ink-secondary">Rien sur cette période.</p>
        </div>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {s.items.map((r) => (
            <ReservationCard
              key={r.booking_code}
              r={r}
              busy={s.busyCode === r.booking_code}
              onConfirm={() => void s.act(r.booking_code, 'confirm')}
              onNoShow={() => void s.act(r.booking_code, 'no_show')}
              onCancel={() => setCancelling(r.booking_code)}
            />
          ))}
        </div>
      )}

      {cancelling ? (
        <CancelDialog
          code={cancelling}
          onClose={() => setCancelling(null)}
          onSubmit={(reason) => {
            void s.act(cancelling, 'cancel', reason).then((ok) => ok && setCancelling(null));
          }}
        />
      ) : null}
    </div>
  );
}
