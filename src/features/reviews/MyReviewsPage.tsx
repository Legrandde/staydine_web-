import { Star } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { extractError } from '../../api/client';
import { fetchMyReviews, postReview } from '../../api/spaces';
import { Alert, Button, Field } from '../../components/ui';
import { cx } from '../../lib/utils';
import type { MyReviewsResponse, ReviewableBooking } from '../../shared/apiContract';
import { Stars } from './VerifiedReviews';

function useMyReviews() {
  const [data, setData] = useState<MyReviewsResponse | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      setData(await fetchMyReviews());
    } catch (err) {
      setError(extractError(err, 'Impossible de charger vos avis.'));
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  return { data, error, reload: load };
}

function StarPicker({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return (
    <div className="flex gap-1" role="radiogroup" aria-label="Note sur 5">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} étoile${n > 1 ? 's' : ''}`}
          onClick={() => onChange(n)}
          className="rounded p-0.5 focus-visible:ring-2 focus-visible:ring-accent"
        >
          <Star size={24} className={cx(n <= value ? 'fill-accent text-accent' : 'text-line-strong')} />
        </button>
      ))}
    </div>
  );
}

function ReviewForm({ booking, onDone }: { booking: ReviewableBooking; onDone: () => void }) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!rating) return;
    setBusy(true);
    setError('');
    try {
      await postReview(booking.booking_code, rating, comment);
      onDone();
    } catch (err) {
      setError(extractError(err, 'Impossible de publier votre avis.'));
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="rounded-xl border border-line bg-surface p-5">
      <p className="font-semibold text-ink">{booking.venue_name ?? 'Établissement'}</p>
      <p className="mb-3 text-xs text-ink-secondary">
        {booking.kind === 'hotel' ? 'Séjour' : 'Table'} du {new Date(`${booking.date}T12:00:00`).toLocaleDateString('fr-FR')} · Réf. {booking.booking_code}
      </p>
      <Field label="Votre note" group>
        <StarPicker value={rating} onChange={setRating} />
      </Field>
      <Field label="Votre commentaire (facultatif)">
        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          maxLength={1000}
          rows={3}
          className="w-full rounded-md border border-line bg-surface px-[13px] py-2.5 text-sm text-ink outline-none focus:border-accent focus:ring-2 focus:ring-accent-soft"
          placeholder="Accueil, propreté, cuisine…"
        />
      </Field>
      {error ? <Alert tone="danger" className="mb-3">{error}</Alert> : null}
      <Button type="submit" disabled={!rating || busy}>
        {busy ? 'Publication…' : 'Publier mon avis'}
      </Button>
    </form>
  );
}

/** /compte/avis — bookings to review (checked-in only) and my published reviews. */
export function MyReviewsPage() {
  const { data, error, reload } = useMyReviews();

  if (error) {
    return (
      <Alert tone="danger" className="justify-between">
        <span>{error}</span>
        <Button variant="ghost" size="xs" onClick={() => void reload()}>
          Réessayer
        </Button>
      </Alert>
    );
  }
  if (!data) return <p className="text-sm text-ink-secondary">Chargement…</p>;

  return (
    <div className="flex flex-col gap-6">
      <section>
        <h2 className="mb-3 text-base font-bold text-ink">À noter</h2>
        {data.to_review.length === 0 ? (
          <p className="text-sm text-ink-secondary">
            Rien à noter pour l’instant. Vous pourrez donner votre avis après votre passage (pass scanné à l’arrivée).
          </p>
        ) : (
          <div className="grid gap-3 lg:grid-cols-2">
            {data.to_review.map((b) => (
              <ReviewForm key={b.booking_code} booking={b} onDone={() => void reload()} />
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-base font-bold text-ink">Mes avis publiés</h2>
        {data.data.length === 0 ? (
          <p className="text-sm text-ink-secondary">Vous n’avez pas encore publié d’avis.</p>
        ) : (
          <div className="flex flex-col gap-3">
            {data.data.map((r) => (
              <article key={r.id} className="rounded-xl border border-line bg-surface p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-ink">{r.venue_name}</span>
                  <Stars value={r.rating} />
                </div>
                {r.comment ? <p className="mt-2 text-sm text-ink">{r.comment}</p> : null}
                {r.host_reply ? (
                  <p className="mt-2 rounded-lg bg-linen p-3 text-sm text-ink-secondary">Réponse : {r.host_reply}</p>
                ) : null}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
