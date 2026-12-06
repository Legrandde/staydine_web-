import { ArrowLeft, BedDouble, Check, ChevronDown, ChevronUp, Compass, Maximize2, Users } from 'lucide-react';
import { useMemo, useState } from 'react';
import { bookHotelRoom, BookingError } from '../api/bookings';
import { isOnlineMethod, releaseCheckoutWindow, reserveCheckoutWindow } from '../api/payments';
import { addDaysISO, cx, formatFCFA, MEMBER_DISCOUNT, memberPrice, todayISO } from '../lib/utils';
import type { Hotel, PaymentMethod, Reservation } from '../types';
import { Button, Chip, Field, Input } from './ui';
import { PriceStrike, PriceValue } from './VenueCards';
import { BookingFeedback, BookingHint, PriceBox, PriceLine } from './VenueDetail';
import { VirtualTourModal, type VirtualTourScene } from './VirtualTourModal';
import { RoomAvailabilityNotice } from '../features/booking/RoomAvailabilityNotice';

const PAYMENT_OPTIONS: { id: PaymentMethod; label: string }[] = [
  { id: 'on_site', label: 'Sur place' },
  { id: 'wave', label: 'Wave' },
  { id: 'orange_money', label: 'Orange Money' },
  { id: 'card', label: 'Carte bancaire' },
];

export function HotelRoomsPage({
  hotel,
  onBackToHotel,
  onBooked,
  onRequireAuth,
}: {
  hotel: Hotel;
  onBackToHotel: () => void;
  onBooked: (res: Reservation) => void;
  onRequireAuth: (mode?: 'login' | 'register') => void;
}) {
  const [minGuests, setMinGuests] = useState<number>(0);
  const [sortBy, setSortBy] = useState<'price' | 'size'>('price');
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
  const [needsEmail, setNeedsEmail] = useState(false);

  const visibleRooms = useMemo(() => {
    const filtered = hotel.rooms.filter((r) => !minGuests || r.maxGuests >= minGuests);
    return [...filtered].sort((a, b) =>
      sortBy === 'size' ? b.sizeSqm - a.sizeSqm : a.pricePerNight - b.pricePerNight
    );
  }, [hotel.rooms, minGuests, sortBy]);

  const room = hotel.rooms.find((r) => r.id === roomId) ?? visibleRooms[0] ?? hotel.rooms[0];
  const subtotal = (room?.pricePerNight ?? 0) * nights;
  const discount = Math.round(subtotal * MEMBER_DISCOUNT);
  const estimate = subtotal - discount;

  const handleBook = async () => {
    if (!room) return;
    setSubmitting(true);
    setError('');
    setNeedsAuth(false);
    setNeedsEmail(false);
    if (isOnlineMethod(payment)) reserveCheckoutWindow();
    try {
      const result = await bookHotelRoom({
        roomId: room.id,
        checkIn,
        checkOut: addDaysISO(checkIn, nights),
        guests,
        paymentMethod: payment,
      });
      onBooked({
        id: `htl-${result.id}`,
        serverId: result.id,
        code: result.bookingCode,
        kind: 'hotel',
        venueId: hotel.id,
        venueName: hotel.name,
        venueCity: `${hotel.neighborhood}, ${hotel.city}`,
        venueImage: room.image || hotel.image,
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
      setNeedsEmail(err instanceof BookingError && err.needsEmailVerification);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="pt-[22px]">
      {/* Top breadcrumb + back to hotel */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Button variant="linen" onClick={onBackToHotel}>
          <ArrowLeft size={15} /> Retour à {hotel.name}
        </Button>
        <div className="text-[13px] text-ink-secondary">
          Accueil / Hôtels / {hotel.name} / <strong>Chambres</strong>
        </div>
      </div>

      {/* Page Header + Quick capacity/sort filters */}
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
        <div>
          <h1 className="text-[clamp(24px,3vw,30px)] leading-[1.15] font-extrabold tracking-[-0.025em] text-ink">
            Chambres et suites, {hotel.name}
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            {visibleRooms.length} chambre{visibleRooms.length > 1 ? 's' : ''} disponible
            {visibleRooms.length > 1 ? 's' : ''}, {hotel.neighborhood}, {hotel.city}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <Chip active={minGuests === 0} onClick={() => setMinGuests(0)}>
            Toutes
          </Chip>
          <Chip active={minGuests === 2} onClick={() => setMinGuests(2)}>
            2+ pers.
          </Chip>
          <Chip active={minGuests === 3} onClick={() => setMinGuests(3)}>
            3+ pers.
          </Chip>
          <Chip active={sortBy === 'price'} onClick={() => setSortBy('price')}>
            Prix croissant
          </Chip>
          <Chip active={sortBy === 'size'} onClick={() => setSortBy('size')}>
            Plus spacieuses
          </Chip>
        </div>
      </div>

      {/* 2-Column Rooms List + Sticky Booking Sidebar */}
      <div className="grid grid-cols-1 items-start gap-7 lg:grid-cols-[1.45fr_0.85fr]">
        <div className="flex flex-col gap-4">
          {visibleRooms.map((r) => {
            const isSelected = r.id === room?.id;
            const isExpanded = expandedRoomId === r.id;
            const roomImg = r.image || hotel.image;
            const roomGallery = r.gallery?.length ? r.gallery : [roomImg, hotel.image];

            return (
              <article
                key={r.id}
                className={cx(
                  'overflow-hidden rounded transition-colors',
                  isSelected
                    ? 'border-2 border-espresso bg-linen/60'
                    : 'border border-line bg-surface hover:border-line-strong'
                )}
              >
                <div className="flex flex-col sm:flex-row">
                  {/* Room photo + 360 quick button */}
                  <div className="relative h-[195px] shrink-0 bg-canvas sm:h-auto sm:w-[235px]">
                    <img src={roomImg} alt={r.name} className="size-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setTourKey(`room:${hotel.id}:${r.id}`)}
                      className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1.5 rounded bg-espresso/90 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-espresso"
                    >
                      <Compass size={13} /> Visite 360°
                    </button>
                  </div>

                  {/* Room info + price + actions */}
                  <div className="flex flex-1 flex-col justify-between gap-3 p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h2 className="text-lg font-bold text-ink">{r.name}</h2>
                        <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-medium text-ink-secondary">
                          <span className="inline-flex items-center gap-1.5">
                            <BedDouble size={14} className="text-ink-muted" /> {r.bedding}
                          </span>
                          {r.sizeSqm ? (
                            <span className="inline-flex items-center gap-1.5">
                              <Maximize2 size={13} className="text-ink-muted" /> {r.sizeSqm} m²
                            </span>
                          ) : null}
                          <span className="inline-flex items-center gap-1.5">
                            <Users size={14} className="text-ink-muted" /> Max {r.maxGuests} pers.
                          </span>
                        </div>
                        {r.description && !isExpanded ? (
                          <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-ink-secondary">
                            {r.description}
                          </p>
                        ) : null}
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
                        onClick={() => {
                          setRoomId(r.id);
                          if (guests > r.maxGuests) setGuests(r.maxGuests);
                        }}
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

                {isExpanded ? (
                  <div className="border-t border-line bg-surface p-5">
                    {r.description ? (
                      <p className="text-sm leading-relaxed text-ink-secondary">{r.description}</p>
                    ) : null}
                    <div className="mt-3 grid grid-cols-3 gap-2.5">
                      {roomGallery.slice(0, 3).map((src, idx) => (
                        <img
                          key={`${r.id}-g-${idx}`}
                          src={src}
                          alt={`${r.name} vue ${idx + 1}`}
                          className="h-24 w-full rounded object-cover sm:h-28"
                        />
                      ))}
                    </div>
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>

        {/* Sticky Reservation Sidebar */}
        {room ? (
          <aside className="lg:sticky lg:top-[126px]">
            <div className="rounded border border-line-strong bg-surface p-[22px]">
              <div className="mb-3.5">
                <div className="text-[11px] text-ink-muted">Chambre sélectionnée</div>
                <div className="text-base font-bold text-ink">{room.name}</div>
                <div className="text-xs text-ink-secondary">
                  {room.bedding}, Max {room.maxGuests} pers.
                </div>
              </div>

              <Field label="Date d’arrivée">
                <Input
                  type="date"
                  min={todayISO()}
                  value={checkIn}
                  onChange={(e) => setCheckIn(e.target.value)}
                />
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
                    onChange={(e) => setGuests(Math.max(1, Number(e.target.value)))}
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
              </PriceBox>

              <RoomAvailabilityNotice roomId={roomId} checkIn={checkIn} checkOut={addDaysISO(checkIn, nights)} />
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

              <Button size="lg" block onClick={handleBook} disabled={submitting}>
                {submitting ? 'Confirmation...' : 'Confirmer et obtenir le Pass QR'}
              </Button>
              <BookingHint>Montant final calculé par l’établissement, Annulation gratuite</BookingHint>
            </div>
          </aside>
        ) : null}
      </div>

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
    </div>
  );
}
