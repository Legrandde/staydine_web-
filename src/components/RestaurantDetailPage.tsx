import { Check, Minus, Plus, Users } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { bookTable, BookingError } from '../api/bookings';
import { fetchRestaurantDetail, toApiId } from '../api/client';
import { cx, formatFCFA, todayISO } from '../lib/utils';
import type { MenuItem, Reservation, Restaurant, RestaurantTable, TableOption } from '../types';
import type { ApiOpening } from '../shared/apiContract';
import { slotsForDate } from '../lib/slots';
import { Button, Field, IconButton, Input, SlotButton } from './ui';
import {
  BookingFeedback,
  BookingHint,
  DetailBlock,
  DetailPageFrame,
  PriceBox,
  PriceLine,
} from './VenueDetail';
import { VerifiedReviews } from '../features/reviews/VerifiedReviews';
import { favKey } from '../hooks/useFavorites';
import { ContactVenueButton } from '../features/messages/ContactVenueButton';

/** Opening hours, tables and menu from GuestHub (the list endpoint carries the menu only). */
function useRestaurantRemote(restaurant: Restaurant): {
  menu: MenuItem[];
  tables: TableOption[];
  opening: ApiOpening[] | null;
} {
  const [remote, setRemote] = useState<{
    id: string;
    opening: ApiOpening[];
    menu: MenuItem[];
    tables: RestaurantTable[];
  } | null>(null);
  const apiId = toApiId(restaurant.id);

  useEffect(() => {
    if (!apiId) return;
    let active = true;
    fetchRestaurantDetail(apiId, restaurant.image)
      .then((d) => active && setRemote({ id: String(apiId), ...d }))
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [apiId, restaurant.image]);

  const current = remote?.id === restaurant.id ? remote : null;
  return {
    menu: current?.menu.length ? current.menu : restaurant.menu,
    tables: (current?.tables ?? []).map((t) => ({
      id: String(t.id),
      serverId: t.id,
      name: `Table n° ${t.table_number}`,
      capacity: t.capacity,
    })),
    opening: current ? current.opening : null,
  };
}

export function RestaurantDetailPage({
  restaurant,
  presetTime,
  isFavorite,
  onBack,
  onToggleFavorite,
  onBooked,
  onRequireAuth,
}: {
  restaurant: Restaurant;
  presetTime?: string;
  isFavorite: boolean;
  onBack: () => void;
  onToggleFavorite: (id: string) => void;
  onBooked: (res: Reservation) => void;
  onRequireAuth: (mode?: 'login' | 'register') => void;
}) {
  const { menu, tables, opening } = useRestaurantRemote(restaurant);
  const [selectedTableId, setSelectedTableId] = useState<string | null>(null);

  const [date, setDate] = useState(todayISO);
  const [time, setTime] = useState(presetTime || '');
  const slots = useMemo(() => (opening ? slotsForDate(opening, date) : restaurant.availableSlots), [opening, date, restaurant.availableSlots]);
  // Hours known but no time left that day: closed (or fully past) for this date.
  const closedThatDay = opening !== null && opening.length > 0 && slots.length === 0;
  const [guests, setGuests] = useState(2);
  const [cart, setCart] = useState<Record<string, number>>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [needsAuth, setNeedsAuth] = useState(false);
  const [needsEmail, setNeedsEmail] = useState(false);

  // No table chosen: the restaurant seats the party (C4).
  const selectedTable = tables.find((t) => t.id === selectedTableId);

  const preOrderTotal = useMemo(
    () => menu.reduce((sum, item) => sum + (cart[item.id] ?? 0) * item.price, 0),
    [cart, menu]
  );
  const preOrderCount = menu.reduce((sum, item) => sum + (cart[item.id] ?? 0), 0);

  const updateCart = (id: string, delta: number) =>
    setCart((prev) => ({ ...prev, [id]: Math.max(0, (prev[id] ?? 0) + delta) }));

  const handleBook = async () => {
    if (!time) {
      setError('Choisissez un horaire.');
      return;
    }
    setSubmitting(true);
    setError('');
    setNeedsAuth(false);
    setNeedsEmail(false);
    try {
      const result = await bookTable({
        restaurantId: restaurant.id,
        date,
        time,
        guests,
        preferredTableId: selectedTable?.serverId,
        items: menu.map((item) => ({ menuItemId: item.id, quantity: cart[item.id] ?? 0 })),
      });
      const chosenItems = menu
        .filter((item) => (cart[item.id] ?? 0) > 0)
        .map((item) => ({
          id: item.id,
          name: item.name,
          quantity: cart[item.id] ?? 0,
          price: item.price,
        }));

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
        totalPrice: result.totalPrice ?? (preOrderTotal > 0 ? preOrderTotal : undefined),
        // The server may seat the party elsewhere when the preferred table is taken (C4).
        tableName:
          selectedTable && result.tableId === selectedTable.serverId
            ? selectedTable.name
            : result.tableNumber != null
              ? `Table ${result.tableNumber}`
              : undefined,
        preOrderItems: chosenItems.length ? chosenItems : undefined,
        notice: result.notice,
        status: 'upcoming',
        createdAt: new Date().toISOString(),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Réservation impossible.');
      setNeedsAuth(err instanceof BookingError && err.needsAuth);
      setNeedsEmail(err instanceof BookingError && err.needsEmailVerification);
    } finally {
      setSubmitting(false);
    }
  };

  const sidebar = (
    <>
      <div className="mb-3">
        <div className="text-[11px] text-ink-muted">Table sélectionnée</div>
        <div className="text-base font-bold text-ink">{selectedTable?.name ?? 'Attribuée par le restaurant'}</div>
        {selectedTable ? (
          <div className="text-xs text-ink-secondary">Jusqu’à {selectedTable.capacity} pers.</div>
        ) : null}
      </div>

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

      {slots.length ? (
        <Field label="Horaire disponible" group>
          <div className="mt-0.5 flex flex-wrap gap-1.5">
            {slots.map((slot) => (
              <SlotButton key={slot} active={time === slot} onClick={() => setTime(slot)}>
                {slot}
              </SlotButton>
            ))}
          </div>
        </Field>
      ) : closedThatDay ? (
        <p className="mb-3 text-sm text-ink-secondary">Plus de créneau ce jour-là, choisissez une autre date.</p>
      ) : (
        <Field label="Horaire">
          <Input type="time" value={time} onChange={(e) => setTime(e.target.value)} />
        </Field>
      )}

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

      <BookingFeedback
        error={error}
        needsAuth={needsAuth}
        needsEmailVerification={needsEmail}
        onLogin={onRequireAuth}
        onDismiss={() => {
          setError('');
          setNeedsAuth(false);
        }}
      />

      <Button size="lg" block onClick={handleBook} disabled={submitting || !time || closedThatDay}>
        {submitting
          ? 'Confirmation...'
          : !time
            ? 'Choisissez un horaire'
            : preOrderTotal > 0
              ? `Réserver ${time} + pré-commande`
              : `Confirmer la table, ${time}`}
      </Button>
      <BookingHint>Pass QR immédiat, Aucun frais de réservation</BookingHint>
    </>
  );

  return (
    <DetailPageFrame
      section="Restaurants"
      backLabel="Retour aux restaurants"
      name={restaurant.name}
      location={`${restaurant.address}, ${restaurant.neighborhood}, ${restaurant.city}, ${restaurant.cuisineType}`}
      rating={restaurant.rating}
      reviewCount={restaurant.reviewCount}
      image={restaurant.image}
      gallery={menu.map((m) => m.image)}
      isFavorite={isFavorite}
      onBack={onBack}
      onToggleFavorite={() => onToggleFavorite(favKey('restaurant', restaurant.id))}
      actions={<ContactVenueButton type="restaurant" id={restaurant.id} name={restaurant.name} phone={restaurant.phone} />}
      sidebar={sidebar}
    >
      <DetailBlock title="À propos du restaurant">
        <p className="text-[15px] leading-[1.65] text-ink-secondary">{restaurant.description}</p>
      </DetailBlock>

      {tables.length ? (
        <DetailBlock title="Choisissez votre table (facultatif)">
          <p className="mt-0.5 mb-3.5 text-sm text-ink-secondary">
            Sans choix de votre part, le restaurant vous attribue une table. S’il n’est plus libre, vous serez placé à une autre table.
          </p>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {tables.map((t) => {
              const isSelected = t.id === selectedTable?.id;
              const tooSmall = guests > t.capacity;
              return (
                <button
                  key={t.id}
                  type="button"
                  disabled={tooSmall}
                  onClick={() => setSelectedTableId(isSelected ? null : t.id)}
                  className={cx(
                    'flex items-center justify-between gap-3 rounded p-3.5 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-50',
                    isSelected ? 'border-2 border-espresso bg-linen/60' : 'border border-line bg-surface hover:border-line-strong'
                  )}
                >
                  <span>
                    <span className="block text-[15px] font-bold text-ink">{t.name}</span>
                    <span className="mt-0.5 inline-flex items-center gap-1 text-xs text-ink-secondary">
                      <Users size={12} /> Jusqu’à {t.capacity} couverts
                    </span>
                  </span>
                  {isSelected ? <Check size={16} className="text-espresso" /> : null}
                </button>
              );
            })}
          </div>
        </DetailBlock>
      ) : null}

      <DetailBlock title="Choisissez votre menu (inclus dans votre QR code)">
        <p className="mt-0.5 mb-3.5 text-sm text-ink-secondary">
          {menu.length
            ? 'Sélectionnez vos plats maintenant : le serveur scannera votre QR code sur votre téléphone pour retrouver immédiatement votre table et votre commande.'
            : 'La carte de ce restaurant n’est pas encore disponible en ligne.'}
        </p>
        <div className="flex flex-col gap-3">
          {menu.map((item) => {
            const qty = cart[item.id] ?? 0;
            return (
              <div
                key={item.id}
                className={cx(
                  'flex items-center justify-between gap-3.5 rounded border bg-surface p-3 transition-colors',
                  qty > 0 ? 'border-espresso bg-linen/50' : 'border-line'
                )}
              >
                <img
                  src={item.image}
                  alt={item.name}
                  className="size-16 shrink-0 rounded object-cover sm:size-[72px]"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[15px] font-bold text-ink">{item.name}</span>
                    <span className="rounded bg-canvas px-1.5 py-0.5 text-[10px] font-semibold text-ink-secondary">
                      {item.category}
                    </span>
                  </div>
                  <div className="mt-0.5 text-[13px] text-ink-secondary">{item.description}</div>
                  <div className="mt-1 text-sm font-bold text-ink">{formatFCFA(item.price)}</div>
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

      <VerifiedReviews kind="restaurant" venueId={restaurant.id} title="Avis des clients" />

    </DetailPageFrame>
  );
}
