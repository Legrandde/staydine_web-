import { useState, type FormEvent } from 'react';
import { extractError } from '../../../api/client';
import { createMenuItem, deleteMenuItem, updateMenuItem } from '../../../api/spaces';
import { Alert, Badge, Button, Field, Input } from '../../../components/ui';
import type { ApiMenuItem } from '../../../shared/apiContract';

function MenuRow({ item, onSaved, onDeleted }: { item: ApiMenuItem; onSaved: (i: ApiMenuItem) => void; onDeleted: () => void }) {
  const [price, setPrice] = useState(String(Number(item.price)));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const run = async (action: () => Promise<void>, fallback: string) => {
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (err) {
      setError(extractError(err, fallback));
    } finally {
      setBusy(false);
    }
  };

  return (
    <article className="rounded-xl border border-line bg-surface p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-semibold text-ink">{item.name}</p>
          {item.description ? <p className="text-xs text-ink-secondary">{item.description}</p> : null}
        </div>
        <Badge tone={item.available ? 'ok' : 'subtle'}>{item.available ? 'Disponible' : 'Indisponible'}</Badge>
      </div>
      <div className="mt-3 flex flex-wrap items-end gap-2">
        <div className="w-40">
          <Field label="Prix (FCFA)">
            <Input type="number" min={0} value={price} onChange={(e) => setPrice(e.target.value)} />
          </Field>
        </div>
        <div className="mb-3.5 flex flex-wrap gap-2">
          <Button
            size="sm"
            disabled={busy || Number(price) === Number(item.price)}
            onClick={() => void run(async () => onSaved(await updateMenuItem(item.id, { price: Number(price) })), 'Modification impossible.')}
          >
            Enregistrer
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={busy}
            onClick={() => void run(async () => onSaved(await updateMenuItem(item.id, { available: !item.available })), 'Modification impossible.')}
          >
            {item.available ? 'Rendre indisponible' : 'Remettre à la carte'}
          </Button>
          <Button
            size="sm"
            variant="danger"
            disabled={busy}
            onClick={() => void run(async () => (await deleteMenuItem(item.id), onDeleted()), 'Suppression impossible.')}
          >
            Supprimer
          </Button>
        </div>
      </div>
      {error ? <Alert tone="danger">{error}</Alert> : null}
    </article>
  );
}

/** Restaurant menu: prices, availability, new dishes; ordered dishes can only be disabled. */
export function MenuPanel({ restaurantId, items, onChange }: { restaurantId: number; items: ApiMenuItem[]; onChange: (items: ApiMenuItem[]) => void }) {
  const [form, setForm] = useState({ name: '', description: '', price: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const add = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const created = await createMenuItem(restaurantId, {
        name: form.name.trim(),
        price: Number(form.price),
        description: form.description.trim() || null,
      });
      onChange([...items, created]);
      setForm({ name: '', description: '', price: '' });
    } catch (err) {
      setError(extractError(err, 'Ajout impossible.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      {items.length === 0 ? <p className="text-sm text-ink-secondary">La carte est vide.</p> : null}
      {items.map((item) => (
        <MenuRow
          key={item.id}
          item={item}
          onSaved={(saved) => onChange(items.map((i) => (i.id === saved.id ? saved : i)))}
          onDeleted={() => onChange(items.filter((i) => i.id !== item.id))}
        />
      ))}
      <form onSubmit={add} className="rounded-xl border border-dashed border-line bg-surface p-4">
        <p className="mb-3 font-semibold text-ink">Ajouter un plat</p>
        <div className="grid gap-x-3 sm:grid-cols-[2fr_3fr_1fr]">
          <Field label="Nom"><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required maxLength={120} /></Field>
          <Field label="Description"><Input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} maxLength={1000} /></Field>
          <Field label="Prix (FCFA)"><Input type="number" min={0} value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} required /></Field>
        </div>
        {error ? <Alert tone="danger" className="mb-3">{error}</Alert> : null}
        <Button type="submit" size="sm" variant="secondary" disabled={busy}>
          Ajouter à la carte
        </Button>
      </form>
    </div>
  );
}
