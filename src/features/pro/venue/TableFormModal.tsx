import { useState, type FormEvent } from 'react';
import { extractError } from '../../../api/client';
import { createHostTable, updateHostTable } from '../../../api/tables';
import { Alert, Button, Field, Input, Modal, Select } from '../../../components/ui';
import { AREA_DEFAULT_LABELS, AREA_ORDER, toAreaKind } from '../../../lib/areas';
import { policyPayload } from '../../../lib/paymentPolicy';
import type { DiningAreaKind, HostTable, HostTableInput, PaymentPolicy } from '../../../types';
import { PaymentPolicyFields } from './PaymentPolicyFields';
import { CancellationPolicyFields } from './CancellationPolicyFields';
import { cancellationDraftOf, cancellationPayload, type CancellationDraft } from '../../../lib/cancellation';

type Form = Record<
  'table_number' | 'capacity' | 'label' | 'description' | 'min_guests' | 'supplement' | 'deposit_per_guest',
  string
> & {
  area: DiningAreaKind;
  payment_policy: PaymentPolicy;
  cancellation: CancellationDraft;
};

const text = (v: string | number | null | undefined) => (v == null ? '' : String(v));

function toForm(table: HostTable | null): Form {
  return {
    table_number: text(table?.table_number),
    capacity: text(table?.capacity ?? 2),
    area: table?.area ?? 'main',
    label: text(table?.label),
    description: text(table?.description),
    min_guests: text(table?.min_guests),
    supplement: text(table?.supplement),
    payment_policy: table?.payment_policy ?? 'on_site',
    deposit_per_guest: text(table?.deposit_per_guest),
    cancellation: cancellationDraftOf(table),
  };
}

function toInput(form: Form): HostTableInput {
  const optionalInt = (v: string) => (v.trim() === '' ? null : Number(v));
  return {
    table_number: form.table_number.trim(),
    capacity: Number(form.capacity),
    area: form.area,
    label: form.label.trim() || null,
    description: form.description.trim() || null,
    min_guests: optionalInt(form.min_guests),
    supplement: optionalInt(form.supplement),
    ...policyPayload('perGuest', form.payment_policy, form.deposit_per_guest),
    ...cancellationPayload(form.cancellation),
  };
}

/** Add or edit a table: number, capacity, dining area, room name, description, minimum party, supplement. */
export function TableFormModal({
  restaurantId,
  table,
  tables,
  onSaved,
  onClose,
}: {
  restaurantId: number;
  /** null: new table. */
  table: HostTable | null;
  /** All tables of the restaurant: a new table in an area takes over that area's details. */
  tables: HostTable[];
  onSaved: (table: HostTable) => void;
  onClose: () => void;
}) {
  const [form, setForm] = useState<Form>(() => toForm(table));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (k: keyof Form) => (v: string) => setForm((f) => ({ ...f, [k]: v }));

  // Changing area: reuse the room name, description and supplement already set for that area.
  const changeArea = (value: string) => {
    const area = toAreaKind(value);
    const peer = tables.find((t) => t.area === area && t.id !== table?.id);
    setForm((f) => ({
      ...f,
      area,
      label: peer ? text(peer.label) : '',
      description: peer ? text(peer.description) : '',
      supplement: peer ? text(peer.supplement) : '',
      min_guests: peer ? text(peer.min_guests) : f.min_guests,
      payment_policy: peer?.payment_policy ?? f.payment_policy,
      deposit_per_guest: peer ? text(peer.deposit_per_guest) : f.deposit_per_guest,
    }));
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const input = toInput(form);
      onSaved(table ? await updateHostTable(table.id, input) : await createHostTable(restaurantId, input));
    } catch (err) {
      setError(extractError(err, table ? 'Modification impossible.' : 'Ajout impossible.'));
      setBusy(false);
    }
  };

  return (
    <Modal
      title={table ? `Modifier la table n° ${table.table_number}` : 'Ajouter une table'}
      subtitle="Le nom, la description et le supplément valent pour toute la salle."
      onClose={onClose}
      className="max-w-[560px]"
    >
      <form onSubmit={submit}>
        <div className="grid gap-x-3 sm:grid-cols-2">
          <Field label="Numéro">
            <Input value={form.table_number} onChange={(e) => set('table_number')(e.target.value)} required maxLength={20} />
          </Field>
          <Field label="Capacité (personnes)">
            <Input type="number" min={1} max={30} value={form.capacity} onChange={(e) => set('capacity')(e.target.value)} required />
          </Field>
          <Field label="Espace">
            <Select value={form.area} onChange={(e) => changeArea(e.target.value)}>
              {AREA_ORDER.map((a) => (
                <option key={a} value={a}>
                  {AREA_DEFAULT_LABELS[a]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Nom de la salle (facultatif)">
            <Input value={form.label} onChange={(e) => set('label')(e.target.value)} placeholder={AREA_DEFAULT_LABELS[form.area]} maxLength={80} />
          </Field>
          <Field label="Couverts minimum (facultatif)">
            <Input type="number" min={1} max={Number(form.capacity) || undefined} value={form.min_guests} onChange={(e) => set('min_guests')(e.target.value)} />
          </Field>
          <Field label="Supplément (FCFA, facultatif)">
            <Input type="number" min={0} step={500} value={form.supplement} onChange={(e) => set('supplement')(e.target.value)} />
          </Field>
          <PaymentPolicyFields
            kind="perGuest"
            policy={form.payment_policy}
            amount={form.deposit_per_guest}
            onPolicy={(payment_policy) => setForm((f) => ({ ...f, payment_policy }))}
            onAmount={set('deposit_per_guest')}
          />
          <CancellationPolicyFields value={form.cancellation} onChange={(cancellation) => setForm((f) => ({ ...f, cancellation }))} />
        </div>
        <Field label="Description (facultatif)">
          <Input value={form.description} onChange={(e) => set('description')(e.target.value)} placeholder="Terrasse privative, vue sur mer…" maxLength={1000} />
        </Field>
        {error ? <Alert tone="danger" className="mb-3">{error}</Alert> : null}
        <div className="mt-2 flex flex-wrap justify-end gap-2.5">
          <Button variant="linen" onClick={onClose} disabled={busy}>
            Annuler
          </Button>
          <Button type="submit" disabled={busy}>
            {busy ? 'Enregistrement…' : table ? 'Enregistrer' : 'Ajouter la table'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
