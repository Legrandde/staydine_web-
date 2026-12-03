import { ArrowLeft, ChevronLeft, ChevronRight, Images, MapPin, Star, X, XCircle } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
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
  gallery,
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
  gallery?: string[];
  isFavorite: boolean;
  onBack: () => void;
  onToggleFavorite: () => void;
  sidebar: ReactNode;
  children: ReactNode;
}) {
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const allPhotos = Array.from(new Set([image, ...(gallery ?? [])].filter(Boolean)));
  const sidePhotos = [
    allPhotos[1] ?? image,
    allPhotos[2] ?? allPhotos[1] ?? image,
    allPhotos[3] ?? allPhotos[2] ?? image,
  ];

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

      {/* 1 Large Left + 3 Stacked Right Editorial Photo Mosaic */}
      <div className="mb-8 grid grid-cols-1 gap-2.5 overflow-hidden lg:h-[440px] lg:grid-cols-[3fr_1fr]">
        <div
          role="button"
          tabIndex={0}
          onClick={() => setLightboxIdx(0)}
          onKeyDown={(e) => e.key === 'Enter' && setLightboxIdx(0)}
          className="group relative h-[280px] min-h-0 cursor-pointer overflow-hidden rounded-2xl bg-canvas lg:h-full"
        >
          <img
            src={allPhotos[0]}
            alt={name}
            className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
          />
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setLightboxIdx(0);
            }}
            className="absolute bottom-3.5 left-3.5 inline-flex items-center gap-2 rounded-full bg-surface/95 px-3.5 py-2 text-xs font-bold text-ink shadow-sm transition-colors hover:bg-surface"
          >
            <Images size={14} /> Voir toutes les photos ({allPhotos.length})
          </button>
        </div>

        <div className="grid min-h-0 grid-cols-3 gap-2.5 lg:h-full lg:grid-cols-1 lg:grid-rows-3">
          {sidePhotos.map((src, i) => (
            <button
              key={`${src}-${i}`}
              type="button"
              onClick={() => setLightboxIdx(Math.min(i + 1, allPhotos.length - 1))}
              className="group relative h-[96px] min-h-0 overflow-hidden rounded-xl bg-canvas lg:h-auto"
            >
              <img
                src={src}
                alt={`${name} aperçu ${i + 2}`}
                className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
            </button>
          ))}
        </div>
      </div>

      {/* Fullscreen Lightbox Gallery */}
      {lightboxIdx !== null ? (
        <div
          className="fixed inset-0 z-100 flex items-center justify-center bg-backdrop/85 p-4"
          onClick={() => setLightboxIdx(null)}
        >
          <div
            className="relative flex w-full max-w-[920px] flex-col items-center gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              aria-label="Fermer la galerie"
              onClick={() => setLightboxIdx(null)}
              className="absolute -top-2 right-0 z-10 grid size-10 place-items-center rounded-full bg-surface text-ink hover:bg-linen"
            >
              <X size={18} />
            </button>

            <div className="relative flex w-full items-center justify-center">
              {allPhotos.length > 1 ? (
                <button
                  type="button"
                  aria-label="Photo précédente"
                  onClick={() => setLightboxIdx((lightboxIdx - 1 + allPhotos.length) % allPhotos.length)}
                  className="absolute left-2 z-10 grid size-10 place-items-center rounded-full bg-surface/90 text-ink hover:bg-surface"
                >
                  <ChevronLeft size={20} />
                </button>
              ) : null}

              <img
                src={allPhotos[lightboxIdx]}
                alt={`${name} photo ${lightboxIdx + 1}`}
                className="max-h-[74vh] w-full rounded-2xl object-contain"
              />

              {allPhotos.length > 1 ? (
                <button
                  type="button"
                  aria-label="Photo suivante"
                  onClick={() => setLightboxIdx((lightboxIdx + 1) % allPhotos.length)}
                  className="absolute right-2 z-10 grid size-10 place-items-center rounded-full bg-surface/90 text-ink hover:bg-surface"
                >
                  <ChevronRight size={20} />
                </button>
              ) : null}
            </div>

            <div className="no-scrollbar flex max-w-full gap-2 overflow-x-auto pb-1">
              {allPhotos.map((src, idx) => (
                <button
                  key={`lb-${src}-${idx}`}
                  type="button"
                  onClick={() => setLightboxIdx(idx)}
                  className={`h-14 w-20 shrink-0 overflow-hidden rounded-lg border-2 transition-opacity ${
                    idx === lightboxIdx ? 'border-white opacity-100' : 'border-transparent opacity-60 hover:opacity-100'
                  }`}
                >
                  <img src={src} alt="" className="size-full object-cover" />
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : null}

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

      <div className="flex flex-col gap-3.5">
        {reviews.map((rev, idx) => (
          <article key={rev.id} className="rounded-2xl border border-line bg-surface p-5">
            <p className="text-[15px] leading-relaxed text-ink">{rev.comment}</p>
            <div className="mt-4 flex items-center gap-3.5">
              <img
                src={avatarForReview(rev, idx)}
                alt={rev.author}
                className="size-12 shrink-0 rounded-full border border-line object-cover"
              />
              <div className="flex flex-col items-start gap-1.5">
                <div className="text-sm font-semibold text-ink">
                  {rev.author}
                  {rev.date ? `, ${rev.date}` : ''}
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-line-strong px-3 py-0.5 text-xs font-medium text-ink-secondary">
                  <Star size={12} className="fill-accent text-accent" /> {rev.rating}/5, Avis vérifié
                </span>
              </div>
            </div>
          </article>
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

/**
 * Booking error (shared API error message) with a shortcut: login when the session is missing,
 * email verification when the server refuses unverified accounts (403 requires_email_verification).
 */
export function BookingFeedback({
  error,
  needsAuth,
  needsEmailVerification = false,
  onLogin,
}: {
  error: string;
  needsAuth: boolean;
  needsEmailVerification?: boolean;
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
      {needsEmailVerification ? (
        <Link
          to="/compte/securite"
          className="rounded-full bg-espresso px-3 py-1 text-xs font-semibold text-white hover:bg-espresso-hover"
        >
          Vérifier mon email
        </Link>
      ) : null}
    </Alert>
  );
}

export function BookingHint({ children }: { children: ReactNode }) {
  return <p className="mt-2.5 text-center text-xs text-ink-muted">{children}</p>;
}
