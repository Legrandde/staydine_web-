import { Check, ChevronDown, ChevronUp, Compass, Maximize2, Users } from 'lucide-react';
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
import { VirtualTourModal, type VirtualTourScene } from './VirtualTourModal';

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
  const [expandedRoomId, setExpandedRoomId] = useState<string | null>(hotel.rooms[0]?.id ?? null);
  const [tourKey, setTourKey] = useState<string | null>(null);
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
      <BookingHint>Montant final calculé par l’établissement, Annulation gratuite</BookingHint>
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
        <div className="flex flex-col gap-4">
          {hotel.rooms.map((r) => {
            const isSelected = r.id === room?.id;
            const isExpanded = expandedRoomId === r.id;
            const roomImg = r.image || hotel.image;
            const roomGallery = r.gallery?.length ? r.gallery : [roomImg, hotel.image];
            const roomAmenities = r.amenities?.length
              ? r.amenities
              : [
                  r.breakfastIncluded ? 'Petit-déjeuner inclus' : 'Petit-déjeuner en option',
                  'Climatisation',
                  'Wi-Fi haut débit',
                ];

            return (
              <div
                key={r.id}
                className={cx(
                  'overflow-hidden rounded-xl transition-colors',
                  isSelected
                    ? 'border-2 border-espresso bg-linen/60'
                    : 'border border-line bg-surface hover:border-line-strong'
                )}
              >
                <div className="flex flex-col sm:flex-row">
                  {/* Room photo + 360 quick button */}
                  <div className="relative h-[180px] shrink-0 bg-canvas sm:h-auto sm:w-[215px]">
                    <img src={roomImg} alt={r.name} className="size-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setTourKey(`room:${hotel.id}:${r.id}`)}
                      className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1.5 rounded-md bg-espresso/90 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-espresso"
                    >
                      <Compass size={13} /> Visite 360°
                    </button>
                  </div>

                  {/* Room summary + price + actions */}
                  <div className="flex flex-1 flex-col justify-between gap-3 p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h3 className="text-base font-bold text-ink">{r.name}</h3>
                        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-secondary">
                          <span>{r.bedding}</span>
                          {r.sizeSqm ? (
                            <span className="inline-flex items-center gap-1">
                              <Maximize2 size={12} /> {r.sizeSqm} m²
                            </span>
                          ) : null}
                          <span className="inline-flex items-center gap-1">
                            <Users size={12} /> Max {r.maxGuests} pers.
                          </span>
                        </div>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {roomAmenities.slice(0, 3).map((item) => (
                            <span
                              key={item}
                              className="rounded-md bg-canvas px-2 py-0.5 text-[11px] font-semibold text-ink-secondary"
                            >
                              {item}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="text-right">
                        <PriceStrike>{formatFCFA(r.pricePerNight)}</PriceStrike>
                        <PriceValue>{formatFCFA(memberPrice(r.pricePerNight))}</PriceValue>
                        <div className="text-[11px] text-ink-muted">par nuit (-15 %)</div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line-subtle pt-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <Button
                          variant="linen"
                          size="xs"
                          onClick={() => setExpandedRoomId(isExpanded ? null : r.id)}
                        >
                          {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                          {isExpanded ? 'Masquer les détails' : 'Voir les détails'}
                        </Button>
                        <Button
                          variant="ghost"
                          size="xs"
                          onClick={() => setTourKey(`room:${hotel.id}:${r.id}`)}
                        >
                          <Compass size={14} /> 360°
                        </Button>
                      </div>

                      <Button
                        variant={isSelected ? 'secondary' : 'primary'}
                        size="xs"
                        onClick={() => setRoomId(r.id)}
                      >
                        {isSelected ? (
                          <>
                            <Check size={14} /> Sélectionnée
                          </>
                        ) : (
                          'Choisir cette chambre'
                        )}
                      </Button>
                    </div>
                  </div>
                </div>

                {/* Expandable Full Room Details */}
                {isExpanded ? (
                  <div className="border-t border-line bg-surface p-4">
                    {r.description ? (
                      <p className="text-sm leading-relaxed text-ink-secondary">{r.description}</p>
                    ) : null}

                    <div className="mt-3 grid grid-cols-3 gap-2">
                      {roomGallery.slice(0, 3).map((src, idx) => (
                        <img
                          key={`${r.id}-g-${idx}`}
                          src={src}
                          alt={`${r.name} vue ${idx + 1}`}
                          className="h-24 w-full rounded-lg object-cover sm:h-28"
                        />
                      ))}
                    </div>

                    <div className="mt-3 flex flex-wrap gap-2">
                      {roomAmenities.map((item) => (
                        <span
                          key={item}
                          className="inline-flex items-center gap-1 rounded-md bg-linen px-2.5 py-1 text-xs font-semibold text-ink"
                        >
                          <Check size={12} className="text-success" /> {item}
                        </span>
                      ))}
                      <span className="inline-flex items-center gap-1 rounded-md bg-success-soft px-2.5 py-1 text-xs font-semibold text-success">
                        <Check size={12} /> Annulation gratuite
                      </span>
                    </div>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </DetailBlock>

      <ReviewsBlock
        title={`Avis des voyageurs (${hotel.reviewCount})`}
        reviews={hotel.reviews}
        placeholder="Partagez votre expérience..."
        defaultAuthor={defaultAuthor}
        onSubmit={(draft) => onAddReview(hotel.id, draft)}
      />

      {tourKey ? (
        <VirtualTourModal
          title={hotel.name}
          initialKey={tourKey}
          scenes={hotel.rooms.map(
            (r): VirtualTourScene => ({
              key: `room:${hotel.id}:${r.id}`,
              label: r.name,
              image: r.image || hotel.image,
              embedUrl: r.virtualTourUrl,
            })
          )}
          onClose={() => setTourKey(null)}
        />
      ) : null}
    </DetailPageFrame>
  );
}
