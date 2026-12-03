import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { extractError } from '../../api/client';
import { fetchHostReviews, replyToReview } from '../../api/spaces';
import { Alert, Button } from '../../components/ui';
import type { HostReview } from '../../shared/apiContract';
import { Stars } from './VerifiedReviews';

function ReplyForm({ review, onSaved }: { review: HostReview; onSaved: (reply: string) => void }) {
  const [reply, setReply] = useState(review.host_reply ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const saved = await replyToReview(review.id, reply.trim());
      onSaved(saved.host_reply ?? reply.trim());
    } catch (err) {
      setError(extractError(err, 'Impossible d’enregistrer la réponse.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="mt-3 flex flex-col gap-2">
      <textarea
        value={reply}
        onChange={(e) => setReply(e.target.value)}
        maxLength={1000}
        rows={2}
        aria-label="Votre réponse publique"
        placeholder="Votre réponse, visible par tous…"
        className="w-full rounded-md border border-line bg-surface px-[13px] py-2.5 text-sm text-ink outline-none focus:border-accent focus:ring-2 focus:ring-accent-soft"
      />
      {error ? <Alert tone="danger">{error}</Alert> : null}
      <div>
        <Button type="submit" size="sm" variant="secondary" disabled={busy || reply.trim().length < 2}>
          {busy ? 'Enregistrement…' : review.host_reply ? 'Modifier la réponse' : 'Répondre'}
        </Button>
      </div>
    </form>
  );
}

/** /pro/avis — verified reviews of the host's venues, with a public reply. */
export function HostReviewsPage() {
  const [items, setItems] = useState<HostReview[] | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      setItems(await fetchHostReviews());
    } catch (err) {
      setError(extractError(err, 'Impossible de charger les avis.'));
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  if (error) {
    return (
      <Alert tone="danger" className="justify-between">
        <span>{error}</span>
        <Button variant="ghost" size="xs" onClick={() => void load()}>
          Réessayer
        </Button>
      </Alert>
    );
  }
  if (!items) return <p className="text-sm text-ink-secondary">Chargement des avis…</p>;
  if (items.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-line bg-surface p-8 text-center">
        <p className="font-semibold text-ink">Aucun avis pour l’instant</p>
        <p className="mt-1 text-sm text-ink-secondary">Vos clients pourront noter leur visite après le check-in.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {items.map((r) => (
        <article key={r.id} className="rounded-xl border border-line bg-surface p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-semibold text-ink">
              {r.author} · {r.venue_name}
            </span>
            <Stars value={r.rating} />
          </div>
          {r.comment ? <p className="mt-2 text-sm text-ink">{r.comment}</p> : null}
          <ReplyForm
            review={r}
            onSaved={(reply) => setItems((prev) => prev?.map((x) => (x.id === r.id ? { ...x, host_reply: reply } : x)) ?? prev)}
          />
        </article>
      ))}
    </div>
  );
}
