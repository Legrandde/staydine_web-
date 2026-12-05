import { BadgeCheck, MessageSquareReply, Star } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toApiId } from '../../api/client';
import { fetchVenueReviews } from '../../api/spaces';
import type { VenueReviewsResponse } from '../../shared/apiContract';

export function Stars({ value, size = 13 }: { value: number; size?: number }) {
  return (
    <span className="inline-flex gap-0.5" aria-label={`${value} sur 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} size={size} aria-hidden="true" className={n <= value ? 'fill-accent text-accent' : 'text-line-strong'} />
      ))}
    </span>
  );
}

const day = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }) : '');

/**
 * Reviews of a venue, as published by GuestHub: every one comes from a checked-in booking.
 * No free-form posting here: guests review from "Mon espace › Avis" after their visit.
 */
export function VerifiedReviews({ kind, venueId, title }: { kind: 'hotel' | 'restaurant'; venueId: string; title: string }) {
  const apiId = toApiId(venueId);
  const [state, setState] = useState<VenueReviewsResponse | 'error' | null>(null);

  useEffect(() => {
    if (apiId === null) return;
    let active = true;
    fetchVenueReviews(kind, apiId)
      .then((res) => active && setState(res))
      .catch(() => active && setState('error'));
    return () => {
      active = false;
    };
  }, [kind, apiId]);

  const data = state && state !== 'error' ? state : null;

  return (
    <section className="mt-8">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
        <h2 className="text-xl font-extrabold text-ink">{title}</h2>
        {data?.summary.average ? (
          <span className="inline-flex items-center gap-2 text-sm text-ink-secondary">
            <Stars value={Math.round(data.summary.average)} /> {data.summary.average.toFixed(1)}/5 · {data.summary.count} avis
          </span>
        ) : null}
      </div>
      <p className="mb-4 inline-flex items-center gap-1.5 text-xs text-ink-secondary">
        <BadgeCheck size={14} aria-hidden="true" /> Seuls les clients venus sur place peuvent noter, depuis{' '}
        <Link to="/compte/avis" className="font-semibold underline">
          Mon espace › Avis
        </Link>
        .
      </p>

      {apiId === null || (data && data.data.length === 0) ? (
        <p className="rounded-xl border border-dashed border-line bg-surface p-6 text-center text-sm text-ink-secondary">
          Pas encore d’avis. Les avis apparaissent après les premiers séjours.
        </p>
      ) : state === 'error' ? (
        <p className="text-sm text-ink-secondary">Les avis sont indisponibles pour le moment.</p>
      ) : !data ? (
        <p className="text-sm text-ink-secondary">Chargement des avis…</p>
      ) : (
        <div className="flex flex-col gap-3.5">
          {data.data.map((r) => (
            <article key={r.id} className="rounded-2xl border border-line bg-surface p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-semibold text-ink">{r.author}</span>
                <span className="inline-flex items-center gap-2 text-xs text-ink-secondary">
                  <Stars value={r.rating} /> {day(r.created_at)}
                </span>
              </div>
              {r.comment ? <p className="mt-2 text-[15px] leading-relaxed text-ink">{r.comment}</p> : null}
              {r.host_reply ? (
                <div className="mt-3 rounded-lg bg-linen p-3 text-sm text-ink-secondary">
                  <span className="mb-1 inline-flex items-center gap-1.5 font-semibold text-ink">
                    <MessageSquareReply size={14} aria-hidden="true" /> Réponse de l’établissement
                  </span>
                  <p>{r.host_reply}</p>
                </div>
              ) : null}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
