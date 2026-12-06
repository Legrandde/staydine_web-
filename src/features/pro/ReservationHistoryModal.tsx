import { useEffect, useState } from 'react';
import { extractError } from '../../api/client';
import { fetchReservationEvents } from '../../api/spaces';
import { Alert, Modal } from '../../components/ui';
import { RESERVATION_STATUS_LABELS } from '../../shared/apiContract';
import type { ReservationEvent } from '../../types';

const ACTOR: Record<string, string> = {
  guest: 'Client',
  host: 'Établissement',
  admin: 'Administrateur',
  system: 'Automatique',
  payment: 'Paiement',
};

const stateLabel = (value: string): string =>
  RESERVATION_STATUS_LABELS[value as keyof typeof RESERVATION_STATUS_LABELS] ?? value;

function formatWhen(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

/** "Historique": status timeline of a booking (GET host/reservations/{code}/events). */
export function ReservationHistoryModal({ code, onClose }: { code: string; onClose: () => void }) {
  const [events, setEvents] = useState<ReservationEvent[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    fetchReservationEvents(code)
      .then((list) => active && setEvents(list))
      .catch((err) => active && setError(extractError(err, 'Historique indisponible.')));
    return () => {
      active = false;
    };
  }, [code]);

  return (
    <Modal title="Historique" subtitle={`Réf. ${code}`} onClose={onClose} className="max-w-[520px]">
      {error ? (
        <Alert tone="danger">{error}</Alert>
      ) : !events ? (
        <p className="text-sm text-ink-secondary">Chargement…</p>
      ) : events.length === 0 ? (
        <p className="text-sm text-ink-secondary">Aucun changement de statut enregistré.</p>
      ) : (
        <ol className="flex flex-col">
          {events.map((e, i) => (
            <li key={`${e.created_at}-${i}`} className="relative border-l-2 border-line pb-4 pl-4 last:pb-0">
              <span className="absolute top-1 -left-[5px] size-2 rounded bg-espresso" aria-hidden="true" />
              <p className="text-sm font-semibold text-ink">
                {e.from_status ? `${stateLabel(e.from_status)} → ` : ''}
                {stateLabel(e.to_status)}
              </p>
              <p className="text-xs text-ink-secondary">
                {formatWhen(e.created_at)}
                {e.actor ? ` · ${ACTOR[e.actor] ?? e.actor}` : ''}
                {e.actor_name ? ` (${e.actor_name})` : ''}
              </p>
              {e.reason ? <p className="mt-0.5 text-xs text-ink-secondary">Motif : {e.reason}</p> : null}
            </li>
          ))}
        </ol>
      )}
    </Modal>
  );
}
