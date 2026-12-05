import { ArrowLeft } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, Route, Routes, useNavigate, useParams } from 'react-router-dom';
import { extractError } from '../../api/client';
import { decideClaim, fetchClaims, openClaim, type ClaimSpace } from '../../api/spaces';
import { Alert, Badge, Button, Field, Input, Select } from '../../components/ui';
import {
  CLAIM_CATEGORY_LABELS,
  CLAIM_STATUS_LABELS,
  type ClaimCategory,
  type ClaimDetail,
  type ClaimSummary,
} from '../../shared/apiContract';
import type { Reservation } from '../../types';
import { CLAIM_TONE } from './claimTone';
import { ClaimThread } from './ClaimThread';

function ClaimsList({ space, base }: { space: ClaimSpace; base: string }) {
  const [items, setItems] = useState<ClaimSummary[] | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setItems(await fetchClaims(space));
    } catch (err) {
      setError(extractError(err, 'Réclamations indisponibles.'));
    }
  }, [space]);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  if (error) return <Alert tone="danger">{error}</Alert>;
  if (!items) return <p className="text-sm text-ink-secondary">Chargement…</p>;
  if (items.length === 0) return <p className="text-sm text-ink-secondary">Aucune réclamation.</p>;
  return (
    <ul className="flex flex-col gap-2">
      {items.map((c) => (
        <li key={c.id}>
          <Link to={`${base}/${c.id}`} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-surface p-4 hover:bg-linen">
            <span>
              <span className="block font-semibold text-ink">
                #{c.id} · {c.subject}
              </span>
              <span className="block text-xs text-ink-secondary">
                {c.venue_name} · Réf. {c.booking_code}
                {space !== 'guest' && c.guest_name ? ` · ${c.guest_name}` : ''}
              </span>
            </span>
            <Badge tone={CLAIM_TONE[c.status]}>{CLAIM_STATUS_LABELS[c.status]}</Badge>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function NewClaimForm({ reservations }: { reservations: Reservation[] }) {
  const navigate = useNavigate();
  const bookable = reservations.filter((r) => r.serverId);
  const [form, setForm] = useState({ booking_code: bookable[0]?.code ?? '', category: 'service' as ClaimCategory, subject: '', message: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (bookable.length === 0) return null;
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const claim = await openClaim({ ...form, subject: form.subject.trim(), message: form.message.trim() });
      navigate(`/compte/reclamations/${claim.id}`);
    } catch (err) {
      setError(extractError(err, 'Réclamation non envoyée.'));
      setBusy(false);
    }
  };

  return (
    <form onSubmit={(e) => void submit(e)} className="rounded-xl border border-line bg-surface p-5">
      <h2 className="mb-3 text-base font-bold text-ink">Ouvrir une réclamation</h2>
      <div className="grid gap-x-3 sm:grid-cols-2">
        <Field label="Réservation">
          <Select value={form.booking_code} onChange={(e) => setForm({ ...form, booking_code: e.target.value })}>
            {bookable.map((r) => (
              <option key={r.id} value={r.code}>{r.venueName} · {r.dateLabel} · {r.code}</option>
            ))}
          </Select>
        </Field>
        <Field label="Motif">
          <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as ClaimCategory })}>
            {(Object.keys(CLAIM_CATEGORY_LABELS) as ClaimCategory[]).map((c) => (
              <option key={c} value={c}>{CLAIM_CATEGORY_LABELS[c]}</option>
            ))}
          </Select>
        </Field>
      </div>
      <Field label="Objet"><Input value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} maxLength={120} required minLength={3} /></Field>
      <Field label="Décrivez le problème">
        <textarea
          value={form.message}
          onChange={(e) => setForm({ ...form, message: e.target.value })}
          rows={4}
          maxLength={3000}
          required
          minLength={10}
          className="w-full rounded-md border border-line bg-surface px-[13px] py-2.5 text-sm text-ink outline-none focus:border-accent focus:ring-2 focus:ring-accent-soft"
        />
      </Field>
      {error ? <Alert tone="danger" className="mb-3">{error}</Alert> : null}
      <Button type="submit" disabled={busy || form.subject.trim().length < 3 || form.message.trim().length < 10}>
        {busy ? 'Envoi…' : 'Envoyer la réclamation'}
      </Button>
    </form>
  );
}

/** Admin decision: resolved (optional refund of the online payment) or rejected. */
function DecisionForm({ claim, onChange }: { claim: ClaimDetail; onChange: (c: ClaimDetail) => void }) {
  const [status, setStatus] = useState<'resolved' | 'rejected'>('resolved');
  const [resolution, setResolution] = useState('');
  const [refund, setRefund] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      onChange(await decideClaim(claim.id, { status, resolution: resolution.trim(), ...(status === 'resolved' && Number(refund) ? { refund_amount: Number(refund) } : {}) }));
    } catch (err) {
      setError(extractError(err, 'Décision non enregistrée.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={(e) => void submit(e)} className="rounded-xl border border-dashed border-line bg-surface p-4">
      <p className="mb-3 font-semibold text-ink">Décision de Staydine</p>
      <div className="grid gap-x-3 sm:grid-cols-2">
        <Field label="Issue">
          <Select value={status} onChange={(e) => setStatus(e.target.value as typeof status)}>
            <option value="resolved">Réclamation fondée</option>
            <option value="rejected">Réclamation rejetée</option>
          </Select>
        </Field>
        {status === 'resolved' ? (
          <Field label="Remboursement (FCFA, facultatif)">
            <Input type="number" min={0} value={refund} onChange={(e) => setRefund(e.target.value)} />
          </Field>
        ) : null}
      </div>
      <Field label="Décision motivée (envoyée aux parties)">
        <Input value={resolution} onChange={(e) => setResolution(e.target.value)} maxLength={2000} required minLength={5} />
      </Field>
      {error ? <Alert tone="danger" className="mb-3">{error}</Alert> : null}
      <Button type="submit" variant="secondary" disabled={busy || resolution.trim().length < 5}>
        Clore la réclamation
      </Button>
    </form>
  );
}

function Detail({ space, base }: { space: ClaimSpace; base: string }) {
  const id = Number(useParams().id);
  return (
    <div className="flex flex-col gap-3">
      <Link to={base} className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-secondary hover:text-ink">
        <ArrowLeft size={15} /> Toutes les réclamations
      </Link>
      <ClaimThread space={space} id={id} footer={space === 'admin' ? (c, set) => <DecisionForm claim={c} onChange={set} /> : undefined} />
    </div>
  );
}

/** Claims of one space: list (+ new claim form for guests) and thread at `:id`. */
export function ClaimsPages({ space, base, reservations = [] }: { space: ClaimSpace; base: string; reservations?: Reservation[] }) {
  return (
    <Routes>
      <Route
        index
        element={
          <div className="flex flex-col gap-5">
            <ClaimsList space={space} base={base} />
            {space === 'guest' ? <NewClaimForm reservations={reservations} /> : null}
          </div>
        }
      />
      <Route path=":id" element={<Detail space={space} base={base} />} />
    </Routes>
  );
}
