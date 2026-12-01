import { useState } from 'react';
import { AuthSecurityModal } from './components/AuthSecurityModal';
import { BookingsView, ProScannerView } from './components/BookingsViews';
import { HotelDetailPage } from './components/HotelDetailPage';
import { LandingView } from './components/LandingView';
import { SiteFooter, SiteHeader, type ActiveView } from './components/Layout';
import { ListingView, type SortBy } from './components/ListingView';
import { QrPassModal } from './components/QrPassModal';
import { RestaurantDetailPage } from './components/RestaurantDetailPage';
import { Alert, Button, Container } from './components/ui';
import { useAppData, useSession } from './hooks/useAppData';
import { usePayment } from './hooks/usePayment';
import { isOnlineMethod } from './api/payments';
import { scrollToTop } from './lib/utils';
import type { Hotel, Reservation, Restaurant } from './types';

type Selection = { kind: 'hotel'; id: string } | { kind: 'restaurant'; id: string; slot?: string } | null;

export default function App() {
  const session = useSession();
  const data = useAppData();
  const { user } = session;

  const [view, setView] = useState<ActiveView>('discover');
  const [selection, setSelection] = useState<Selection>(null);
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortBy>('recommended');
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const payments = usePayment(data.patchReservations);
  // Store the id only so the pass reflects live updates (payment polling, cancellation).
  const [activeTicketId, setActiveTicketId] = useState<string | null>(null);
  const activeTicket = data.reservations.find((r) => r.id === activeTicketId);
  const showPass = (res: Reservation) => setActiveTicketId(res.id);

  const selectedHotel = selection?.kind === 'hotel' ? data.hotels.find((h) => h.id === selection.id) : undefined;
  const selectedRest =
    selection?.kind === 'restaurant' ? data.restaurants.find((r) => r.id === selection.id) : undefined;

  const navigateTo = (next: ActiveView) => {
    setSelection(null);
    setView(next);
    scrollToTop();
  };

  const openHotel = (hotel: Hotel) => {
    setSelection({ kind: 'hotel', id: hotel.id });
    scrollToTop();
  };

  const openRestaurant = (rest: Restaurant, slot?: string) => {
    setSelection({ kind: 'restaurant', id: rest.id, slot });
    scrollToTop();
  };

  const closeDetail = () => {
    setSelection(null);
    scrollToTop();
  };

  const handleBooked = (res: Reservation) => {
    data.addReservation(res);
    setSelection(null);
    setView('bookings');
    setActiveTicketId(res.id);
    if (isOnlineMethod(res.paymentMethod)) payments.start(res);
  };

  const logout = async () => {
    await session.logout();
    data.resetReservations();
    setActiveTicketId(null);
  };

  const scrollToPartner = () => {
    const scroll = () => document.getElementById('partenaires')?.scrollIntoView({ behavior: 'smooth' });
    setSelection(null);
    if (view !== 'discover') {
      setView('discover');
      setTimeout(scroll, 60);
    } else {
      scroll();
    }
  };

  const activeTab: ActiveView = selectedHotel ? 'hotels' : selectedRest ? 'restaurants' : view;
  const openAuth = () => setAuthModalOpen(true);
  // Booking refused for a missing/expired token: drop the stale session, then show the login form.
  const requireLogin = async () => {
    if (user) await logout();
    openAuth();
  };

  let content;
  if (selectedHotel) {
    content = (
      <HotelDetailPage
        key={selectedHotel.id}
        hotel={selectedHotel}
        isFavorite={data.favorites.includes(selectedHotel.id)}
        defaultAuthor={user?.name}
        onBack={closeDetail}
        onToggleFavorite={data.toggleFavorite}
        onAddReview={data.addHotelReview}
        onBooked={handleBooked}
        onRequireAuth={requireLogin}
      />
    );
  } else if (selectedRest) {
    content = (
      <RestaurantDetailPage
        key={selectedRest.id}
        restaurant={selectedRest}
        presetTime={selection?.kind === 'restaurant' ? selection.slot : undefined}
        isFavorite={data.favorites.includes(selectedRest.id)}
        defaultAuthor={user?.name}
        onBack={closeDetail}
        onToggleFavorite={data.toggleFavorite}
        onAddReview={data.addRestaurantReview}
        onBooked={handleBooked}
        onRequireAuth={requireLogin}
      />
    );
  } else if (view === 'discover') {
    content = (
      <LandingView
        hotels={data.hotels}
        restaurants={data.restaurants}
        favorites={data.favorites}
        isLoggedIn={Boolean(user)}
        onToggleFavorite={data.toggleFavorite}
        onSelectHotel={openHotel}
        onSelectRestaurant={openRestaurant}
        onOpenAuth={openAuth}
        onOpenProSpace={() => navigateTo('scanner')}
        onSearchSubmit={({ mode, destination }) => {
          setQuery(destination);
          navigateTo(mode);
        }}
      />
    );
  } else if (view === 'hotels' || view === 'restaurants') {
    content = (
      <ListingView
        mode={view}
        hotels={data.hotels}
        restaurants={data.restaurants}
        favorites={data.favorites}
        query={query}
        sortBy={sortBy}
        onQueryChange={setQuery}
        onSortChange={setSortBy}
        onToggleFavorite={data.toggleFavorite}
        onSelectHotel={openHotel}
        onSelectRestaurant={openRestaurant}
      />
    );
  } else if (view === 'bookings') {
    content = (
      <BookingsView
        reservations={data.reservations}
        onCancel={(id) =>
          data.cancelReservation(id).catch((err: Error) => window.alert(err.message))
        }
        onShowPass={showPass}
        paymentBusyId={payments.busyId}
        onPay={payments.start}
        onRefreshPayment={payments.refresh}
      />
    );
  } else {
    content = <ProScannerView onCheckedIn={data.markCheckedIn} />;
  }

  return (
    <div>
      <SiteHeader
        activeTab={activeTab}
        user={user}
        upcomingCount={data.reservations.filter((r) => r.status === 'upcoming').length}
        onNavigate={navigateTo}
        onPartner={scrollToPartner}
        onOpenAuth={openAuth}
        onLogout={logout}
      />

      <main>
        <Container>
          {payments.returnNotice ? (
            <Alert tone={payments.returnNotice.tone} className="mt-6 justify-between">
              <span>{payments.returnNotice.message}</span>
              <Button variant="ghost" size="xs" onClick={payments.dismissReturnNotice}>
                Fermer
              </Button>
            </Alert>
          ) : null}
          {content}
        </Container>
      </main>

      <SiteFooter onNavigate={navigateTo} onPartner={scrollToPartner} />

      {authModalOpen ? (
        <AuthSecurityModal
          user={user}
          onAuthSuccess={session.login}
          onUserUpdate={session.updateUser}
          onClose={() => setAuthModalOpen(false)}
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
    </div>
  );
}
