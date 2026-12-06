import { BedDouble, History, Phone, UtensilsCrossed, Users } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Alert, Badge, Button, Field, Input, Modal } from '../../components/ui';
import { cx, formatFCFA } from '../../lib/utils';
import {
  HOST_ACTION_FROM,
  RESERVATION_STATUS_LABELS,
  type ApiReservationStatus,
  type HostReservation,
  type HostReservationAction,
} from '../../shared/apiContract';
import { useHostReservations, type ReservationTab } from './useHostReservations';
import { ReservationHistoryModal } from './ReservationHistoryModal';

const TABS: { id: ReservationTab; label: string }[] = [
  { id: 'upcoming', label: 'À venir' },
  { id: 'today', label: 'Aujourd’hui' },
  { id: 'past', label: 'Passées' },
  { id: 'all', label: 'Toutes' },
];

/** Badge tone of each status; labels come from the shared contract (same as the mobile app). */
const TONE: Record<ApiReservationStatus, 'ok' | 'warning' | 'danger' | 'subtle'> = {
  pending: 'warning',
  availability_checked: 'warning',
  payment_pending: 'warning',
  confirmed: 'ok',
  completed: 'subtle',
  cancelled: 'subtle',
  no_show: 'danger',
};

const hhmm = (iso: string) => new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

const PAYMENT: Record<string, string> = { completed: 'Payé', pending: 'Paiement en cours', failed: 'Paiement échoué', refunded: 'Remboursé' };

/** Local calendar day (YYYY-MM-DD), to compare with the booking day. */
const today = () => new Date().toLocaleDateString('sv-SE');

/** Exactly the actions the server accepts from this status (HOST_ACTION_FROM); no-show from the booking day. */
function allowed(r: HostReservation, action: HostReservationAction): boolean {
  if (!HOST_ACTION_FROM[action].includes(r.status)) return false;
  return action !== 'no_show' || r.starts_at.slice(0, 10) <= today();
}

function formatDay(iso: string) {
  return new Date(`${iso}T12:00:00`).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
}

function ReservationCard({
  r,
  busy,
  onConfirm,
  onCancel,
  onNoShow,
  onHistory,
}: {
  r: HostReservation;
  busy: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  onNoShow: () => void;
  onHistory: () => void;
}) {
  const tone = TONE[r.status] ?? 'subtle';
  const label = RESERVATION_STATUS_LABELS[r.status] ?? r.status;
  const paidOnline = Number(r.amount_paid_online) || 0;
  const dueOnSite = Number(r.amount_due_on_site) || 0;
  return (
    <article className="rounded border border-line bg-surface p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded bg-linen text-espresso">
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
          <Badge tone={tone}>{label}</Badge>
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
        {paidOnline ? <span>Payé en ligne {formatFCFA(paidOnline)}</span> : null}
        {dueOnSite ? <span>Sur place {formatFCFA(dueOnSite)}</span> : null}
        {r.status === 'payment_pending' && r.payment_deadline ? <span>Paiement avant {hhmm(r.payment_deadline)}</span> : null}
      </div>
      {r.status_reason ? <p className="mt-2 text-xs text-ink-secondary">Motif : {r.status_reason}</p> : null}
      {r.arrival_time ? <p className="mt-2 text-xs text-ink-secondary">Arrivée prévue vers {r.arrival_time}</p> : null}
      {r.special_requests ? (
        <p className="mt-2 rounded bg-linen px-2.5 py-1.5 text-xs text-ink">Demandes du client : {r.special_requests}</p>
      ) : null}

      <div className="mt-3 flex flex-wrap gap-2">
        {allowed(r, 'confirm') ? (
          <Button onClick={onConfirm} disabled={busy}>
            Confirmer
          </Button>
        ) : null}
        {allowed(r, 'no_show') ? (
          <Button variant="outline" onClick={onNoShow} disabled={busy}>
            Non présenté
          </Button>
        ) : null}
        {allowed(r, 'cancel') ? (
          <Button variant="danger" onClick={onCancel} disabled={busy}>
            Annuler
          </Button>
        ) : null}
        <Button variant="ghost" onClick={onHistory}>
          <History size={15} aria-hidden="true" /> Historique
        </Button>
      </div>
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
  const [history, setHistory] = useState<string | null>(null);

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
              'shrink-0 rounded px-3 py-1.5 text-sm font-semibold',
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
          <Button variant="ghost" onClick={s.dismissActionError}>
            Fermer
          </Button>
        </Alert>
      ) : null}

      {s.error ? (
        <Alert tone="danger" className="justify-between">
          <span>{s.error}</span>
          <Button variant="ghost" onClick={() => void s.retry()}>
            Réessayer
          </Button>
        </Alert>
      ) : !s.items ? (
        <p className="text-sm text-ink-secondary">Chargement des réservations…</p>
      ) : s.items.length === 0 ? (
        <div className="rounded border border-dashed border-line bg-surface p-8 text-center">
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
              onHistory={() => setHistory(r.booking_code)}
            />
          ))}
        </div>
      )}

      {history ? <ReservationHistoryModal code={history} onClose={() => setHistory(null)} /> : null}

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
