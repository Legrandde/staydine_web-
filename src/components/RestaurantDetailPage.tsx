import { Check, ChevronDown, ChevronUp, Compass, MapPin, Minus, Plus, Users } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { bookTable, BookingError } from '../api/bookings';
import { fetchRestaurantDetail, toApiId } from '../api/client';
import { cx, formatFCFA, todayISO } from '../lib/utils';
import type { MenuItem, Reservation, Restaurant, RestaurantTable, ReviewDraft, TableOption } from '../types';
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
import { VirtualTourModal, type VirtualTourScene } from './VirtualTourModal';

/** Real GuestHub menu & tables when available, demo fallback otherwise. */
function useRestaurantRemote(restaurant: Restaurant): {
  menu: MenuItem[];
  tables: TableOption[];
} {
  const [remote, setRemote] = useState<{
    id: string;
    menu: MenuItem[];
    tables: RestaurantTable[];
  } | null>(null);
  const apiId = toApiId(restaurant.id);

  useEffect(() => {
    if (!apiId) return;
    let active = true;
    fetchRestaurantDetail(apiId, restaurant.image)
      .then((d) => active && setRemote({ id: String(apiId), menu: d.menu, tables: d.tables }))
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [apiId, restaurant.image]);

  const fallbackTables: TableOption[] = restaurant.tables?.length
    ? restaurant.tables
    : [
        {
          id: `${restaurant.id}-t1`,
          name: 'Table Salle Principale',
          zone: 'Salle climatisée',
          capacity: 4,
          description: 'Table confortable dans la salle principale du restaurant.',
          image: restaurant.image,
          features: ['Climatisé', 'Service à table'],
        },
      ];

  const tables: TableOption[] =
    remote?.id === restaurant.id && remote.tables.length > 0
      ? remote.tables.map((st, idx) => {
          const tpl = fallbackTables[idx % fallbackTables.length];
          return {
            ...tpl,
            id: String(st.id),
            serverId: st.id,
            name: `${tpl.name} (Table n° ${st.table_number})`,
            capacity: st.capacity || tpl.capacity,
          };
        })
      : fallbackTables;

  return {
    menu: remote?.id === restaurant.id && remote.menu.length ? remote.menu : restaurant.menu,
    tables,
  };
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
  const { menu, tables } = useRestaurantRemote(restaurant);
  const [selectedTableId, setSelectedTableId] = useState<string | null>(null);
  const [expandedTableId, setExpandedTableId] = useState<string | null>(null);
  const [tourKey, setTourKey] = useState<string | null>(null);

  const [date, setDate] = useState(todayISO);
  const [time, setTime] = useState(presetTime || restaurant.availableSlots[0] || '20:00');
  const [guests, setGuests] = useState(2);
  const [cart, setCart] = useState<Record<string, number>>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [needsAuth, setNeedsAuth] = useState(false);

  const selectedTable = tables.find((t) => t.id === selectedTableId) ?? tables[0];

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
        tableName: selectedTable ? `${selectedTable.name} (${selectedTable.zone})` : undefined,
        preOrderItems: chosenItems.length ? chosenItems : undefined,
        specialRequests: selectedTable ? `${selectedTable.name} (${selectedTable.zone})` : undefined,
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
      <div className="mb-3">
        <div className="text-[11px] text-ink-muted">Table sélectionnée</div>
        <div className="text-base font-bold text-ink">{selectedTable?.name ?? 'Table au choix'}</div>
        {selectedTable ? (
          <div className="text-xs text-ink-secondary">
            {selectedTable.zone}, jusqu’à {selectedTable.capacity} pers.
          </div>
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
      isFavorite={isFavorite}
      onBack={onBack}
      onToggleFavorite={() => onToggleFavorite(restaurant.id)}
      sidebar={sidebar}
    >
      <DetailBlock title="À propos du restaurant">
        <p className="text-[15px] leading-[1.65] text-ink-secondary">{restaurant.description}</p>
      </DetailBlock>

      {/* Visual Selectable Restaurant Tables + Details + 360 Tour */}
      <DetailBlock title="Choisissez votre table">
        <p className="mt-0.5 mb-3.5 text-sm text-ink-secondary">
          Explorez nos espaces, consultez les détails de chaque table ou lancez une visite virtuelle 360°.
        </p>
        <div className="flex flex-col gap-4">
          {tables.map((t) => {
            const isSelected = t.id === selectedTable?.id;
            const isExpanded = expandedTableId === t.id;
            return (
              <div
                key={t.id}
                className={cx(
                  'overflow-hidden rounded-xl transition-colors',
                  isSelected
                    ? 'border-2 border-espresso bg-linen/60'
                    : 'border border-line bg-surface hover:border-line-strong'
                )}
              >
                <div className="flex flex-col sm:flex-row">
                  <div className="relative h-[165px] shrink-0 bg-canvas sm:h-auto sm:w-[205px]">
                    <img src={t.image} alt={t.name} className="size-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setTourKey(`table:${restaurant.id}:${t.id}`)}
                      className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1.5 rounded-md bg-espresso/90 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-espresso"
                    >
                      <Compass size={13} /> Visite 360°
                    </button>
                  </div>

                  <div className="flex flex-1 flex-col justify-between gap-3 p-4">
                    <div>
                      <h3 className="text-base font-bold text-ink">{t.name}</h3>
                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-secondary">
                        <span className="inline-flex items-center gap-1">
                          <MapPin size={12} /> {t.zone}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Users size={12} /> Jusqu’à {t.capacity} couverts
                        </span>
                      </div>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {t.features.map((f) => (
                          <span
                            key={f}
                            className="rounded-md bg-canvas px-2 py-0.5 text-[11px] font-semibold text-ink-secondary"
                          >
                            {f}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line-subtle pt-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <Button
                          variant="linen"
                          size="xs"
                          onClick={() => setExpandedTableId(isExpanded ? null : t.id)}
                        >
                          {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                          {isExpanded ? 'Masquer les détails' : 'Voir les détails'}
                        </Button>
                        <Button
                          variant="ghost"
                          size="xs"
                          onClick={() => setTourKey(`table:${restaurant.id}:${t.id}`)}
                        >
                          <Compass size={14} /> 360°
                        </Button>
                      </div>

                      <Button
                        variant={isSelected ? 'secondary' : 'primary'}
                        size="xs"
                        onClick={() => {
                          setSelectedTableId(t.id);
                          if (guests > t.capacity) setGuests(t.capacity);
                        }}
                      >
                        {isSelected ? (
                          <>
                            <Check size={14} /> Sélectionnée
                          </>
                        ) : (
                          'Choisir cette table'
                        )}
                      </Button>
                    </div>
                  </div>
                </div>

                {isExpanded ? (
                  <div className="border-t border-line bg-surface p-4">
                    <p className="text-sm leading-relaxed text-ink-secondary">{t.description}</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {t.features.map((f) => (
                        <span
                          key={f}
                          className="inline-flex items-center gap-1 rounded-md bg-linen px-2.5 py-1 text-xs font-semibold text-ink"
                        >
                          <Check size={12} className="text-success" /> {f}
                        </span>
                      ))}
                      <span className="inline-flex items-center gap-1 rounded-md bg-success-soft px-2.5 py-1 text-xs font-semibold text-success">
                        <Check size={12} /> Réservation gratuite
                      </span>
                    </div>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </DetailBlock>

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
                  'flex items-center justify-between gap-3.5 rounded-xl border bg-surface p-3 transition-colors',
                  qty > 0 ? 'border-espresso bg-linen/50' : 'border-line'
                )}
              >
                <img
                  src={item.image}
                  alt={item.name}
                  className="size-16 shrink-0 rounded-lg object-cover sm:size-[72px]"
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

      <ReviewsBlock
        title={`Avis (${restaurant.reviewCount})`}
        reviews={restaurant.reviews}
        placeholder="Laisser un avis..."
        defaultAuthor={defaultAuthor}
        onSubmit={(draft) => onAddReview(restaurant.id, draft)}
      />

      {tourKey ? (
        <VirtualTourModal
          title={restaurant.name}
          initialKey={tourKey}
          scenes={tables.map(
            (t): VirtualTourScene => ({
              key: `table:${restaurant.id}:${t.id}`,
              label: t.name,
              image: t.image,
              embedUrl: t.virtualTourUrl,
            })
          )}
          onClose={() => setTourKey(null)}
        />
      ) : null}
    </DetailPageFrame>
  );
}
