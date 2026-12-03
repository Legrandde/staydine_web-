import { useState, type FormEvent } from 'react';
import { extractError } from '../../../api/client';
import { createRoom, updateRoom } from '../../../api/spaces';
import { Alert, Badge, Button, Field, Input } from '../../../components/ui';
import { formatFCFA } from '../../../lib/utils';
import type { ApiRoom } from '../../../shared/apiContract';

function RoomRow({ room, onSaved }: { room: ApiRoom; onSaved: (room: ApiRoom) => void }) {
  const [price, setPrice] = useState(String(Number(room.price)));
  const [capacity, setCapacity] = useState(String(room.capacity));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const maintenance = room.status === 'maintenance';

  const save = async (patch: Parameters<typeof updateRoom>[1]) => {
    setBusy(true);
    setError('');
    try {
      onSaved(await updateRoom(room.id, patch));
    } catch (err) {
      setError(extractError(err, 'Modification impossible.'));
    } finally {
      setBusy(false);
    }
  };

  const dirty = Number(price) !== Number(room.price) || Number(capacity) !== room.capacity;

  return (
    <article className="rounded-xl border border-line bg-surface p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-semibold text-ink">
          {room.type} · n° {room.room_number}
        </p>
        <Badge tone={maintenance ? 'warning' : 'ok'}>{maintenance ? 'En maintenance' : 'Ouverte à la réservation'}</Badge>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <Field label="Prix par nuit (FCFA)">
          <Input type="number" min={0} value={price} onChange={(e) => setPrice(e.target.value)} />
        </Field>
        <Field label="Capacité (personnes)">
          <Input type="number" min={1} max={20} value={capacity} onChange={(e) => setCapacity(e.target.value)} />
        </Field>
        <div className="mb-3.5 flex gap-2">
          <Button size="sm" disabled={!dirty || busy} onClick={() => void save({ price: Number(price), capacity: Number(capacity) })}>
            Enregistrer
          </Button>
          <Button size="sm" variant="outline" disabled={busy} onClick={() => void save({ status: maintenance ? 'available' : 'maintenance' })}>
            {maintenance ? 'Rouvrir' : 'Mettre en maintenance'}
          </Button>
        </div>
      </div>
      <p className="text-xs text-ink-muted">Prix actuel : {formatFCFA(Number(room.price))} / nuit</p>
      {error ? <Alert tone="danger" className="mt-2">{error}</Alert> : null}
    </article>
  );
}

function AddRoomForm({ hotelId, onAdded }: { hotelId: number; onAdded: (room: ApiRoom) => void }) {
  const [form, setForm] = useState({ room_number: '', type: '', capacity: '2', price: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      onAdded(await createRoom(hotelId, { room_number: form.room_number.trim(), type: form.type.trim(), capacity: Number(form.capacity), price: Number(form.price) }));
      setForm({ room_number: '', type: '', capacity: '2', price: '' });
    } catch (err) {
      setError(extractError(err, 'Ajout impossible.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="rounded-xl border border-dashed border-line bg-surface p-4">
      <p className="mb-3 font-semibold text-ink">Ajouter une chambre</p>
      <div className="grid gap-x-3 sm:grid-cols-4">
        <Field label="Numéro"><Input value={form.room_number} onChange={(e) => set('room_number')(e.target.value)} required maxLength={20} /></Field>
        <Field label="Type"><Input value={form.type} onChange={(e) => set('type')(e.target.value)} required placeholder="Deluxe" maxLength={60} /></Field>
        <Field label="Capacité"><Input type="number" min={1} max={20} value={form.capacity} onChange={(e) => set('capacity')(e.target.value)} required /></Field>
        <Field label="Prix / nuit"><Input type="number" min={0} value={form.price} onChange={(e) => set('price')(e.target.value)} required /></Field>
      </div>
      {error ? <Alert tone="danger" className="mb-3">{error}</Alert> : null}
      <Button type="submit" size="sm" variant="secondary" disabled={busy}>
        {busy ? 'Ajout…' : 'Ajouter la chambre'}
      </Button>
    </form>
  );
}

/** Rooms of a hotel: price, capacity, maintenance, and new rooms. */
export function RoomsPanel({ hotelId, rooms, onChange }: { hotelId: number; rooms: ApiRoom[]; onChange: (rooms: ApiRoom[]) => void }) {
  return (
    <div className="flex flex-col gap-3">
      {rooms.length === 0 ? <p className="text-sm text-ink-secondary">Aucune chambre pour l’instant.</p> : null}
      {rooms.map((room) => (
        <RoomRow key={room.id} room={room} onSaved={(saved) => onChange(rooms.map((r) => (r.id === saved.id ? saved : r)))} />
      ))}
      <AddRoomForm hotelId={hotelId} onAdded={(room) => onChange([...rooms, room])} />
    </div>
  );
}
