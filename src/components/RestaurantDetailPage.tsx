import { Minus, Plus } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { bookTable, BookingError } from '../api/bookings';
import { fetchRestaurantDetail, toApiId } from '../api/client';
import { formatFCFA, todayISO } from '../lib/utils';
import type { MenuItem, Reservation, Restaurant, ReviewDraft } from '../types';
import { Button, Field, IconButton, Input, SlotButton } from './ui';
import {
  BookingFeedback,
  BookingHint,
  DetailBlock,
  DetailPageFrame,
  PriceBox,
  PriceLine,
  ReviewsBlock,
} from './VenueDetail';

/** Real GuestHub menu (server ids) when available, demo menu otherwise. */
function useMenu(restaurant: Restaurant): MenuItem[] {
  const [remoteMenu, setRemoteMenu] = useState<{ id: string; items: MenuItem[] } | null>(null);
  const apiId = toApiId(restaurant.id);

  useEffect(() => {
    if (!apiId) return;
    let active = true;
    fetchRestaurantDetail(apiId, restaurant.image)
      .then((d) => active && setRemoteMenu({ id: String(apiId), items: d.menu }))
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [apiId, restaurant.image]);

  return remoteMenu?.id === restaurant.id ? remoteMenu.items : restaurant.menu;
}

export function RestaurantDetailPage({
  restaurant,
  presetTime,
  isFavorite,
  defaultAuthor,
  onBack,
  onToggleFavorite,
  onBooked,
  onAddReview,
  onRequireAuth,
}: {
  restaurant: Restaurant;
  presetTime?: string;
  isFavorite: boolean;
  defaultAuthor?: string;
  onBack: () => void;
  onToggleFavorite: (id: string) => void;
  onBooked: (res: Reservation) => void;
  onAddReview: (restaurantId: string, review: ReviewDraft) => void;
  onRequireAuth: () => void;
}) {
  const menu = useMenu(restaurant);
  const [date, setDate] = useState(todayISO);
  const [time, setTime] = useState(presetTime || restaurant.availableSlots[0] || '20:00');
  const [guests, setGuests] = useState(2);
  const [cart, setCart] = useState<Record<string, number>>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [needsAuth, setNeedsAuth] = useState(false);

  const preOrderTotal = useMemo(
    () => menu.reduce((sum, item) => sum + (cart[item.id] ?? 0) * item.price, 0),
    [cart, menu]
  );
  const preOrderCount = menu.reduce((sum, item) => sum + (cart[item.id] ?? 0), 0);

  const updateCart = (id: string, delta: number) =>
    setCart((prev) => ({ ...prev, [id]: Math.max(0, (prev[id] ?? 0) + delta) }));

  const handleBook = async () => {
    setSubmitting(true);
    setError('');
    setNeedsAuth(false);
    try {
      const result = await bookTable({
        restaurantId: restaurant.id,
        date,
        time,
        guests,
        items: menu.map((item) => ({ menuItemId: item.id, quantity: cart[item.id] ?? 0 })),
      });
      onBooked({
        id: `rst-${result.id}`,
        serverId: result.id,
        code: result.bookingCode,
        kind: 'restaurant',
        venueId: restaurant.id,
        venueName: restaurant.name,
        venueCity: `${restaurant.neighborhood}, ${restaurant.city}`,
        venueImage: restaurant.image,
        dateLabel: date,
        timeOrNights: time,
        guests,
        totalPrice: result.totalPrice,
        notice: result.notice,
        status: 'upcoming',
        createdAt: new Date().toISOString(),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Réservation impossible.');
      setNeedsAuth(err instanceof BookingError && err.needsAuth);
    } finally {
      setSubmitting(false);
    }
  };

  const sidebar = (
    <>
      <div className="mb-3.5 text-[17px] font-bold">Réserver une table</div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field label="Date">
          <Input type="date" min={todayISO()} value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
        <Field label="Couverts">
          <Input
            type="number"
            min={1}
            max={12}
            value={guests}
            onChange={(e) => setGuests(Math.max(1, Number(e.target.value)))}
          />
        </Field>
      </div>

      <Field label="Horaire disponible" group>
        <div className="mt-0.5 flex flex-wrap gap-1.5">
          {restaurant.availableSlots.map((slot) => (
            <SlotButton key={slot} active={time === slot} onClick={() => setTime(slot)}>
              {slot}
            </SlotButton>
          ))}
        </div>
      </Field>

      {preOrderCount > 0 ? (
        <PriceBox>
          <PriceLine>
            <span>
              Pré-commande ({preOrderCount} plat{preOrderCount > 1 ? 's' : ''})
            </span>
            <span>{formatFCFA(preOrderTotal)}</span>
          </PriceLine>
          <PriceLine total>
            <span>Total pré-commande estimé</span>
            <span>{formatFCFA(preOrderTotal)}</span>
          </PriceLine>
        </PriceBox>
      ) : null}

      <BookingFeedback error={error} needsAuth={needsAuth} onLogin={onRequireAuth} />

      <Button size="lg" block onClick={handleBook} disabled={submitting}>
        {submitting
          ? 'Confirmation...'
          : preOrderTotal > 0
            ? `Réserver ${time} + pré-commande`
            : `Confirmer la table · ${time}`}
      </Button>
      <BookingHint>Pass QR immédiat · Aucun frais de réservation</BookingHint>
    </>
  );

  return (
    <DetailPageFrame
      section="Restaurants"
      backLabel="Retour aux restaurants"
      name={restaurant.name}
      location={`${restaurant.address}, ${restaurant.neighborhood}, ${restaurant.city} · ${restaurant.cuisineType}`}
      rating={restaurant.rating}
      reviewCount={restaurant.reviewCount}
      image={restaurant.image}
      isFavorite={isFavorite}
      onBack={onBack}
      onToggleFavorite={() => onToggleFavorite(restaurant.id)}
      sidebar={sidebar}
    >
      <DetailBlock title="À propos du restaurant">
        <p className="text-[15px] leading-[1.65] text-ink-secondary">{restaurant.description}</p>
      </DetailBlock>

      <DetailBlock title="La carte · Pré-commande (optionnel)">
        <p className="mt-0.5 mb-3.5 text-sm text-ink-secondary">
          {menu.length
            ? 'Ajoutez vos plats à l’avance pour être servi dès votre arrivée à table.'
            : 'La carte de ce restaurant n’est pas encore disponible en ligne.'}
        </p>
        <div className="flex flex-col gap-2.5">
          {menu.map((item) => {
            const qty = cart[item.id] ?? 0;
            return (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3.5 rounded-lg border border-line bg-surface px-4 py-3.5"
              >
                <div className="flex-1">
                  <div className="text-[15px] font-bold">{item.name}</div>
                  <div className="mt-0.5 text-[13px] text-ink-secondary">{item.description}</div>
                  <div className="mt-1 text-sm font-bold">{formatFCFA(item.price)}</div>
                </div>
                <div className="flex items-center gap-2">
                  {qty > 0 ? (
                    <>
                      <IconButton
                        small
                        tone="linen"
                        aria-label={`Retirer ${item.name}`}
                        onClick={() => updateCart(item.id, -1)}
                      >
                        <Minus size={14} />
                      </IconButton>
                      <span className="min-w-4 text-center text-sm font-bold">{qty}</span>
                    </>
                  ) : null}
                  <IconButton
                    small
                    tone="espresso"
                    aria-label={`Ajouter ${item.name}`}
                    onClick={() => updateCart(item.id, 1)}
                  >
                    <Plus size={14} />
                  </IconButton>
                </div>
              </div>
            );
          })}
        </div>
      </DetailBlock>

      <ReviewsBlock
        title={`Avis (${restaurant.reviewCount})`}
        reviews={restaurant.reviews}
        placeholder="Laisser un avis..."
        defaultAuthor={defaultAuthor}
        onSubmit={(draft) => onAddReview(restaurant.id, draft)}
      />
    </DetailPageFrame>
  );
}
