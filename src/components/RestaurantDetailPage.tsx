import { useMemo, useState } from 'react';
import { bookTable, BookingError } from '../api/bookings';
import { isOnlineMethod, releaseCheckoutWindow, reserveCheckoutWindow } from '../api/payments';
import { allowedMethod } from '../lib/paymentPolicy';
import { PaymentGuaranteeStep } from '../features/booking/PaymentGuaranteeStep';
import { BookingNotesFields, CancellationNotice } from '../features/booking/BookingNotes';
import { formatFCFA, todayISO } from '../lib/utils';
import { guestBounds } from '../lib/areas';
import type { DiningAreaKind, OfferPaymentRule, PaymentMethod, Reservation, Restaurant } from '../types';
import { slotsForDate } from '../lib/slots';
import { Button, Field, Input, SlotButton } from './ui';
import {
  BookingFeedback,
  BookingHint,
  DetailBlock,
  DetailPageFrame,
  PriceBox,
  PriceLine,
} from './VenueDetail';
import { AreaPicker, AreasInfo } from './AreaPicker';
import { GuestsStepper } from './GuestsStepper';
import { VerifiedReviews } from '../features/reviews/VerifiedReviews';
import { favKey } from '../hooks/useFavorites';
import { ContactVenueButton } from '../features/messages/ContactVenueButton';
import { useRestaurantRemote } from '../features/booking/useRestaurantRemote';
import { TablePicker } from '../features/booking/TablePicker';
import { PreOrderMenu } from '../features/booking/PreOrderMenu';
import { useFullTimes } from '../features/booking/useFullTimes';

export function RestaurantDetailPage({
  restaurant,
  presetTime,
  presetDate,
  presetGuests,
  isFavorite,
  onBack,
  onToggleFavorite,
  onBooked,
  onRequireAuth,
}: {
  restaurant: Restaurant;
  presetTime?: string;
  /** From a search: same day and party as the list the guest came from. */
  presetDate?: string;
  presetGuests?: number;
  isFavorite: boolean;
  onBack: () => void;
  onToggleFavorite: (id: string) => void;
  onBooked: (res: Reservation) => void;
  onRequireAuth: (mode?: 'login' | 'register') => void;
}) {
  const { menu, tables, areas, opening } = useRestaurantRemote(restaurant);
  const [selectedTableId, setSelectedTableId] = useState<string | null>(null);
  const [areaChoice, setAreaChoice] = useState<DiningAreaKind>('main');
  // Default: the main room (or the only area the restaurant has).
  const area = areas.find((a) => a.area === areaChoice) ?? areas.find((a) => a.area === 'main') ?? areas[0];
  const areaTables = area ? tables.filter((t) => t.area === area.area) : tables;
  const supplement = area?.supplement ?? 0;

  const [date, setDate] = useState(() => (presetDate && presetDate >= todayISO() ? presetDate : todayISO()));
  const [time, setTime] = useState(presetTime || '');
  const slots = useMemo(() => (opening ? slotsForDate(opening, date) : restaurant.availableSlots), [opening, date, restaurant.availableSlots]);
  // Hours known but no time left that day: closed (or fully past) for this date.
  const closedThatDay = opening !== null && opening.length > 0 && slots.length === 0;
  const [guests, setGuests] = useState(presetGuests ?? 2);
  // The party size always fits the chosen area (its minimum party up to its largest table).
  const bounds = guestBounds(area);
  const partySize = Math.min(bounds.max, Math.max(bounds.min, guests));
  // Times with no table left for this party (server rule, same as the booking).
  const fullTimes = useFullTimes(restaurant.id, date, partySize, area?.area);
  const timeFull = Boolean(time && fullTimes?.has(time));
  const [cart, setCart] = useState<Record<string, number>>({});
  // Payment rule of the chosen area (none sent by GuestHub: paid on site, as before).
  const rule: OfferPaymentRule = { policy: area?.paymentPolicy ?? 'on_site', depositPerGuest: area?.depositPerGuest };
  const [paymentChoice, setPayment] = useState<PaymentMethod>('on_site');
  const [specialRequests, setSpecialRequests] = useState('');
  const payment = allowedMethod(rule.policy, paymentChoice);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [needsAuth, setNeedsAuth] = useState(false);
  const [needsEmail, setNeedsEmail] = useState(false);

  // No table chosen: the restaurant seats the party (C4).
  const selectedTable = areaTables.find((t) => t.id === selectedTableId);

  const preOrderTotal = useMemo(
    () => menu.reduce((sum, item) => sum + (cart[item.id] ?? 0) * item.price, 0),
    [cart, menu]
  );
  const preOrderCount = menu.reduce((sum, item) => sum + (cart[item.id] ?? 0), 0);

  const updateCart = (id: string, delta: number) =>
    setCart((prev) => ({ ...prev, [id]: Math.max(0, (prev[id] ?? 0) + delta) }));

  const chooseArea = (next: DiningAreaKind) => {
    setAreaChoice(next);
    setSelectedTableId(null);
  };

  const handleBook = async () => {
    if (!time) {
      setError('Choisissez un horaire.');
      return;
    }
    setSubmitting(true);
    setError('');
    setNeedsAuth(false);
    setNeedsEmail(false);
    if (isOnlineMethod(payment)) reserveCheckoutWindow();
    try {
      const result = await bookTable({
        restaurantId: restaurant.id,
        date,
        time,
        guests: partySize,
        preferredTableId: selectedTable?.serverId,
        area: area?.area,
        paymentMethod: payment,
        items: menu.map((item) => ({ menuItemId: item.id, quantity: cart[item.id] ?? 0 })),
        specialRequests,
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
        ...result.payment,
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
        guests: partySize,
        totalPrice: result.totalPrice ?? (preOrderTotal > 0 ? preOrderTotal : undefined),
        // The server may seat the party elsewhere when the preferred table is taken (C4).
        tableName:
          selectedTable && result.tableId === selectedTable.serverId
            ? selectedTable.name
            : result.tableNumber != null
              ? `Table ${result.tableNumber}`
              : undefined,
        areaLabel: area && area.area !== 'main' ? area.label : undefined,
        supplement: result.supplement ?? (supplement || undefined),
        preOrderItems: chosenItems.length ? chosenItems : undefined,
        notice: result.notice,
        paymentMethod: payment,
        payment: isOnlineMethod(payment) ? { method: payment, status: 'pending' } : undefined,
        status: 'upcoming',
        createdAt: new Date().toISOString(),
      });
    } catch (err) {
      releaseCheckoutWindow();
      setError(err instanceof Error ? err.message : 'Réservation impossible.');
      setNeedsAuth(err instanceof BookingError && err.needsAuth);
      setNeedsEmail(err instanceof BookingError && err.needsEmailVerification);
    } finally {
      setSubmitting(false);
    }
  };

  const sidebar = (
    <>
      {areas.length > 1 && area ? (
        <Field label="Espace" group>
          <AreaPicker areas={areas} value={area.area} onChange={chooseArea} />
        </Field>
      ) : null}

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
        <Field label="Couverts" group>
          <GuestsStepper value={partySize} min={bounds.min} max={bounds.max} onChange={setGuests} />
        </Field>
      </div>

      {slots.length ? (
        <Field label="Horaire disponible" group>
          <div className="mt-0.5 flex flex-wrap gap-1.5">
            {slots.map((slot) => (
              <SlotButton
                key={slot}
                active={time === slot && !fullTimes?.has(slot)}
                disabled={fullTimes?.has(slot)}
                title={fullTimes?.has(slot) ? 'Complet' : undefined}
                aria-label={fullTimes?.has(slot) ? `${slot}, complet` : undefined}
                style={fullTimes?.has(slot) ? { opacity: 0.45, textDecoration: 'line-through', cursor: 'not-allowed' } : undefined}
                onClick={() => setTime(slot)}
              >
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

      {preOrderCount > 0 || supplement > 0 ? (
        <PriceBox>
          {supplement > 0 && area ? (
            <PriceLine>
              <span>Supplément {area.label}, réglé sur place</span>
              <span>{formatFCFA(supplement)}</span>
            </PriceLine>
          ) : null}
          {preOrderCount > 0 ? (
            <PriceLine>
              <span>
                Pré-commande ({preOrderCount} plat{preOrderCount > 1 ? 's' : ''})
              </span>
              <span>{formatFCFA(preOrderTotal)}</span>
            </PriceLine>
          ) : null}
          {preOrderCount > 0 ? (
            <PriceLine total>
              <span>{supplement > 0 ? 'Total estimé' : 'Total pré-commande estimé'}</span>
              <span>{formatFCFA(preOrderTotal + supplement)}</span>
            </PriceLine>
          ) : null}
        </PriceBox>
      ) : null}

      <PaymentGuaranteeStep
        rule={rule}
        method={payment}
        onChange={setPayment}
        total={preOrderTotal + supplement}
        guests={partySize}
      />

      <BookingNotesFields requests={specialRequests} onRequestsChange={setSpecialRequests} />
      <CancellationNotice rule={area?.cancellation} />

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

      <Button block onClick={handleBook} disabled={submitting || !time || closedThatDay || timeFull}>
        {submitting
          ? 'Confirmation...'
          : !time
            ? 'Choisissez un horaire'
            : timeFull
              ? `Complet à ${time}, choisissez un autre horaire`
            : preOrderTotal > 0
              ? `Réserver ${time} + pré-commande`
              : `Confirmer la table, ${time}`}
      </Button>
      <BookingHint>
        {rule.policy === 'on_site' ? 'Pass QR immédiat, Aucun frais de réservation' : 'Pass QR après confirmation, Aucun frais de réservation'}
      </BookingHint>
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

      {areas.some((a) => a.area !== 'main') ? (
        <DetailBlock title="Salles disponibles">
          <AreasInfo areas={areas} />
        </DetailBlock>
      ) : null}

      {areaTables.length ? (
        <DetailBlock title={area && areas.length > 1 ? `Choisissez votre table · ${area.label} (facultatif)` : 'Choisissez votre table (facultatif)'}>
          <TablePicker tables={areaTables} guests={partySize} selectedId={selectedTable?.id ?? null} onSelect={setSelectedTableId} />
        </DetailBlock>
      ) : null}

      <DetailBlock title="Choisissez votre menu (inclus dans votre QR code)">
        <PreOrderMenu menu={menu} cart={cart} onChange={updateCart} />
      </DetailBlock>

      <VerifiedReviews kind="restaurant" venueId={restaurant.id} title="Avis des clients" />

    </DetailPageFrame>
  );
}
