import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { extractError } from '../../api/client';
import { adminVenueAction, fetchAdminVenues } from '../../api/spaces';
import { Alert, Badge, Button, Field, Input, Modal } from '../../components/ui';
import { cx } from '../../lib/utils';
import { VENUE_STATUS_LABELS, type AdminVenue, type AdminVenueAction, type VenueStatus } from '../../shared/apiContract';

const TONE: Record<VenueStatus, 'ok' | 'warning' | 'danger' | 'subtle'> = {
  pending: 'warning',
  published: 'ok',
  rejected: 'danger',
  suspended: 'subtle',
};

const ACTIONS: Record<VenueStatus, { action: AdminVenueAction; label: string; needsReason: boolean; variant: 'primary' | 'outline' | 'danger' }[]> = {
  pending: [
    { action: 'approve', label: 'Publier', needsReason: false, variant: 'primary' },
    { action: 'reject', label: 'Refuser', needsReason: true, variant: 'danger' },
  ],
  rejected: [{ action: 'approve', label: 'Publier finalement', needsReason: false, variant: 'outline' }],
  published: [{ action: 'suspend', label: 'Suspendre', needsReason: true, variant: 'danger' }],
  suspended: [{ action: 'republish', label: 'Republier', needsReason: false, variant: 'outline' }],
};

/**
 * Admin › venues. `defaultStatus="pending"` is the validation queue; without it, every venue.
 * Reject and suspend ask for a reason, sent to the owner.
 */
export function AdminVenuesPage({ defaultStatus }: { defaultStatus?: VenueStatus }) {
  const [status, setStatus] = useState<VenueStatus | undefined>(defaultStatus);
  const [items, setItems] = useState<AdminVenue[] | null>(null);
  const [error, setError] = useState('');
  const [pending, setPending] = useState<{ venue: AdminVenue; action: AdminVenueAction } | null>(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setError('');
    setItems(null);
    try {
      setItems(await fetchAdminVenues(status));
    } catch (err) {
      setError(extractError(err, 'Liste indisponible.'));
    }
  }, [status]);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  const run = async (venue: AdminVenue, action: AdminVenueAction, why?: string) => {
    setBusy(true);
    setError('');
    try {
      const updated = await adminVenueAction(venue.type, venue.id, action, why);
      setItems((prev) =>
        prev?.flatMap((v) => (v.id === venue.id && v.type === venue.type ? (status && updated.status !== status ? [] : [updated]) : [v])) ?? prev
      );
      setPending(null);
      setReason('');
    } catch (err) {
      setError(extractError(err, 'Action impossible.'));
    } finally {
      setBusy(false);
    }
  };

  const submitReason = (e: FormEvent) => {
    e.preventDefault();
    if (pending) void run(pending.venue, pending.action, reason.trim());
  };

  return (
    <div className="flex flex-col gap-4">
      {defaultStatus ? null : (
        <div className="flex flex-wrap gap-1" role="tablist" aria-label="Statut">
          {([undefined, 'pending', 'published', 'rejected', 'suspended'] as const).map((s) => (
            <button
              key={s ?? 'all'}
              type="button"
              role="tab"
              aria-selected={status === s}
              onClick={() => setStatus(s)}
              className={cx('rounded-md px-3 py-1.5 text-sm font-semibold', status === s ? 'bg-espresso text-white' : 'bg-linen text-ink-secondary hover:text-ink')}
            >
              {s ? VENUE_STATUS_LABELS[s] : 'Tous'}
            </button>
          ))}
        </div>
      )}

      {error ? <Alert tone="danger">{error}</Alert> : null}
      {!items ? (
        <p className="text-sm text-ink-secondary">Chargement…</p>
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line bg-surface p-8 text-center text-sm text-ink-secondary">
          {defaultStatus === 'pending' ? 'Aucun établissement en attente de validation.' : 'Aucun établissement.'}
        </div>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {items.map((v) => (
            <article key={`${v.type}-${v.id}`} className="rounded-xl border border-line bg-surface p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-ink">{v.name}</p>
                  <p className="text-xs text-ink-secondary">
                    {v.type === 'hotels' ? 'Hôtel' : 'Restaurant'} · {v.address}, {v.city}
                  </p>
                </div>
                <Badge tone={TONE[v.status]}>{VENUE_STATUS_LABELS[v.status]}</Badge>
              </div>
              <p className="mt-2 text-sm text-ink-secondary">
                Propriétaire : {v.owner ? `${v.owner.name} · ${v.owner.email}` : 'aucun'}
                {v.phone ? ` · ${v.phone}` : ''}
              </p>
              {v.status_reason ? <p className="mt-1 text-xs text-ink-secondary">Motif : {v.status_reason}</p> : null}
              <div className="mt-3 flex flex-wrap gap-2">
                {ACTIONS[v.status].map((a) => (
                  <Button
                    key={a.action}
                    size="sm"
                    variant={a.variant}
                    disabled={busy}
                    onClick={() => (a.needsReason ? setPending({ venue: v, action: a.action }) : void run(v, a.action))}
                  >
                    {a.label}
                  </Button>
                ))}
              </div>
            </article>
          ))}
        </div>
      )}

      {pending ? (
        <Modal
          title={pending.action === 'reject' ? 'Refuser l’établissement' : 'Suspendre l’établissement'}
          subtitle={`${pending.venue.name} · le motif est envoyé au propriétaire.`}
          onClose={() => setPending(null)}
        >
          <form onSubmit={submitReason}>
            <Field label="Motif">
              <Input value={reason} onChange={(e) => setReason(e.target.value)} maxLength={255} autoFocus />
            </Field>
            <Button type="submit" variant="danger" block disabled={busy || reason.trim().length < 3}>
              Confirmer
            </Button>
          </form>
        </Modal>
      ) : null}
    </div>
  );
}
