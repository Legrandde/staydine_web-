import { ArrowLeft, MapPin, Star, XCircle } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import type { ReviewDraft, ReviewItem } from '../types';
import { Alert, Button, Input, RatingBadge, Select } from './ui';
import { CardMeta, FavoriteHeart } from './VenueCards';

/** Shared page frame for hotel & restaurant detail pages (Booking.com 2-column layout). */
export function DetailPageFrame({
  section,
  backLabel,
  name,
  location,
  rating,
  reviewCount,
  image,
  isFavorite,
  onBack,
  onToggleFavorite,
  sidebar,
  children,
}: {
  section: string;
  backLabel: string;
  name: string;
  location: ReactNode;
  rating: number;
  reviewCount: number;
  image: string;
  isFavorite: boolean;
  onBack: () => void;
  onToggleFavorite: () => void;
  sidebar: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="pt-[22px]">
      <div className="mb-[18px] flex flex-wrap items-center justify-between gap-3">
        <Button variant="linen" onClick={onBack}>
          <ArrowLeft size={15} /> {backLabel}
        </Button>
        <div className="text-[13px] text-ink-secondary">
          Accueil / {section} / <strong>{name}</strong>
        </div>
      </div>

      <div className="mb-[18px] flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[clamp(24px,3vw,32px)] leading-[1.15] font-extrabold tracking-[-0.025em]">{name}</h1>
          <div className="mt-1">
            <CardMeta>
              <MapPin size={14} /> {location}
            </CardMeta>
          </div>
          <RatingBadge className="mt-2" rating={rating} count={reviewCount} suffix="avis vérifiés" />
        </div>
        <Button variant="linen" onClick={onToggleFavorite}>
          <FavoriteHeart active={isFavorite} />
          {isFavorite ? 'Enregistré' : 'Enregistrer'}
        </Button>
      </div>

      <div className="mb-7 h-[250px] overflow-hidden rounded-2xl bg-canvas lg:h-[380px]">
        <img src={image} alt={name} className="size-full object-cover" />
      </div>

      <div className="grid grid-cols-1 items-start gap-7 lg:grid-cols-[1.45fr_0.85fr]">
        <div className="flex flex-col gap-7">{children}</div>
        <aside className="lg:sticky lg:top-[126px]">
          <div className="rounded-2xl border border-line-strong bg-surface p-[22px]">{sidebar}</div>
        </aside>
      </div>
    </div>
  );
}

export function DetailBlock({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-b border-line pb-6 last:border-b-0">
      <h2 className="mb-3 text-[19px] font-bold">{title}</h2>
      {children}
    </section>
  );
}

const REVIEW_AVATARS = [
  '/images/avatar-woman.jpg',
  '/images/avatar-man.jpg',
  '/images/avatar.jpg',
];

function avatarForReview(rev: ReviewItem, index: number): string {
  if (rev.avatar) return rev.avatar;
  const lower = rev.author.toLowerCase();
  if (/^(aminata|claire|fatou|khady|aissatou|mariama|ndeye)/.test(lower)) {
    return '/images/avatar-woman.jpg';
  }
  if (/^(mamadou|ousmane|ibrahima|cheikh|moussa|abdoulaye)/.test(lower)) {
    return '/images/avatar-man.jpg';
  }
  return REVIEW_AVATARS[index % REVIEW_AVATARS.length];
}

export function ReviewsBlock({
  title,
  reviews,
  placeholder,
  defaultAuthor,
  onSubmit,
}: {
  title: string;
  reviews: ReviewItem[];
  placeholder: string;
  defaultAuthor?: string;
  onSubmit: (draft: ReviewDraft) => void;
}) {
  const [comment, setComment] = useState('');
  const [rating, setRating] = useState(5);

  return (
    <DetailBlock title={title}>
      <div className="mb-4 flex gap-2">
        <div className="w-[92px] shrink-0">
          <Select aria-label="Note" value={rating} onChange={(e) => setRating(Number(e.target.value))}>
            {[5, 4, 3, 2, 1].map((n) => (
              <option key={n} value={n}>
                {n} ★
              </option>
            ))}
          </Select>
        </div>
        <Input placeholder={placeholder} value={comment} onChange={(e) => setComment(e.target.value)} />
        <Button
          variant="secondary"
          onClick={() => {
            if (comment.trim().length < 3) return;
            onSubmit({
              author: defaultAuthor || 'Voyageur Staydine',
              avatar: '/images/avatar.jpg',
              rating,
              comment: comment.trim(),
            });
            setComment('');
          }}
        >
          Publier
        </Button>
      </div>

      <div className="flex flex-col gap-3">
        {reviews.map((rev, idx) => (
          <div key={rev.id} className="rounded-xl border border-line-subtle bg-canvas p-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <img
                  src={avatarForReview(rev, idx)}
                  alt={rev.author}
                  className="size-10 shrink-0 rounded-full border border-line object-cover"
                />
                <div>
                  <div className="text-sm font-bold text-ink">{rev.author}</div>
                  {rev.date ? <div className="text-xs text-ink-muted">{rev.date}</div> : null}
                </div>
              </div>
              <span className="inline-flex items-center gap-1 rounded-md bg-surface px-2 py-1 text-xs font-bold text-ink">
                <Star size={13} className="fill-accent text-accent" /> {rev.rating}
              </span>
            </div>
            <p className="mt-2.5 text-sm leading-relaxed text-ink-secondary">{rev.comment}</p>
          </div>
        ))}
      </div>
    </DetailBlock>
  );
}

export function PriceBox({ children }: { children: ReactNode }) {
  return <div className="mb-4 flex flex-col gap-1.5 rounded-lg bg-linen p-3.5">{children}</div>;
}

export function PriceLine({ total, className, children }: { total?: boolean; className?: string; children: ReactNode }) {
  return (
    <div
      className={
        total
          ? 'mt-1.5 flex justify-between border-t border-line-strong pt-2 text-base font-extrabold text-ink [&>span:last-child]:-mr-1.5 [&>span:last-child]:rounded [&>span:last-child]:bg-accent-soft [&>span:last-child]:px-1.5'
          : `flex justify-between text-[13px] ${className ?? 'text-ink-secondary'}`
      }
    >
      {children}
    </div>
  );
}

/** Booking error (Laravel message) with a login shortcut when the session is missing. */
export function BookingFeedback({
  error,
  needsAuth,
  onLogin,
}: {
  error: string;
  needsAuth: boolean;
  onLogin: () => void;
}) {
  if (!error) return null;
  return (
    <Alert tone="danger" className="mb-3.5 flex-wrap">
      <XCircle size={15} className="shrink-0" />
      <span className="flex-1">{error}</span>
      {needsAuth ? (
        <Button variant="secondary" size="xs" onClick={onLogin}>
          Se connecter
        </Button>
      ) : null}
    </Alert>
  );
}

export function BookingHint({ children }: { children: ReactNode }) {
  return <p className="mt-2.5 text-center text-xs text-ink-muted">{children}</p>;
}
