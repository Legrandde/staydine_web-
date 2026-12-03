import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { extractError } from '../../../api/client';
import { createRoomBlock, deleteRoomBlock, fetchPlanning } from '../../../api/spaces';
import { Alert, Badge, Button, Field, Input, Select } from '../../../components/ui';
import { addDaysISO, todayISO } from '../../../lib/utils';
import type { HostPlanning } from '../../../shared/apiContract';

const fmt = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });

function BlockForm({ rooms, onDone }: { rooms: HostPlanning['rooms']; onDone: () => void }) {
  const [roomId, setRoomId] = useState(String(rooms[0]?.id ?? ''));
  const [from, setFrom] = useState(todayISO());
  const [to, setTo] = useState(addDaysISO(todayISO(), 1));
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await createRoomBlock(Number(roomId), from, to, reason.trim() || undefined);
      setReason('');
      onDone();
    } catch (err) {
      setError(extractError(err, 'Fermeture impossible.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="rounded-xl border border-dashed border-line bg-surface p-4">
      <p className="mb-3 font-semibold text-ink">Fermer une chambre à la réservation</p>
      <div className="grid gap-x-3 sm:grid-cols-4">
        <Field label="Chambre">
          <Select value={roomId} onChange={(e) => setRoomId(e.target.value)}>
            {rooms.map((r) => (
              <option key={r.id} value={r.id}>
                n° {r.room_number} · {r.type}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Du"><Input type="date" min={todayISO()} value={from} onChange={(e) => setFrom(e.target.value)} required /></Field>
        <Field label="Au (exclu)"><Input type="date" min={addDaysISO(from, 1)} value={to} onChange={(e) => setTo(e.target.value)} required /></Field>
        <Field label="Motif (facultatif)"><Input value={reason} onChange={(e) => setReason(e.target.value)} maxLength={120} placeholder="Travaux" /></Field>
      </div>
      {error ? <Alert tone="danger" className="mb-3">{error}</Alert> : null}
      <Button type="submit" size="sm" variant="secondary" disabled={busy || !roomId || to <= from}>
        Fermer ces dates
      </Button>
    </form>
  );
}

/** Next 60 days per room: bookings (guest name) and closures, which the host can reopen. */
export function PlanningPanel({ hotelId }: { hotelId: number }) {
  const [plan, setPlan] = useState<HostPlanning | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      setPlan(await fetchPlanning(hotelId, todayISO(), addDaysISO(todayISO(), 60)));
    } catch (err) {
      setError(extractError(err, 'Planning indisponible.'));
    }
  }, [hotelId]);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  const reopen = async (blockId: number) => {
    try {
      await deleteRoomBlock(blockId);
      void load();
    } catch (err) {
      setError(extractError(err, 'Réouverture impossible.'));
    }
  };

  if (!plan) return error ? <Alert tone="danger">{error}</Alert> : <p className="text-sm text-ink-secondary">Chargement du planning…</p>;

  return (
    <div className="flex flex-col gap-3">
      {error ? <Alert tone="danger">{error}</Alert> : null}
      <p className="text-sm text-ink-secondary">Les 60 prochains jours, mis à jour à chaque réservation.</p>
      {plan.rooms.map((room) => (
        <article key={room.id} className="rounded-xl border border-line bg-surface p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-semibold text-ink">
              n° {room.room_number} · {room.type}
            </p>
            {room.status === 'maintenance' ? <Badge tone="warning">En maintenance</Badge> : null}
          </div>
          {room.bookings.length === 0 && room.blocks.length === 0 ? (
            <p className="mt-2 text-sm text-ink-secondary">Libre sur toute la période.</p>
          ) : (
            <ul className="mt-2 flex flex-col gap-1.5 text-sm">
              {room.bookings.map((b) => (
                <li key={b.booking_code} className="flex flex-wrap items-center gap-2">
                  <Badge tone="ok">Réservée</Badge>
                  {fmt(b.from)} → {fmt(b.to)} · {b.guest_name ?? 'Client'} · {b.booking_code}
                </li>
              ))}
              {room.blocks.map((b) => (
                <li key={b.id} className="flex flex-wrap items-center gap-2">
                  <Badge tone="subtle">Fermée</Badge>
                  {fmt(b.from)} → {fmt(b.to)}
                  {b.reason ? ` · ${b.reason}` : ''}
                  <Button size="xs" variant="ghost" onClick={() => void reopen(b.id)}>
                    Rouvrir
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </article>
      ))}
      {plan.rooms.length ? <BlockForm rooms={plan.rooms} onDone={() => void load()} /> : null}
    </div>
  );
}
