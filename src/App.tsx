import { useState } from 'react';
import { WifiOff } from 'lucide-react';
import { Navigate, Outlet, Route, Routes, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { AddEstablishmentPage } from './components/AddEstablishmentPage';
import { AuthModal } from './components/AuthModal';
import { AuthPage, type ActorRole } from './components/AuthPage';
import { BookingsView } from './components/BookingsViews';
import { ChangeBookingModal } from './features/booking/ChangeBookingModal';
import { ManageBookingPage } from './features/manage/ManageBookingPage';
import { HotelDetailPage } from './components/HotelDetailPage';
import { HotelRoomsPage } from './components/HotelRoomsPage';
import { LandingView } from './components/LandingView';
import { SiteFooter, SiteHeader, type ActiveView } from './components/Layout';
import { ListingView, type SortBy } from './components/ListingView';
import { QrPassModal } from './components/QrPassModal';
import { RestaurantDetailPage } from './components/RestaurantDetailPage';
import { Alert, Button, ConfirmModal, Container } from './components/ui';
import { isOnlineMethod, releaseCheckoutWindow } from './api/payments';
import { GoogleOneTap, GoogleSignInButton, GoogleSignInFeedback } from './features/auth/GoogleSignIn';
import { useGoogleSignIn } from './features/auth/useGoogleSignIn';
import { disableGoogleAutoSelect, isGoogleSignInConfigured } from './features/auth/googleIdentity';
import { AccountSpace, FavoritesPage, ProScannerView, ProSpace, SpaceSuspense } from './app/lazySpaces';
import { AdminRedirect } from './app/AdminRedirect';
import { buildCancellationMessage } from './features/booking/confirmCancellation';
import { useAppData, useSession } from './hooks/useAppData';
import { usePayment } from './hooks/usePayment';
import { rememberReturnPath, scrollToTop, takeReturnPath } from './lib/utils';
import type { Hotel, Reservation, Restaurant } from './types';
import { favKey, useFavorites } from './hooks/useFavorites';
import { useRecentSearches } from './hooks/useRecentSearches';
import type { TableSearch } from './features/search/tableSearch';

const VIEW_PATH: Record<ActiveView, string> = {
  discover: '/',
  hotels: '/hotels',
  restaurants: '/restaurants',
  bookings: '/compte/reservations',
  scanner: '/pro/check-in',
};

function activeTabFromPath(pathname: string): ActiveView {
  if (pathname.startsWith('/hotels')) return 'hotels';
  if (pathname.startsWith('/restaurants')) return 'restaurants';
  if (pathname.startsWith('/compte/reservations')) return 'bookings';
  if (pathname.startsWith('/pro')) return 'scanner';
  return 'discover';
}

function HotelRoute({
  hotels,
  favorites,
  onBack,
  onViewRooms,
  onToggleFavorite,
}: {
  hotels: Hotel[];
  favorites: string[];
  onBack: () => void;
  onViewRooms: (hotelId: string) => void;
  onToggleFavorite: (id: string) => void;
}) {
  const { id } = useParams();
  const hotel = hotels.find((h) => h.id === id);
  if (!hotel) return <Navigate to="/hotels" replace />;
  return (
    <HotelDetailPage
      key={hotel.id}
      hotel={hotel}
      isFavorite={favorites.includes(favKey('hotel', hotel.id))}
      onBack={onBack}
      onViewRooms={() => onViewRooms(hotel.id)}
      onToggleFavorite={onToggleFavorite}
    />
  );
}

function HotelRoomsRoute({
  hotels,
  onBackToHotel,
  onBooked,
  onRequireAuth,
}: {
  hotels: Hotel[];
  onBackToHotel: (hotelId: string) => void;
  onBooked: (res: Reservation) => void;
  onRequireAuth: (mode?: 'login' | 'register') => void;
}) {
  const { id } = useParams();
  const hotel = hotels.find((h) => h.id === id);
  if (!hotel) return <Navigate to="/hotels" replace />;
  return (
    <HotelRoomsPage
      key={hotel.id}
      hotel={hotel}
      onBackToHotel={() => onBackToHotel(hotel.id)}
      onBooked={onBooked}
      onRequireAuth={onRequireAuth}
    />
  );
}

function RestaurantRoute({
  restaurants,
  favorites,
  onBack,
  onToggleFavorite,
  onBooked,
  onRequireAuth,
}: {
  restaurants: Restaurant[];
  favorites: string[];
  onBack: () => void;
  onToggleFavorite: (id: string) => void;
  onBooked: (res: Reservation) => void;
  onRequireAuth: (mode?: 'login' | 'register') => void;
}) {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const restaurant = restaurants.find((r) => r.id === id);
  if (!restaurant) return <Navigate to="/restaurants" replace />;
  return (
    <RestaurantDetailPage
      key={restaurant.id}
      restaurant={restaurant}
      presetTime={searchParams.get('slot') || undefined}
      presetDate={searchParams.get('date') || undefined}
      presetGuests={Number(searchParams.get('guests')) || undefined}
      isFavorite={favorites.includes(favKey('restaurant', restaurant.id))}
      onBack={onBack}
      onToggleFavorite={onToggleFavorite}
      onBooked={onBooked}
      onRequireAuth={onRequireAuth}
    />
  );
}

export default function App() {
  const navigate = useNavigate();
  const location = useLocation();
  const session = useSession();
  const { user } = session;
  const data = useAppData(Boolean(user));
  const favs = useFavorites(Boolean(user));
  const recent = useRecentSearches(Boolean(user));

  // Google One Tap / button: GuestHub verifies the ID token, then the session opens like a login.
  const google = useGoogleSignIn((token, signedInUser) => {
    session.login(token, signedInUser);
    if (/^\/(connexion|inscription)/.test(location.pathname)) {
      navigate(takeReturnPath() ?? '/compte', { replace: true });
      scrollToTop();
    }
  });
  const googleUi = (
    <>
      <GoogleOneTap enabled={!user} />
      <GoogleSignInFeedback state={google} />
    </>
  );

  const [query, setQuery] = useState('');
  // Restaurant search criteria (date, time, party): full restaurants are hidden while set.
  const [tableSearch, setTableSearch] = useState<TableSearch | null>(null);
  const [sortBy, setSortBy] = useState<SortBy>('recommended');
  const [cancelError, setCancelError] = useState('');
  const [pendingCancel, setPendingCancel] = useState<{ reservation: Reservation; message: string } | null>(null);
  const [changingBooking, setChangingBooking] = useState<Reservation | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [offlineDismissed, setOfflineDismissed] = useState(false);

  const payments = usePayment(data.patchReservations);
  // Store the id only so the pass reflects live updates (payment polling, cancellation).
  const [activeTicketId, setActiveTicketId] = useState<string | null>(null);
  const activeTicket = data.reservations.find((r) => r.id === activeTicketId);
  const showPass = (res: Reservation) => setActiveTicketId(res.id);

  const navigateTo = (next: ActiveView) => {
    navigate(VIEW_PATH[next]);
    scrollToTop();
  };

  const openHotel = (hotel: Hotel) => {
    navigate(`/hotels/${encodeURIComponent(hotel.id)}`);
    scrollToTop();
  };

  const openRestaurant = (rest: Restaurant, slot?: string) => {
    const params = new URLSearchParams();
    if (slot) params.set('slot', slot);
    // Coming from a search with a date and a party: the page opens on the same criteria.
    if (slot && tableSearch && slot === tableSearch.time) {
      params.set('date', tableSearch.date);
      params.set('guests', String(tableSearch.guests));
    }
    const qs = params.toString() ? `?${params.toString()}` : '';
    navigate(`/restaurants/${encodeURIComponent(rest.id)}${qs}`);
    scrollToTop();
  };

  const handleBooked = (res: Reservation) => {
    data.addReservation(res);
    navigate('/compte/reservations');
    scrollToTop();
    setActiveTicketId(res.id);
    // Checkout opens only when GuestHub asks for the payment now (`payment_pending`); a booking
    // awaiting the venue's confirmation (`availability_checked`) is not paid yet. Older API (no rule): online methods pay at once.
    const payNow = res.paymentPolicy || res.state === 'availability_checked' ? res.state === 'payment_pending' : true;
    if (payNow && isOnlineMethod(res.paymentMethod)) payments.start(res);
    else releaseCheckoutWindow();
  };

  const logout = async () => {
    await session.logout();
    disableGoogleAutoSelect();
    data.resetReservations();
    favs.resetFavorites();
    setActiveTicketId(null);
  };

  /** Account erased server-side (tokens revoked): drop the local session and go home. */
  const onAccountDeleted = () => {
    session.clearSession();
    data.resetReservations();
    favs.resetFavorites();
    setActiveTicketId(null);
    navigate('/', { replace: true });
  };

  const openAddEstablishment = () => {
    navigate('/ajouter-etablissement');
    scrollToTop();
  };

  const activeTab = activeTabFromPath(location.pathname);
  const openAuth = () => {
    navigate(user ? '/compte' : '/connexion');
    scrollToTop();
  };
  const openRegister = () => {
    navigate('/inscription');
    scrollToTop();
  };

  /** Booking needs a session: open the sign-in modal on top of the current page (the guest stays on the venue). */
  const [authModal, setAuthModal] = useState<'login' | 'register' | null>(null);
  /** Registration happens on its own page; the guest comes back to this venue afterwards. */
  const openRegisterFromBooking = () => {
    setAuthModal(null);
    rememberReturnPath(location.pathname + location.search);
    openRegister();
  };
  const requireLogin = async (mode: 'login' | 'register' = 'login') => {
    if (user) await logout(); // stale session (401): sign in again
    if (mode === 'register') return openRegisterFromBooking();
    setAuthModal('login');
  };
  const authModalUi =
    authModal && !user ? (
      <AuthModal
        initialMode={authModal}
        onAuthenticated={session.login}
        onUserUpdate={session.updateUser}
        onPartner={() => {
          setAuthModal(null);
          openAddEstablishment();
        }}
        onRegisterPage={openRegisterFromBooking}
        onClose={() => setAuthModal(null)}
      />
    ) : null;

  const isAuthRoute =
    location.pathname === '/connexion' ||
    location.pathname === '/inscription' ||
    location.pathname === '/inscription/hotel' ||
    location.pathname === '/inscription/restaurant';

  if (location.pathname.startsWith('/pro')) {
    return (
      <>
        <SpaceSuspense>
        <Routes>
          <Route
            path="/pro/*"
            element={
              <ProSpace
                user={user}
                onUserUpdate={session.updateUser}
                onLogout={logout}
                  checkIn={
                    <SpaceSuspense>
                      <ProScannerView reservations={data.reservations} onCheckedIn={data.markCheckedIn} />
                    </SpaceSuspense>
                  }
              />
            }
          />
        </Routes>
        </SpaceSuspense>
        {googleUi}
      </>
    );
  }

  // The back office is a separate application (admin/ entry, own login with 2FA): never bundled here.
  if (location.pathname === '/admin' || location.pathname.startsWith('/admin/')) {
    return <AdminRedirect />;
  }

  if (location.pathname === '/ajouter-etablissement') {
    return (
      <AddEstablishmentPage
        onBack={() => {
          navigate('/');
          scrollToTop();
        }}
        onCreateAccount={(type) => {
          navigate(type === 'hotel' ? '/inscription/hotel' : '/inscription/restaurant');
          scrollToTop();
        }}
      />
    );
  }

  if (isAuthRoute) {
    const initialMode = location.pathname.startsWith('/inscription') ? 'register' : 'login';
    const initialRole: ActorRole =
      location.pathname === '/inscription/hotel'
        ? 'hotel'
        : location.pathname === '/inscription/restaurant'
          ? 'restaurant'
          : 'client';

    return (
      <>
        <AuthPage
          key={location.pathname}
          initialMode={initialMode}
          initialRole={initialRole}
          user={user}
          onAuthSuccess={session.login}
          onUserUpdate={session.updateUser}
          googleButton={isGoogleSignInConfigured ? <GoogleSignInButton /> : null}
          onBack={() => {
            navigate(takeReturnPath() ?? '/');
            scrollToTop();
          }}
          onNavigateAuth={(nextMode, nextRole) => {
            if (nextMode === 'login') navigate('/connexion', { replace: true });
            else if (nextRole === 'hotel') navigate('/inscription/hotel', { replace: true });
            else if (nextRole === 'restaurant') navigate('/inscription/restaurant', { replace: true });
            else navigate('/inscription', { replace: true });
          }}
        />
        {googleUi}
      </>
    );
  }

  return (
    <div>
      <SiteHeader
        activeTab={activeTab}
        user={user}
        upcomingCount={data.reservations.filter((r) => r.status === 'upcoming').length}
        onNavigate={navigateTo}
        onPartner={openAddEstablishment}
        onOpenAuth={openAuth}
        onOpenRegister={openRegister}
        onLogout={logout}
      />

      <main>
        {(data.isOffline && !offlineDismissed) || payments.returnNotice ? (
          <Container>
            {data.isOffline && !offlineDismissed ? (
              <Alert tone="warning" className="my-5 justify-between">
                <span className="inline-flex items-center gap-2">
                  <WifiOff size={16} aria-hidden />
                  Vérifiez votre connexion internet : les établissements n’ont pas pu être chargés.
                </span>
                <Button variant="ghost" onClick={() => setOfflineDismissed(true)}>
                  Fermer
                </Button>
              </Alert>
            ) : null}

            {payments.returnNotice ? (
              <Alert tone={payments.returnNotice.tone} className="my-5 justify-between">
                <span>{payments.returnNotice.message}</span>
                <Button variant="ghost" onClick={payments.dismissReturnNotice}>
                  Fermer
                </Button>
              </Alert>
            ) : null}
          </Container>
        ) : null}

        <SpaceSuspense>
        <Routes>
          <Route
            path="/"
            element={
              <LandingView
                hotels={data.hotels}
                restaurants={data.restaurants}
                favorites={favs.favorites}
                isLoggedIn={Boolean(user)}
                onToggleFavorite={favs.toggleFavorite}
                onSelectHotel={openHotel}
                onSelectRestaurant={openRestaurant}
                onOpenAuth={openAuth}
                onAddEstablishment={openAddEstablishment}
                recentSearches={recent.searches}
                onRemoveSearch={recent.remove}
                onClearSearches={recent.clear}
                onSearchSubmit={({ mode, destination, table }) => {
                  recent.record({ query: destination, type: mode === 'hotels' ? 'hotel' : 'restaurant' });
                  setQuery(destination);
                  if (mode === 'restaurants') setTableSearch(table ?? null);
                  navigateTo(mode);
                }}
              />
            }
          />
          <Route
            element={
              <Container>
                <Outlet />
              </Container>
            }
          >
            <Route
              path="/hotels"
              element={
                <ListingView
                  mode="hotels"
                  hotels={data.hotels}
                  restaurants={data.restaurants}
                  favorites={favs.favorites}
                  query={query}
                  sortBy={sortBy}
                  onQueryChange={setQuery}
                  onSortChange={setSortBy}
                  onToggleFavorite={favs.toggleFavorite}
                  onSelectHotel={openHotel}
                  onSelectRestaurant={openRestaurant}
                />
              }
            />
            <Route
              path="/hotels/:id"
              element={
                <HotelRoute
                  hotels={data.hotels}
                  favorites={favs.favorites}
                  onBack={() => navigate('/hotels')}
                  onViewRooms={(hotelId) => {
                    navigate(`/hotels/${encodeURIComponent(hotelId)}/chambres`);
                    scrollToTop();
                  }}
                  onToggleFavorite={favs.toggleFavorite}
                />
              }
            />
            <Route
              path="/hotels/:id/chambres"
              element={
                <HotelRoomsRoute
                  hotels={data.hotels}
                  onBackToHotel={(hotelId) => {
                    navigate(`/hotels/${encodeURIComponent(hotelId)}`);
                    scrollToTop();
                  }}
                  onBooked={handleBooked}
                  onRequireAuth={requireLogin}
                />
              }
            />
            <Route
              path="/restaurants"
              element={
                <ListingView
                  mode="restaurants"
                  hotels={data.hotels}
                  restaurants={data.restaurants}
                  favorites={favs.favorites}
                  query={query}
                  sortBy={sortBy}
                  onQueryChange={setQuery}
                  onSortChange={setSortBy}
                  onToggleFavorite={favs.toggleFavorite}
                  onSelectHotel={openHotel}
                  onSelectRestaurant={openRestaurant}
                  tableSearch={tableSearch}
                  onTableSearchChange={setTableSearch}
                />
              }
            />
            <Route
              path="/restaurants/:id"
              element={
                <RestaurantRoute
                  restaurants={data.restaurants}
                  favorites={favs.favorites}
                  onBack={() => navigate(-1)}
                  onToggleFavorite={favs.toggleFavorite}
                  onBooked={handleBooked}
                  onRequireAuth={requireLogin}
                />
              }
            />
            <Route path="/reservations" element={<Navigate to="/compte/reservations" replace />} />
            <Route path="/gerer-ma-reservation" element={<ManageBookingPage />} />
            <Route
              path="/compte/*"
              element={
                <AccountSpace
                  user={user}
                  reservations={data.reservations}
                  onUserUpdate={session.updateUser}
                  onAccountDeleted={onAccountDeleted}
                  favorites={
                      <SpaceSuspense>
                    <FavoritesPage
                      hotels={data.hotels}
                      restaurants={data.restaurants}
                      favorites={favs.favorites}
                      onToggleFavorite={favs.toggleFavorite}
                      onOpenHotel={openHotel}
                      onOpenRestaurant={openRestaurant}
                      searches={recent.searches}
                      onPickSearch={(s) => {
                        setQuery(s.query);
                        navigateTo(s.type === 'restaurant' ? 'restaurants' : 'hotels');
                      }}
                      onRemoveSearch={recent.remove}
                      onClearSearches={recent.clear}
                    />
                      </SpaceSuspense>
                  }
                  bookings={
                    <BookingsView
                      reservations={data.reservations}
                      syncing={data.syncingBookings}
                      cancelError={cancelError}
                      onDismissCancelError={() => setCancelError('')}
                      onCancel={async (id) => {
                        const reservation = data.reservations.find((r) => r.id === id);
                        if (!reservation) return;
                        setCancelError('');
                        const message = await buildCancellationMessage(reservation);
                        setPendingCancel({ reservation, message });
                      }}
                      onChange={setChangingBooking}
                      onShowPass={showPass}
                      paymentBusyId={payments.busyId}
                      onPay={payments.start}
                      onRefreshPayment={payments.refresh}
                    />
                  }
                />
              }
            />
            <Route
              path="/pro/*"
              element={
                <ProSpace
                  user={user}
                  onUserUpdate={session.updateUser}
                  onLogout={logout}
                    checkIn={
                      <SpaceSuspense>
                        <ProScannerView reservations={data.reservations} onCheckedIn={data.markCheckedIn} />
                      </SpaceSuspense>
                    }
                />
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
        </SpaceSuspense>
      </main>

      <SiteFooter
        onNavigate={navigateTo}
        onPartner={openAddEstablishment}
        onOpenAuth={openAuth}
        onOpenRegisterRole={(role) => {
          navigate(role === 'hotel' ? '/inscription/hotel' : '/inscription/restaurant');
          scrollToTop();
        }}
      />

      {changingBooking ? (
        <ChangeBookingModal
          reservation={changingBooking}
          onClose={() => setChangingBooking(null)}
          onChanged={data.reloadReservations}
        />
      ) : null}

      {pendingCancel ? (
        <ConfirmModal
          title="Annuler la réservation"
          message={pendingCancel.message}
          confirmLabel="Annuler la réservation"
          cancelLabel="Conserver"
          busy={cancelling}
          onConfirm={() => {
            const id = pendingCancel.reservation.id;
            setCancelling(true);
            setCancelError('');
            data
              .cancelReservation(id)
              .catch((err: unknown) =>
                setCancelError(err instanceof Error ? err.message : 'Annulation impossible.')
              )
              .finally(() => {
                setCancelling(false);
                setPendingCancel(null);
              });
          }}
          onCancel={() => setPendingCancel(null)}
        />
      ) : null}

      {activeTicket ? (
        <QrPassModal
          reservation={activeTicket}
          paymentBusy={payments.busyId === activeTicket.id}
          onPay={payments.start}
          onRefreshPayment={payments.refresh}
          onClose={() => setActiveTicketId(null)}
        />
      ) : null}
      {authModalUi}
      {googleUi}
    </div>
  );
}
