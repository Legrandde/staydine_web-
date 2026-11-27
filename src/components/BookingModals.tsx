import { MapPin, Minus, Plus, Star, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { submitHotelBookingApi, submitTableBookingApi } from '../api/client';
import { formatFCFA, generateBookingCode } from '../data/catalog';
import type { Hotel, PaymentMethod, Reservation, Restaurant, ReviewItem } from '../types';

const PAYMENT_OPTIONS: { id: PaymentMethod; label: string }[] = [
  { id: 'on_site', label: 'Sur place' },
  { id: 'wave', label: 'Wave' },
  { id: 'orange_money', label: 'Orange Money' },
  { id: 'card', label: 'Carte bancaire' },
];

export function HotelBookingModal({
  hotel,
  defaultAuthor,
  onClose,
  onBooked,
  onAddReview,
}: {
  hotel: Hotel;
  defaultAuthor?: string;
  onClose: () => void;
  onBooked: (res: Reservation) => void;
  onAddReview: (hotelId: string, review: Omit<ReviewItem, 'id' | 'date'>) => void;
}) {
  const [roomId, setRoomId] = useState(hotel.rooms[0].id);
  const [checkIn, setCheckIn] = useState(new Date().toISOString().split('T')[0]);
  const [nights, setNights] = useState(2);
  const [guests, setGuests] = useState(2);
  const [payment, setPayment] = useState<PaymentMethod>('on_site');
  const [reviewComment, setReviewComment] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [submitting, setSubmitting] = useState(false);

  const room = hotel.rooms.find((r) => r.id === roomId) ?? hotel.rooms[0];
  const subtotal = room.pricePerNight * nights;
  const discount = Math.round(subtotal * 0.15);
  const total = subtotal - discount;

  const handleBook = async () => {
    setSubmitting(true);
    const code = generateBookingCode('HTL');
    const outDate = new Date(checkIn);
    outDate.setDate(outDate.getDate() + nights);

    await submitHotelBookingApi({
      room_id: room.id,
      booking_code: code,
      check_in_date: checkIn,
      check_out_date: outDate.toISOString().split('T')[0],
      guests,
      total_price: total,
      payment_method: payment,
    });

    onBooked({
      id: `web-htl-${Date.now()}`,
      code,
      kind: 'hotel',
      venueId: hotel.id,
      venueName: hotel.name,
      venueCity: `${hotel.neighborhood}, ${hotel.city}`,
      venueImage: hotel.image,
      dateLabel: checkIn,
      timeOrNights: `${nights} nuit${nights > 1 ? 's' : ''}`,
      guests,
      totalPrice: total,
      roomName: room.name,
      paymentMethod: payment,
      status: 'upcoming',
      createdAt: new Date().toISOString(),
    });
    setSubmitting(false);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2 style={{ fontSize: 20, fontWeight: 700 }}>{hotel.name}</h2>
            <p className="venue-meta">
              <MapPin size={14} /> {hotel.address}, {hotel.city}
            </p>
          </div>
          <button className="icon-circle" onClick={onClose} aria-label="Fermer">
            <X size={18} />
          </button>
        </div>

        <img
          src={hotel.image}
          alt={hotel.name}
          style={{ width: '100%', height: 210, objectFit: 'cover', borderRadius: 'var(--radius-lg)', marginBottom: 16 }}
        />

        <p style={{ fontSize: 14, color: 'var(--ink-secondary)', marginBottom: 16 }}>{hotel.description}</p>

        <div className="field-group">
          <label className="field-label">Choisir votre chambre</label>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {hotel.rooms.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setRoomId(r.id)}
                style={{
                  textAlign: 'left',
                  padding: 12,
                  borderRadius: 'var(--radius-md)',
                  border: r.id === room.id ? '2px solid var(--primary)' : '1px solid var(--border)',
                  background: r.id === room.id ? 'var(--linen)' : '#fff',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <div>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>{r.name}</div>
                  <div style={{ fontSize: 12, color: 'var(--ink-secondary)' }}>
                    {r.bedding} · {r.sizeSqm} m² · Max {r.maxGuests} pers.
                  </div>
                </div>
                <div style={{ fontWeight: 700, fontSize: 14 }}>{formatFCFA(r.pricePerNight)}</div>
              </button>
            ))}
          </div>
        </div>

        <div className="two-col">
          <div className="field-group">
            <label className="field-label">Date d’arrivée</label>
            <input className="field-input" type="date" value={checkIn} onChange={(e) => setCheckIn(e.target.value)} />
          </div>
          <div className="two-col">
            <div className="field-group">
              <label className="field-label">Nuits</label>
              <input className="field-input" type="number" min={1} max={14} value={nights} onChange={(e) => setNights(Math.max(1, Number(e.target.value)))} />
            </div>
            <div className="field-group">
              <label className="field-label">Voyageurs</label>
              <input className="field-input" type="number" min={1} max={room.maxGuests} value={guests} onChange={(e) => setGuests(Math.max(1, Number(e.target.value)))} />
            </div>
          </div>
        </div>

        <div className="field-group">
          <label className="field-label">Mode de paiement</label>
          <div className="filter-chips">
            {PAYMENT_OPTIONS.map((p) => (
              <button
                key={p.id}
                type="button"
                className={`chip ${payment === p.id ? 'active' : ''}`}
                onClick={() => setPayment(p.id)}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div style={{ background: 'var(--linen)', borderRadius: 'var(--radius-md)', padding: 14, marginBottom: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: 'var(--ink-secondary)' }}>
            <span>{formatFCFA(room.pricePerNight)} × {nights} nuit(s)</span>
            <span>{formatFCFA(subtotal)}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: 'var(--success)', marginTop: 4 }}>
            <span>Remise membre Staydine (-15%)</span>
            <span>-{formatFCFA(discount)}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 16, fontWeight: 800, marginTop: 8, paddingTop: 8, borderTop: '1px solid var(--border)' }}>
            <span>Total</span>
            <span>{formatFCFA(total)}</span>
          </div>
        </div>

        <button className="btn-primary" style={{ width: '100%' }} onClick={handleBook} disabled={submitting}>
          {submitting ? 'Confirmation...' : `Confirmer & générer le Pass QR · ${formatFCFA(total)}`}
        </button>

        {/* Reviews section */}
        <div style={{ marginTop: 24, paddingTop: 18, borderTop: '1px solid var(--border)' }}>
          <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 10 }}>
            Avis des voyageurs ({hotel.reviewCount})
          </h3>
          <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
            <select
              className="field-input"
              style={{ width: 92 }}
              value={reviewRating}
              onChange={(e) => setReviewRating(Number(e.target.value))}
            >
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>{n} ★</option>
              ))}
            </select>
            <input
              className="field-input"
              placeholder="Partagez votre avis..."
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
            />
            <button
              type="button"
              className="btn-linen"
              onClick={() => {
                if (reviewComment.trim().length < 3) return;
                onAddReview(hotel.id, {
                  author: defaultAuthor || 'Voyageur Staydine',
                  rating: reviewRating,
                  comment: reviewComment.trim(),
                });
                setReviewComment('');
              }}
            >
              Publier
            </button>
          </div>
          {hotel.reviews.map((rev) => (
            <div key={rev.id} style={{ padding: '8px 0', borderBottom: '1px solid var(--border-subtle)', fontSize: 13 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600 }}>
                <span>{rev.author}</span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                  <Star size={12} fill="var(--star)" color="var(--star)" /> {rev.rating}
                </span>
              </div>
              <p style={{ color: 'var(--ink-secondary)', marginTop: 2 }}>{rev.comment}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function RestaurantBookingModal({
  restaurant,
  presetTime,
  defaultAuthor,
  onClose,
  onBooked,
  onAddReview,
}: {
  restaurant: Restaurant;
  presetTime?: string;
  defaultAuthor?: string;
  onClose: () => void;
  onBooked: (res: Reservation) => void;
  onAddReview: (restaurantId: string, review: Omit<ReviewItem, 'id' | 'date'>) => void;
}) {
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [time, setTime] = useState(presetTime || restaurant.availableSlots[0] || '20:00');
  const [guests, setGuests] = useState(2);
  const [cart, setCart] = useState<Record<string, number>>({});
  const [reviewComment, setReviewComment] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [submitting, setSubmitting] = useState(false);

  const preOrderTotal = useMemo(
    () => restaurant.menu.reduce((sum, item) => sum + (cart[item.id] ?? 0) * item.price, 0),
    [cart, restaurant.menu]
  );

  const updateCart = (id: string, delta: number) => {
    setCart((prev) => ({ ...prev, [id]: Math.max(0, (prev[id] ?? 0) + delta) }));
  };

  const handleBook = async () => {
    setSubmitting(true);
    const code = generateBookingCode('RST');

    await submitTableBookingApi({
      restaurant_id: restaurant.id,
      booking_code: code,
      date,
      time,
      guests,
      preOrderTotal,
    });

    onBooked({
      id: `web-rst-${Date.now()}`,
      code,
      kind: 'restaurant',
      venueId: restaurant.id,
      venueName: restaurant.name,
      venueCity: `${restaurant.neighborhood}, ${restaurant.city}`,
      venueImage: restaurant.image,
      dateLabel: date,
      timeOrNights: time,
      guests,
      totalPrice: preOrderTotal > 0 ? preOrderTotal : undefined,
      status: 'upcoming',
      createdAt: new Date().toISOString(),
    });
    setSubmitting(false);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2 style={{ fontSize: 20, fontWeight: 700 }}>{restaurant.name}</h2>
            <p className="venue-meta">
              <MapPin size={14} /> {restaurant.address}, {restaurant.city} · {restaurant.cuisineType}
            </p>
          </div>
          <button className="icon-circle" onClick={onClose} aria-label="Fermer">
            <X size={18} />
          </button>
        </div>

        <img
          src={restaurant.image}
          alt={restaurant.name}
          style={{ width: '100%', height: 195, objectFit: 'cover', borderRadius: 'var(--radius-lg)', marginBottom: 16 }}
        />

        <div className="two-col">
          <div className="field-group">
            <label className="field-label">Date</label>
            <input className="field-input" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div className="field-group">
            <label className="field-label">Couverts</label>
            <input className="field-input" type="number" min={1} max={12} value={guests} onChange={(e) => setGuests(Math.max(1, Number(e.target.value)))} />
          </div>
        </div>

        <div className="field-group">
          <label className="field-label">Horaire disponible</label>
          <div className="slots-row">
            {restaurant.availableSlots.map((slot) => (
              <button
                key={slot}
                type="button"
                className={`slot-btn ${time === slot ? 'primary' : ''}`}
                onClick={() => setTime(slot)}
              >
                {slot}
              </button>
            ))}
          </div>
        </div>

        {/* Pre-order menu */}
        <div className="field-group" style={{ marginTop: 16 }}>
          <label className="field-label">Pré-commander des plats (optionnel)</label>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {restaurant.menu.map((item) => {
              const qty = cart[item.id] ?? 0;
              return (
                <div
                  key={item.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                    padding: 10,
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--border)',
                  }}
                >
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>{item.name}</div>
                    <div style={{ fontSize: 12, color: 'var(--ink-secondary)' }}>{formatFCFA(item.price)}</div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    {qty > 0 ? (
                      <>
                        <button type="button" className="icon-circle" style={{ width: 28, height: 28, background: 'var(--linen)' }} onClick={() => updateCart(item.id, -1)}>
                          <Minus size={14} />
                        </button>
                        <span style={{ fontWeight: 700, fontSize: 13 }}>{qty}</span>
                      </>
                    ) : null}
                    <button type="button" className="icon-circle" style={{ width: 28, height: 28, background: 'var(--primary)', color: '#fff' }} onClick={() => updateCart(item.id, 1)}>
                      <Plus size={14} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <button className="btn-primary" style={{ width: '100%' }} onClick={handleBook} disabled={submitting}>
          {submitting
            ? 'Confirmation...'
            : preOrderTotal > 0
              ? `Réserver ${time} + pré-commande (${formatFCFA(preOrderTotal)})`
              : `Confirmer la table · ${time} (${guests} pers.)`}
        </button>

        {/* Reviews */}
        <div style={{ marginTop: 22, paddingTop: 16, borderTop: '1px solid var(--border)' }}>
          <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 10 }}>Avis ({restaurant.reviewCount})</h3>
          <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
            <select className="field-input" style={{ width: 92 }} value={reviewRating} onChange={(e) => setReviewRating(Number(e.target.value))}>
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>{n} ★</option>
              ))}
            </select>
            <input className="field-input" placeholder="Laisser un avis..." value={reviewComment} onChange={(e) => setReviewComment(e.target.value)} />
            <button
              type="button"
              className="btn-linen"
              onClick={() => {
                if (reviewComment.trim().length < 3) return;
                onAddReview(restaurant.id, {
                  author: defaultAuthor || 'Voyageur Staydine',
                  rating: reviewRating,
                  comment: reviewComment.trim(),
                });
                setReviewComment('');
              }}
            >
              Publier
            </button>
          </div>
          {restaurant.reviews.map((rev) => (
            <div key={rev.id} style={{ padding: '8px 0', borderBottom: '1px solid var(--border-subtle)', fontSize: 13 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600 }}>
                <span>{rev.author}</span>
                <span>{rev.rating} ★</span>
              </div>
              <p style={{ color: 'var(--ink-secondary)', marginTop: 2 }}>{rev.comment}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
