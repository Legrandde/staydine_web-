import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { extractError } from '../../api/client';
import { fetchMyVenues, proposeVenue } from '../../api/spaces';
import { Alert, Badge, Button, Field, Input, Select } from '../../components/ui';
import { VENUE_STATUS_LABELS, type OwnVenue, type VenueProposal, type VenueStatus } from '../../shared/apiContract';

const TONE: Record<VenueStatus, 'ok' | 'warning' | 'danger' | 'subtle'> = {
  pending: 'warning',
  published: 'ok',
  rejected: 'danger',
  suspended: 'subtle',
};

const EMPTY: VenueProposal = { type: 'hotels', name: '', address: '', city: '', phone: '', description: '' };

/** /compte/etablissements — propose a hotel or restaurant and follow its validation by Staydine. */
export function MyVenuesPage() {
  const [items, setItems] = useState<OwnVenue[] | null>(null);
  const [form, setForm] = useState<VenueProposal>(EMPTY);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const load = useCallback(async () => {
    try {
      setItems(await fetchMyVenues());
    } catch (err) {
      setError(extractError(err, 'Impossible de charger vos établissements.'));
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  const set = (k: keyof VenueProposal) => (v: string) => {
    setDone(false);
    setForm((f) => ({ ...f, [k]: v }));
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const clean = Object.fromEntries(Object.entries(form).map(([k, v]) => [k, typeof v === 'string' ? v.trim() : v]).filter(([, v]) => v !== '')) as unknown as VenueProposal;
      const created = await proposeVenue(clean);
      setItems((prev) => [created, ...(prev ?? [])]);
      setForm(EMPTY);
      setDone(true);
    } catch (err) {
      setError(extractError(err, 'Envoi impossible.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <section>
        <h2 className="mb-3 text-base font-bold text-ink">Mes établissements</h2>
        {!items ? (
          <p className="text-sm text-ink-secondary">Chargement…</p>
        ) : items.length === 0 ? (
          <p className="text-sm text-ink-secondary">Vous n’avez encore proposé aucun établissement.</p>
        ) : (
          <div className="flex flex-col gap-2">
            {items.map((v) => (
              <article key={`${v.type}-${v.id}`} className="rounded-xl border border-line bg-surface p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold text-ink">
                    {v.name} <span className="text-xs font-normal text-ink-secondary">· {v.type === 'hotels' ? 'Hôtel' : 'Restaurant'}</span>
                  </p>
                  <Badge tone={TONE[v.status]}>{VENUE_STATUS_LABELS[v.status]}</Badge>
                </div>
                {v.status_reason ? <p className="mt-1 text-sm text-ink-secondary">Motif : {v.status_reason}</p> : null}
                {v.status === 'published' ? (
                  <Link to={`/pro/etablissements/${v.type}/${v.id}`} className="mt-2 inline-flex text-sm font-semibold text-espresso underline">
                    Gérer dans l’Espace Pro
                  </Link>
                ) : v.status === 'pending' ? (
                  <p className="mt-1 text-xs text-ink-muted">L’équipe Staydine vérifie votre établissement. Vous serez prévenu par notification et par email.</p>
                ) : null}
              </article>
            ))}
          </div>
        )}
      </section>

      <form onSubmit={(e) => void submit(e)} className="rounded-xl border border-line bg-surface p-5">
        <h2 className="mb-1 text-base font-bold text-ink">Proposer un établissement</h2>
        <p className="mb-4 text-sm text-ink-secondary">Il sera visible sur Staydine après validation par notre équipe.</p>
        <div className="grid gap-x-3 sm:grid-cols-2">
          <Field label="Type">
            <Select value={form.type} onChange={(e) => set('type')(e.target.value)}>
              <option value="hotels">Hôtel</option>
              <option value="restaurants">Restaurant</option>
            </Select>
          </Field>
          <Field label="Nom"><Input value={form.name} onChange={(e) => set('name')(e.target.value)} required minLength={2} maxLength={120} /></Field>
          <Field label="Adresse"><Input value={form.address} onChange={(e) => set('address')(e.target.value)} required maxLength={255} /></Field>
          <Field label="Ville"><Input value={form.city} onChange={(e) => set('city')(e.target.value)} required maxLength={120} /></Field>
          <Field label="Téléphone"><Input type="tel" value={form.phone} onChange={(e) => set('phone')(e.target.value)} placeholder="+221 33 000 00 00" /></Field>
          <Field label="Description"><Input value={form.description} onChange={(e) => set('description')(e.target.value)} maxLength={2000} /></Field>
        </div>
        {error ? <Alert tone="danger" className="mb-3">{error}</Alert> : null}
        {done ? <Alert tone="ok" className="mb-3">Établissement envoyé pour validation.</Alert> : null}
        <Button type="submit" disabled={busy}>
          {busy ? 'Envoi…' : 'Envoyer pour validation'}
        </Button>
      </form>
    </div>
  );
}
