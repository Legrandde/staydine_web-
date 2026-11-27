import {
  Calendar,
  CheckCircle2,
  Heart,
  LogOut,
  MapPin,
  QrCode,
  Search,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  fetchHotels,
  fetchRestaurants,
  logoutApi,
  setAuthToken,
  verifyQrApi,
} from './api/client';
import { AuthSecurityModal } from './components/AuthSecurityModal';
import { HotelBookingModal, RestaurantBookingModal } from './components/BookingModals';
import { QrPassModal } from './components/QrPassModal';
import {
  formatFCFA,
  HOTELS_CATALOG,
  INITIAL_RESERVATIONS,
  RESTAURANTS_CATALOG,
} from './data/catalog';
import type { AuthUser, Hotel, Reservation, Restaurant, ReviewItem } from './types';

type ActiveView = 'discover' | 'hotels' | 'restaurants' | 'bookings' | 'scanner';

export default function App() {
  const [view, setView] = useState<ActiveView>('discover');
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<'recommended' | 'rating' | 'price'>('recommended');

  const [hotels, setHotels] = useState<Hotel[]>(HOTELS_CATALOG);
  const [restaurants, setRestaurants] = useState<Restaurant[]>(RESTAURANTS_CATALOG);
  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('staydine_web_favs');
      return saved ? (JSON.parse(saved) as string[]) : ['hotel-1', 'rest-1'];
    } catch {
      return ['hotel-1', 'rest-1'];
    }
  });
  const [reservations, setReservations] = useState<Reservation[]>(INITIAL_RESERVATIONS);

  const [user, setUser] = useState<AuthUser | null>(() => {
    try {
      const saved = localStorage.getItem('staydine_web_user');
      return saved ? (JSON.parse(saved) as AuthUser) : null;
    } catch {
      return null;
    }
  });

  // Modals
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [selectedHotel, setSelectedHotel] = useState<Hotel | null>(null);
  const [selectedRest, setSelectedRest] = useState<{ rest: Restaurant; slot?: string } | null>(
    null
  );
  const [activeTicket, setActiveTicket] = useState<Reservation | null>(null);

  // Pro QR verification state
  const [qrInput, setQrInput] = useState('');
  const [qrCheckResult, setQrCheckResult] = useState<{
    valid: boolean;
    code: string;
    message: string;
    venue: string;
  } | null>(null);

  useEffect(() => {
    const savedToken = localStorage.getItem('staydine_web_token');
    if (savedToken) setAuthToken(savedToken);

    let active = true;
    fetchHotels().then((data) => {
      if (active) setHotels(data);
    });
    fetchRestaurants().then((data) => {
      if (active) setRestaurants(data);
    });
    return () => {
      active = false;
    };
  }, []);

  const toggleFavorite = (id: string) => {
    setFavorites((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      localStorage.setItem('staydine_web_favs', JSON.stringify(next));
      return next;
    });
  };

  const handleAuthSuccess = (token: string, nextUser: AuthUser) => {
    localStorage.setItem('staydine_web_token', token);
    localStorage.setItem('staydine_web_user', JSON.stringify(nextUser));
    setUser(nextUser);
  };

  const handleUserUpdate = (nextUser: AuthUser) => {
    localStorage.setItem('staydine_web_user', JSON.stringify(nextUser));
    setUser(nextUser);
  };

  const handleLogout = async () => {
    await logoutApi();
    localStorage.removeItem('staydine_web_token');
    localStorage.removeItem('staydine_web_user');
    setUser(null);
  };

  const handleAddHotelReview = (hotelId: string, review: Omit<ReviewItem, 'id' | 'date'>) => {
    const entry: ReviewItem = { ...review, id: `hr-${Date.now()}`, date: 'À l’instant' };
    setHotels((prev) =>
      prev.map((h) => {
        if (h.id !== hotelId) return h;
        const nextCount = h.reviewCount + 1;
        const nextRating =
          Math.round(((h.rating * h.reviewCount + review.rating) / nextCount) * 10) / 10;
        const updated = { ...h, rating: nextRating, reviewCount: nextCount, reviews: [entry, ...h.reviews] };
        if (selectedHotel?.id === hotelId) setSelectedHotel(updated);
        return updated;
      })
    );
  };

  const handleAddRestReview = (restId: string, review: Omit<ReviewItem, 'id' | 'date'>) => {
    const entry: ReviewItem = { ...review, id: `rr-${Date.now()}`, date: 'À l’instant' };
    setRestaurants((prev) =>
      prev.map((r) => {
        if (r.id !== restId) return r;
        const nextCount = r.reviewCount + 1;
        const nextRating =
          Math.round(((r.rating * r.reviewCount + review.rating) / nextCount) * 10) / 10;
        const updated = { ...r, rating: nextRating, reviewCount: nextCount, reviews: [entry, ...r.reviews] };
        if (selectedRest?.rest.id === restId) setSelectedRest({ ...selectedRest, rest: updated });
        return updated;
      })
    );
  };

  const handleVerifyQr = async (e: React.FormEvent) => {
    e.preventDefault();
    const raw = qrInput.trim();
    if (!raw) return;
    const code = raw.toUpperCase().startsWith('STAYDINE|')
      ? (raw.split('|')[1] || raw).toUpperCase()
      : raw.toUpperCase();

    try {
      const res = await verifyQrApi(code, false);
      if (res.found) {
        setQrCheckResult({
          valid: true,
          code,
          venue: res.kind === 'hotel' ? 'Séjour Hôtel' : 'Table Restaurant',
          message: 'Pass authentique · Vérifié serveur GuestHub',
        });
        return;
      }
    } catch {
      // Fallback to local verification
    }

    const local = reservations.find((r) => r.code.toUpperCase() === code);
    if (local) {
      setQrCheckResult({
        valid: local.status !== 'cancelled',
        code: local.code,
        venue: `${local.venueName} (${local.dateLabel} · ${local.timeOrNights})`,
        message:
          local.status === 'cancelled'
            ? 'Réservation annulée'
            : local.status === 'completed'
              ? 'Déjà validée (Check-in effectué)'
              : 'Pass valide (vérification locale)',
      });
    } else {
      setQrCheckResult({
        valid: false,
        code,
        venue: 'Introuvable',
        message: 'Aucune réservation trouvée pour ce code.',
      });
    }
  };

  const handleCheckIn = async (code: string) => {
    try {
      await verifyQrApi(code, true);
    } catch {
      // offline fallback
    }
    setReservations((prev) =>
      prev.map((r) => (r.code.toUpperCase() === code.toUpperCase() ? { ...r, status: 'completed' } : r))
    );
    setQrCheckResult((prev) =>
      prev ? { ...prev, message: 'Check-in validé avec succès' } : null
    );
  };

  const q = query.trim().toLowerCase();

  const filteredHotels = useMemo(() => {
    const list = hotels.filter(
      (h) =>
        !q ||
        h.name.toLowerCase().includes(q) ||
        h.city.toLowerCase().includes(q) ||
        h.neighborhood.toLowerCase().includes(q)
    );
    if (sortBy === 'rating') return [...list].sort((a, b) => b.rating - a.rating);
    if (sortBy === 'price') return [...list].sort((a, b) => a.pricePerNight - b.pricePerNight);
    return list;
  }, [hotels, q, sortBy]);

  const filteredRestaurants = useMemo(() => {
    const list = restaurants.filter(
      (r) =>
        !q ||
        r.name.toLowerCase().includes(q) ||
        r.city.toLowerCase().includes(q) ||
        r.cuisineType.toLowerCase().includes(q)
    );
    if (sortBy === 'rating') return [...list].sort((a, b) => b.rating - a.rating);
    if (sortBy === 'price') return [...list].sort((a, b) => a.averagePrice - b.averagePrice);
    return list;
  }, [restaurants, q, sortBy]);

  const upcomingCount = reservations.filter((r) => r.status === 'upcoming').length;

  return (
    <div>
      {/* Sticky Minimal Navbar */}
      <header className="navbar">
        <div className="container navbar-inner">
          <button className="brand" onClick={() => setView('discover')}>
            <span className="brand-mark">SD</span>
            <span>Staydine</span>
          </button>

          <nav className="nav-links">
            <button className={`nav-link ${view === 'discover' ? 'active' : ''}`} onClick={() => setView('discover')}>
              Découvrir
            </button>
            <button className={`nav-link ${view === 'hotels' ? 'active' : ''}`} onClick={() => setView('hotels')}>
              Hôtels
            </button>
            <button className={`nav-link ${view === 'restaurants' ? 'active' : ''}`} onClick={() => setView('restaurants')}>
              Restaurants
            </button>
            <button className={`nav-link ${view === 'bookings' ? 'active' : ''}`} onClick={() => setView('bookings')}>
              Réservations ({upcomingCount})
            </button>
            <button className={`nav-link ${view === 'scanner' ? 'active' : ''}`} onClick={() => setView('scanner')}>
              Espace Pro QR
            </button>
          </nav>

          <div className="nav-actions">
            {user ? (
              <>
                <button className="avatar-btn" onClick={() => setAuthModalOpen(true)}>
                  <img src="/images/avatar.jpg" alt={user.name} className="avatar-img" />
                  <span>{user.name.split(' ')[0]}</span>
                  <ShieldCheck size={15} color="var(--success)" />
                </button>
                <button className="icon-circle" onClick={handleLogout} title="Déconnexion" aria-label="Déconnexion">
                  <LogOut size={16} />
                </button>
              </>
            ) : (
              <button className="btn-primary" onClick={() => setAuthModalOpen(true)}>
                Se connecter
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="container">
        {/* Discover / Hotels / Restaurants views */}
        {(view === 'discover' || view === 'hotels' || view === 'restaurants') && (
          <>
            {view === 'discover' ? (
              <section className="hero">
                <img src="/images/hero-hotel.jpg" alt="Hôtel Terrou-Bi" className="hero-img" />
                <div className="hero-scrim" />
                <div className="hero-content">
                  <div className="hero-top">
                    <span className="pill-dark">Nouveau pour vous</span>
                    <span className="pill-rating">
                      <Star size={14} fill="var(--star)" color="var(--star)" /> 4.8
                    </span>
                  </div>
                  <div className="hero-bottom">
                    <h1 className="hero-title">Hôtel Terrou-Bi, Dakar</h1>
                    <p className="hero-sub">
                      Séjours face à l’Atlantique et meilleures tables du Sénégal, avec Pass QR instantané et -15 % membre.
                    </p>
                    <div style={{ display: 'flex', gap: 10, marginTop: 18 }}>
                      <button className="btn-primary" onClick={() => setSelectedHotel(hotels[0])}>
                        Réserver un séjour
                      </button>
                      <button className="btn-linen" onClick={() => setView('restaurants')}>
                        Réserver une table
                      </button>
                    </div>
                  </div>
                </div>
              </section>
            ) : null}

            {/* Search & Filters */}
            <div className="search-bar">
              <div className="search-input-wrap">
                <Search size={18} color="var(--ink-muted)" />
                <input
                  className="search-input"
                  placeholder="Rechercher un hôtel, un restaurant, Almadies, Ngor, Saly..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>
              <div className="filter-chips">
                <button className={`chip ${sortBy === 'recommended' ? 'active' : ''}`} onClick={() => setSortBy('recommended')}>
                  Recommandés
                </button>
                <button className={`chip ${sortBy === 'rating' ? 'active' : ''}`} onClick={() => setSortBy('rating')}>
                  Mieux notés
                </button>
                <button className={`chip ${sortBy === 'price' ? 'active' : ''}`} onClick={() => setSortBy('price')}>
                  Prix croissant
                </button>
              </div>
            </div>

            {/* Hotels Grid */}
            {(view === 'discover' || view === 'hotels') && (
              <section className="section">
                <div className="section-header">
                  <div>
                    <h2 className="section-title">Destinations populaires · Hôtels</h2>
                    <p className="section-sub">Annulation gratuite, confirmation immédiate et remise membre -15 %</p>
                  </div>
                </div>
                <div className="cards-grid">
                  {filteredHotels.map((hotel) => {
                    const fav = favorites.includes(hotel.id);
                    return (
                      <article key={hotel.id} className="venue-card">
                        <div className="venue-img-wrap" onClick={() => setSelectedHotel(hotel)}>
                          <img src={hotel.image} alt={hotel.name} className="venue-img" />
                          <div className="venue-top-left">
                            <span className="pill-dark">{hotel.category}</span>
                          </div>
                          <div className="venue-top-right">
                            <span className="pill-rating">
                              <Star size={12} fill="var(--star)" color="var(--star)" /> {hotel.rating.toFixed(1)}
                            </span>
                            <button
                              className="icon-circle"
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleFavorite(hotel.id);
                              }}
                              aria-label="Favori"
                            >
                              <Heart size={15} fill={fav ? 'var(--primary)' : 'none'} />
                            </button>
                          </div>
                        </div>

                        <div className="venue-body">
                          <h3 className="venue-title" onClick={() => setSelectedHotel(hotel)}>
                            {hotel.name}
                          </h3>
                          <div className="venue-meta">
                            <MapPin size={14} /> {hotel.neighborhood}, {hotel.city}
                          </div>
                          <p className="venue-desc">{hotel.subtitle}</p>
                          <div className="venue-footer">
                            <div>
                              <div className="price-label">À partir de</div>
                              <div className="price-value">{formatFCFA(hotel.pricePerNight)} / nuit</div>
                            </div>
                            <button className="btn-primary" onClick={() => setSelectedHotel(hotel)}>
                              Réserver
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Restaurants Grid */}
            {(view === 'discover' || view === 'restaurants') && (
              <section className="section">
                <div className="section-header">
                  <div>
                    <h2 className="section-title">Tables disponibles ce soir</h2>
                    <p className="section-sub">Cliquez sur un créneau pour réserver et pré-commander vos plats</p>
                  </div>
                </div>
                <div className="cards-grid">
                  {filteredRestaurants.map((rest) => {
                    const fav = favorites.includes(rest.id);
                    return (
                      <article key={rest.id} className="venue-card">
                        <div className="venue-img-wrap" onClick={() => setSelectedRest({ rest })}>
                          <img src={rest.image} alt={rest.name} className="venue-img" />
                          <div className="venue-top-right">
                            <span className="pill-rating">
                              <Star size={12} fill="var(--star)" color="var(--star)" /> {rest.rating.toFixed(1)}
                            </span>
                            <button
                              className="icon-circle"
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleFavorite(rest.id);
                              }}
                              aria-label="Favori"
                            >
                              <Heart size={15} fill={fav ? 'var(--primary)' : 'none'} />
                            </button>
                          </div>
                        </div>

                        <div className="venue-body">
                          <h3 className="venue-title" onClick={() => setSelectedRest({ rest })}>
                            {rest.name}
                          </h3>
                          <div className="venue-meta">
                            <MapPin size={14} /> {rest.neighborhood}, {rest.city} · {rest.cuisineType}
                          </div>
                          <p className="venue-desc">{rest.description}</p>
                          <div className="slots-row">
                            {rest.availableSlots.slice(0, 4).map((slot, idx) => (
                              <button
                                key={slot}
                                className={`slot-btn ${idx === 0 ? 'primary' : ''}`}
                                onClick={() => setSelectedRest({ rest, slot })}
                              >
                                {slot}
                              </button>
                            ))}
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            )}
          </>
        )}

        {/* Bookings View */}
        {view === 'bookings' && (
          <section className="section">
            <div className="section-header">
              <div>
                <h2 className="section-title">Mes réservations</h2>
                <p className="section-sub">Accédez à vos Pass QR scannables et téléchargeables en PNG</p>
              </div>
            </div>
            <div className="cards-grid">
              {reservations.map((item) => (
                <article key={item.id} className="venue-card">
                  <div className="venue-body">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span className="chip">{item.kind === 'hotel' ? 'Hôtel' : 'Table'}</span>
                      <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--ink-muted)' }}>{item.code}</span>
                    </div>
                    <h3 className="venue-title" style={{ marginTop: 4 }}>{item.venueName}</h3>
                    <div className="venue-meta">
                      <Calendar size={14} /> {item.dateLabel} · {item.timeOrNights} · {item.guests} pers.
                    </div>
                    {item.totalPrice ? (
                      <div className="price-value">{formatFCFA(item.totalPrice)}</div>
                    ) : null}
                    <div style={{ marginTop: 6 }}>
                      <span className={item.status === 'cancelled' ? 'badge-danger' : 'badge-ok'}>
                        {item.status === 'upcoming'
                          ? 'À venir'
                          : item.status === 'completed'
                            ? 'Check-in validé'
                            : 'Annulée'}
                      </span>
                    </div>
                    {item.status === 'upcoming' ? (
                      <div className="venue-footer">
                        <button
                          className="btn-danger"
                          onClick={() =>
                            setReservations((prev) =>
                              prev.map((r) => (r.id === item.id ? { ...r, status: 'cancelled' } : r))
                            )
                          }
                        >
                          Annuler
                        </button>
                        <button className="btn-primary" onClick={() => setActiveTicket(item)}>
                          <QrCode size={15} /> Pass QR
                        </button>
                      </div>
                    ) : null}
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* Pro QR Scanner / Verification View */}
        {view === 'scanner' && (
          <section className="section" style={{ maxWidth: 560, margin: '40px auto' }}>
            <h2 className="section-title">Espace Pro · Vérification Pass QR</h2>
            <p className="section-sub" style={{ marginBottom: 20 }}>
              Contrôle hôtelier et restaurateur connecté à GuestHub (`POST /api/reservations/verify`).
            </p>
            <form onSubmit={handleVerifyQr} style={{ display: 'flex', gap: 10 }}>
              <input
                className="field-input"
                placeholder="Saisissez ou scannez une référence (ex. SD-RST-4821)"
                value={qrInput}
                onChange={(e) => setQrInput(e.target.value)}
              />
              <button type="submit" className="btn-primary">
                Vérifier
              </button>
            </form>

            {qrCheckResult ? (
              <div
                style={{
                  marginTop: 20,
                  padding: 20,
                  borderRadius: 'var(--radius-lg)',
                  border: '1px solid var(--border)',
                  background: '#fff',
                  boxShadow: 'var(--shadow-card)',
                }}
              >
                <span className={qrCheckResult.valid ? 'badge-ok' : 'badge-danger'}>
                  <CheckCircle2 size={14} /> {qrCheckResult.message}
                </span>
                <div style={{ marginTop: 12, fontWeight: 700, fontSize: 16 }}>
                  {qrCheckResult.code} — {qrCheckResult.venue}
                </div>
                {qrCheckResult.valid ? (
                  <button
                    className="btn-primary"
                    style={{ marginTop: 14 }}
                    onClick={() => handleCheckIn(qrCheckResult.code)}
                  >
                    Valider le check-in
                  </button>
                ) : null}
              </div>
            ) : null}
          </section>
        )}
      </main>

      <footer className="container footer">
        <span>Staydine Web · Hôtels & Tables d’exception au Sénégal</span>
        <span>Connecté à GuestHub API (Sanctum · Email OTP · TOTP 2FA)</span>
      </footer>

      {/* Modals */}
      {authModalOpen ? (
        <AuthSecurityModal
          user={user}
          onAuthSuccess={handleAuthSuccess}
          onUserUpdate={handleUserUpdate}
          onClose={() => setAuthModalOpen(false)}
        />
      ) : null}

      {selectedHotel ? (
        <HotelBookingModal
          hotel={selectedHotel}
          defaultAuthor={user?.name}
          onClose={() => setSelectedHotel(null)}
          onAddReview={handleAddHotelReview}
          onBooked={(res) => {
            setReservations((prev) => [res, ...prev]);
            setSelectedHotel(null);
            setActiveTicket(res);
          }}
        />
      ) : null}

      {selectedRest ? (
        <RestaurantBookingModal
          restaurant={selectedRest.rest}
          presetTime={selectedRest.slot}
          defaultAuthor={user?.name}
          onClose={() => setSelectedRest(null)}
          onAddReview={handleAddRestReview}
          onBooked={(res) => {
            setReservations((prev) => [res, ...prev]);
            setSelectedRest(null);
            setActiveTicket(res);
          }}
        />
      ) : null}

      {activeTicket ? (
        <QrPassModal reservation={activeTicket} onClose={() => setActiveTicket(null)} />
      ) : null}
    </div>
  );
}
