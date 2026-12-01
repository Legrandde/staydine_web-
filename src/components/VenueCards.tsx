import { Check, Heart, MapPin } from 'lucide-react';
import type { ReactNode } from 'react';
import { cx, formatFCFA, memberPrice } from '../lib/utils';
import type { Hotel, Restaurant } from '../types';
import { Button, IconButton, RatingBadge, SlotButton } from './ui';

/* --------------------------- Card building blocks --------------------------- */

export function CardShell({ children }: { children: ReactNode }) {
  return (
    <article className="flex flex-col overflow-hidden rounded-xl border border-line bg-surface transition-colors hover:border-line-strong">
      {children}
    </article>
  );
}

export function CardBody({ children }: { children: ReactNode }) {
  return <div className="flex flex-1 flex-col gap-1 px-4 pt-3.5 pb-4">{children}</div>;
}

export function CardTitle({ onClick, className, children }: { onClick?: () => void; className?: string; children: ReactNode }) {
  return (
    <h3 className={cx('text-base font-bold text-ink', onClick && 'cursor-pointer', className)} onClick={onClick}>
      {children}
    </h3>
  );
}

export function CardMeta({ children }: { children: ReactNode }) {
  return <div className="flex items-center gap-[5px] text-[13px] text-ink-secondary">{children}</div>;
}

export function CardFooter({ children }: { children: ReactNode }) {
  return (
    <div className="mt-auto flex items-center justify-between gap-2.5 border-t border-line-subtle pt-3">
      {children}
    </div>
  );
}

export function PriceStrike({ children }: { children: ReactNode }) {
  return <span className="mr-1.5 text-xs text-ink-muted line-through">{children}</span>;
}

export function PriceValue({ unit, className, children }: { unit?: string; className?: string; children: ReactNode }) {
  return (
    <div className={cx('text-base font-extrabold text-ink', className)}>
      {children} {unit ? <span className="text-xs font-normal text-ink-secondary">{unit}</span> : null}
    </div>
  );
}

export function FavoriteHeart({ active, size = 15 }: { active: boolean; size?: number }) {
  return <Heart size={size} className={active ? 'fill-espresso' : 'fill-none'} />;
}

function CardImage({
  src,
  alt,
  isFavorite,
  onOpen,
  onToggleFavorite,
}: {
  src: string;
  alt: string;
  isFavorite: boolean;
  onOpen: () => void;
  onToggleFavorite: () => void;
}) {
  return (
    <div className="relative h-[204px] cursor-pointer bg-canvas" onClick={onOpen}>
      <img src={src} alt={alt} className="size-full object-cover" />
      <IconButton
        className="absolute top-2.5 right-2.5"
        aria-label="Favori"
        onClick={(e) => {
          e.stopPropagation();
          onToggleFavorite();
        }}
      >
        <FavoriteHeart active={isFavorite} />
      </IconButton>
    </div>
  );
}

/* ------------------------------- Venue cards -------------------------------- */

export function HotelCard({
  hotel,
  isFavorite,
  showPerks,
  cta = 'Réserver',
  onOpen,
  onToggleFavorite,
}: {
  hotel: Hotel;
  isFavorite: boolean;
  showPerks?: boolean;
  cta?: string;
  onOpen: (hotel: Hotel) => void;
  onToggleFavorite: (id: string) => void;
}) {
  const open = () => onOpen(hotel);
  return (
    <CardShell>
      <CardImage
        src={hotel.image}
        alt={hotel.name}
        isFavorite={isFavorite}
        onOpen={open}
        onToggleFavorite={() => onToggleFavorite(hotel.id)}
      />
      <CardBody>
        <CardTitle onClick={open}>{hotel.name}</CardTitle>
        <CardMeta>
          <MapPin size={13} /> {hotel.neighborhood}, {hotel.city}
        </CardMeta>
        <RatingBadge rating={hotel.rating} count={hotel.reviewCount} />
        {showPerks ? (
          <div className="mt-1.5 flex flex-wrap gap-2 text-xs font-semibold text-success">
            <span className="inline-flex items-center gap-[3px]">
              <Check size={13} /> Annulation gratuite
            </span>
            <span className="inline-flex items-center gap-[3px]">
              <Check size={13} /> Pass QR
            </span>
          </div>
        ) : null}
        <CardFooter>
          <div>
            <PriceStrike>{formatFCFA(hotel.pricePerNight)}</PriceStrike>
            <PriceValue unit="/ nuit">{formatFCFA(memberPrice(hotel.pricePerNight))}</PriceValue>
          </div>
          <Button variant="secondary" onClick={open}>
            {cta}
          </Button>
        </CardFooter>
      </CardBody>
    </CardShell>
  );
}

export function RestaurantCard({
  restaurant,
  isFavorite,
  onOpen,
  onToggleFavorite,
}: {
  restaurant: Restaurant;
  isFavorite: boolean;
  onOpen: (rest: Restaurant, slot?: string) => void;
  onToggleFavorite: (id: string) => void;
}) {
  return (
    <CardShell>
      <CardImage
        src={restaurant.image}
        alt={restaurant.name}
        isFavorite={isFavorite}
        onOpen={() => onOpen(restaurant)}
        onToggleFavorite={() => onToggleFavorite(restaurant.id)}
      />
      <CardBody>
        <CardTitle onClick={() => onOpen(restaurant)}>{restaurant.name}</CardTitle>
        <CardMeta>
          <MapPin size={13} /> {restaurant.neighborhood}, {restaurant.city} · {restaurant.cuisineType}
        </CardMeta>
        <RatingBadge rating={restaurant.rating} count={restaurant.reviewCount} />
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {restaurant.availableSlots.slice(0, 4).map((slot, idx) => (
            <SlotButton key={slot} active={idx === 0} onClick={() => onOpen(restaurant, slot)}>
              {slot}
            </SlotButton>
          ))}
        </div>
      </CardBody>
    </CardShell>
  );
}
