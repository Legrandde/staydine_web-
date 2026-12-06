import { useState, type FormEvent } from 'react';
import { extractError } from '../../../api/client';
import { createRoom, updateRoom, type HostRoom } from '../../../api/spaces';
import { Alert, Badge, Button, Field, Input } from '../../../components/ui';
import { formatFCFA } from '../../../lib/utils';
import { describeRule, policyPayload, toPaymentPolicy } from '../../../lib/paymentPolicy';
import type { PaymentPolicy } from '../../../types';
import { PaymentPolicyFields } from './PaymentPolicyFields';
import { CancellationPolicyFields } from './CancellationPolicyFields';
import { cancellationDraftOf, cancellationPayload, sameCancellation } from '../../../lib/cancellation';

const policyOf = (room: HostRoom): PaymentPolicy => toPaymentPolicy(room.payment_policy) ?? 'on_site';
const percentOf = (room: HostRoom) => (room.deposit_percent != null ? String(room.deposit_percent) : '30');

function RoomRow({ room, onSaved }: { room: HostRoom; onSaved: (room: HostRoom) => void }) {
  const [price, setPrice] = useState(String(Number(room.price)));
  const [capacity, setCapacity] = useState(String(room.capacity));
  const [policy, setPolicy] = useState<PaymentPolicy>(policyOf(room));
  const [percent, setPercent] = useState(percentOf(room));
  const [cancellation, setCancellation] = useState(cancellationDraftOf(room));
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

  const rule = policyPayload('percent', policy, percent);
  const dirty =
    Number(price) !== Number(room.price) ||
    Number(capacity) !== room.capacity ||
    policy !== policyOf(room) ||
    (rule.deposit_percent ?? null) !== (policy === 'deposit' ? (room.deposit_percent ?? null) : null) ||
    !sameCancellation(cancellation, cancellationDraftOf(room));

  return (
    <article className="rounded border border-line bg-surface p-4">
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
          <Button disabled={!dirty || busy} onClick={() => void save({ price: Number(price), capacity: Number(capacity), ...rule, ...cancellationPayload(cancellation) })}>
            Enregistrer
          </Button>
          <Button variant="outline" disabled={busy} onClick={() => void save({ status: maintenance ? 'available' : 'maintenance' })}>
            {maintenance ? 'Rouvrir' : 'Mettre en maintenance'}
          </Button>
        </div>
      </div>
      <div className="grid gap-x-3 sm:grid-cols-2">
        <PaymentPolicyFields kind="percent" policy={policy} amount={percent} onPolicy={setPolicy} onAmount={setPercent} />
      </div>
      <div className="grid gap-x-3 sm:grid-cols-3">
        <CancellationPolicyFields value={cancellation} onChange={setCancellation} />
      </div>
      <p className="text-xs text-ink-muted">
        Prix actuel : {formatFCFA(Number(room.price))} / nuit ·{' '}
        {describeRule({ policy: policyOf(room), depositPercent: room.deposit_percent }, 0, 1)}
      </p>
      {error ? <Alert tone="danger" className="mt-2">{error}</Alert> : null}
    </article>
  );
}

function AddRoomForm({ hotelId, onAdded }: { hotelId: number; onAdded: (room: HostRoom) => void }) {
  const empty = {
    room_number: '',
    type: '',
    capacity: '2',
    price: '',
    policy: 'on_site' as PaymentPolicy,
    percent: '30',
    cancellation: cancellationDraftOf(null),
  };
  const [form, setForm] = useState(empty);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (k: Exclude<keyof typeof form, 'policy' | 'cancellation'>) => (v: string) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      onAdded(
        await createRoom(hotelId, {
          room_number: form.room_number.trim(),
          type: form.type.trim(),
          capacity: Number(form.capacity),
          price: Number(form.price),
          ...policyPayload('percent', form.policy, form.percent),
          ...cancellationPayload(form.cancellation),
        })
      );
      setForm(empty);
    } catch (err) {
      setError(extractError(err, 'Ajout impossible.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="rounded border border-dashed border-line bg-surface p-4">
      <p className="mb-3 font-semibold text-ink">Ajouter une chambre</p>
      <div className="grid gap-x-3 sm:grid-cols-4">
        <Field label="Numéro"><Input value={form.room_number} onChange={(e) => set('room_number')(e.target.value)} required maxLength={20} /></Field>
        <Field label="Type"><Input value={form.type} onChange={(e) => set('type')(e.target.value)} required placeholder="Deluxe" maxLength={60} /></Field>
        <Field label="Capacité"><Input type="number" min={1} max={20} value={form.capacity} onChange={(e) => set('capacity')(e.target.value)} required /></Field>
        <Field label="Prix / nuit"><Input type="number" min={0} value={form.price} onChange={(e) => set('price')(e.target.value)} required /></Field>
      </div>
      <div className="grid gap-x-3 sm:grid-cols-2">
        <PaymentPolicyFields
          kind="percent"
          policy={form.policy}
          amount={form.percent}
          onPolicy={(policy) => setForm((f) => ({ ...f, policy }))}
          onAmount={set('percent')}
        />
      </div>
      <div className="grid gap-x-3 sm:grid-cols-3">
        <CancellationPolicyFields value={form.cancellation} onChange={(cancellation) => setForm((f) => ({ ...f, cancellation }))} />
      </div>
      {error ? <Alert tone="danger" className="mb-3">{error}</Alert> : null}
      <Button type="submit" variant="secondary" disabled={busy}>
        {busy ? 'Ajout…' : 'Ajouter la chambre'}
      </Button>
    </form>
  );
}

/** Rooms of a hotel: price, capacity, maintenance, and new rooms. */
export function RoomsPanel({ hotelId, rooms, onChange }: { hotelId: number; rooms: HostRoom[]; onChange: (rooms: HostRoom[]) => void }) {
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
