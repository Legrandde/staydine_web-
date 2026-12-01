import { Check } from 'lucide-react';
import { useState } from 'react';
import { bookHotelRoom, BookingError } from '../api/bookings';
import { isOnlineMethod, releaseCheckoutWindow, reserveCheckoutWindow } from '../api/payments';
import { addDaysISO, cx, formatFCFA, MEMBER_DISCOUNT, memberPrice, todayISO } from '../lib/utils';
import type { Hotel, PaymentMethod, Reservation, ReviewDraft } from '../types';
import { Button, Chip, Field, Input } from './ui';
import { PriceStrike, PriceValue } from './VenueCards';
import {
  BookingFeedback,
  BookingHint,
  DetailBlock,
  DetailPageFrame,
  PriceBox,
  PriceLine,
  ReviewsBlock,
} from './VenueDetail';

const PAYMENT_OPTIONS: { id: PaymentMethod; label: string }[] = [
  { id: 'on_site', label: 'Sur place' },
  { id: 'wave', label: 'Wave' },
  { id: 'orange_money', label: 'Orange Money' },
  { id: 'card', label: 'Carte bancaire' },
];

export function HotelDetailPage({
  hotel,
  isFavorite,
  defaultAuthor,
  onBack,
  onToggleFavorite,
  onBooked,
  onAddReview,
  onRequireAuth,
}: {
  hotel: Hotel;
  isFavorite: boolean;
  defaultAuthor?: string;
  onBack: () => void;
  onToggleFavorite: (id: string) => void;
  onBooked: (res: Reservation) => void;
  onAddReview: (hotelId: string, review: ReviewDraft) => void;
  onRequireAuth: () => void;
}) {
  const [roomId, setRoomId] = useState(hotel.rooms[0]?.id);
  const [checkIn, setCheckIn] = useState(todayISO);
  const [nights, setNights] = useState(2);
  const [guests, setGuests] = useState(2);
  const [payment, setPayment] = useState<PaymentMethod>('on_site');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [needsAuth, setNeedsAuth] = useState(false);

  const room = hotel.rooms.find((r) => r.id === roomId) ?? hotel.rooms[0];
  const subtotal = (room?.pricePerNight ?? 0) * nights;
  const discount = Math.round(subtotal * MEMBER_DISCOUNT);
  const estimate = subtotal - discount;

  const handleBook = async () => {
    if (!room) return;
    setSubmitting(true);
    setError('');
    setNeedsAuth(false);
    // Open the checkout tab during the click so popup blockers allow it (filled after booking).
    if (isOnlineMethod(payment)) reserveCheckoutWindow();
    try {
      const result = await bookHotelRoom({
        roomId: room.id,
        checkIn,
        checkOut: addDaysISO(checkIn, nights),
        guests,
      });
      onBooked({
        id: `htl-${result.id}`,
        serverId: result.id,
        code: result.bookingCode,
        kind: 'hotel',
        venueId: hotel.id,
        venueName: hotel.name,
        venueCity: `${hotel.neighborhood}, ${hotel.city}`,
        venueImage: hotel.image,
        dateLabel: checkIn,
        timeOrNights: `${nights} nuit${nights > 1 ? 's' : ''}`,
        guests,
        totalPrice: result.totalPrice,
        roomName: room.name,
        paymentMethod: payment,
        payment: { method: payment, status: 'pending' },
        status: 'upcoming',
        createdAt: new Date().toISOString(),
      });
    } catch (err) {
      releaseCheckoutWindow();
      setError(err instanceof Error ? err.message : 'Réservation impossible.');
      setNeedsAuth(err instanceof BookingError && err.needsAuth);
    } finally {
      setSubmitting(false);
    }
  };

  const sidebar = room ? (
    <>
      <div className="mb-3.5">
        <div className="text-[11px] text-ink-muted">Chambre sélectionnée</div>
        <div className="text-base font-bold">{room.name}</div>
      </div>

      <Field label="Date d’arrivée">
        <Input type="date" min={todayISO()} value={checkIn} onChange={(e) => setCheckIn(e.target.value)} />
      </Field>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field label="Nuits">
          <Input
            type="number"
            min={1}
            max={14}
            value={nights}
            onChange={(e) => setNights(Math.max(1, Number(e.target.value)))}
          />
        </Field>
        <Field label="Voyageurs">
          <Input
            type="number"
            min={1}
            max={room.maxGuests}
            value={guests}
            onChange={(e) => setGuests(Math.min(room.maxGuests, Math.max(1, Number(e.target.value))))}
          />
        </Field>
      </div>

      <Field label="Mode de paiement" group>
        <div className="flex flex-wrap gap-1.5">
          {PAYMENT_OPTIONS.map((p) => (
            <Chip key={p.id} active={payment === p.id} onClick={() => setPayment(p.id)}>
              {p.label}
            </Chip>
          ))}
        </div>
      </Field>

      <PriceBox>
        <PriceLine>
          <span>
            {formatFCFA(room.pricePerNight)} × {nights} nuit(s)
          </span>
          <span>{formatFCFA(subtotal)}</span>
        </PriceLine>
        <PriceLine className="text-success">
          <span>Remise membre Staydine (-15 %)</span>
          <span>-{formatFCFA(discount)}</span>
        </PriceLine>
        <PriceLine total>
          <span>Total estimé</span>
          <span>{formatFCFA(estimate)}</span>
        </PriceLine>
        {isOnlineMethod(payment) ? (
          <p className="mt-1 text-xs text-ink-secondary">
            La page de paiement {PAYMENT_OPTIONS.find((p) => p.id === payment)?.label} s’ouvre dans un nouvel
            onglet juste après la confirmation.
          </p>
        ) : null}
      </PriceBox>

      <BookingFeedback error={error} needsAuth={needsAuth} onLogin={onRequireAuth} />

      <Button size="lg" block onClick={handleBook} disabled={submitting}>
        {submitting ? 'Confirmation...' : 'Confirmer et obtenir le Pass QR'}
      </Button>
      <BookingHint>Montant final calculé par l’établissement · Annulation gratuite</BookingHint>
    </>
  ) : (
    <p className="text-sm text-ink-secondary">Aucune chambre disponible pour le moment.</p>
  );

  return (
    <DetailPageFrame
      section="Hôtels"
      backLabel="Retour aux hôtels"
      name={hotel.name}
      location={`${hotel.address}, ${hotel.neighborhood}, ${hotel.city}`}
      rating={hotel.rating}
      reviewCount={hotel.reviewCount}
      image={hotel.image}
      isFavorite={isFavorite}
      onBack={onBack}
      onToggleFavorite={() => onToggleFavorite(hotel.id)}
      sidebar={sidebar}
    >
      <DetailBlock title="À propos de l’établissement">
        <p className="text-[15px] leading-[1.65] text-ink-secondary">{hotel.description}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {hotel.amenities.map((a) => (
            <span
              key={a}
              className="inline-flex items-center gap-1.5 rounded-md bg-linen px-3 py-1.5 text-[13px] font-semibold text-ink"
            >
              <Check size={13} className="text-success" /> {a}
            </span>
          ))}
        </div>
      </DetailBlock>

      <DetailBlock title="Choisissez votre chambre">
        <div className="flex flex-col gap-2.5">
          {hotel.rooms.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setRoomId(r.id)}
              className={cx(
                'flex w-full items-center justify-between gap-4 rounded-xl p-4 text-left transition-colors',
                r.id === room?.id ? 'border-2 border-espresso bg-linen' : 'border border-line bg-surface hover:border-line-strong'
              )}
            >
              <div>
                <div className="text-[15px] font-bold">{r.name}</div>
                <div className="mt-0.5 text-[13px] text-ink-secondary">
                  {r.bedding}
                  {r.sizeSqm ? ` · ${r.sizeSqm} m²` : ''} · Max {r.maxGuests} pers.
                </div>
                <div className="mt-1.5 flex flex-wrap gap-2 text-xs font-semibold text-success">
                  <span>Annulation gratuite</span>
                  <span>· Remise membre -15 %</span>
                </div>
              </div>
              <div className="text-right">
                <PriceStrike>{formatFCFA(r.pricePerNight)}</PriceStrike>
                <PriceValue>{formatFCFA(memberPrice(r.pricePerNight))}</PriceValue>
                <div className="text-[11px] text-ink-muted">par nuit</div>
              </div>
            </button>
          ))}
        </div>
      </DetailBlock>

      <ReviewsBlock
        title={`Avis des voyageurs (${hotel.reviewCount})`}
        reviews={hotel.reviews}
        placeholder="Partagez votre expérience..."
        defaultAuthor={defaultAuthor}
        onSubmit={(draft) => onAddReview(hotel.id, draft)}
      />
    </DetailPageFrame>
  );
}
