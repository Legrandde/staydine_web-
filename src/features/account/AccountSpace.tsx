import type { ReactNode } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { RequireAuth } from '../../app/guards';
import { SecurityPanel } from '../../components/SecurityPanel';
import { SpaceLayout } from '../../components/space/SpaceLayout';
import { SPACES } from '../../config/spaces';
import type { AuthUser, Reservation } from '../../types';
import { AccountOverview, AccountProfilePage } from './AccountPages';
import { NotificationsPage } from './NotificationsPage';
import { MyReviewsPage } from '../reviews/MyReviewsPage';
import { MyVenuesPage } from './MyVenuesPage';
import { ClaimsPages } from '../claims/ClaimsPages';
import { MessagesPages } from '../messages/MessagesPages';

/** Client space, mounted on `/compte/*`. */
export function AccountSpace({
  user,
  reservations,
  bookings,
  favorites,
  onUserUpdate,
  onAccountDeleted,
}: {
  user: AuthUser | null;
  reservations: Reservation[];
  /** The bookings list element (owned by App: payments, pass modal, cancellation). */
  bookings: ReactNode;
  /** Saved venues + recent searches (owned by App: catalog and favorites state). */
  favorites: ReactNode;
  onUserUpdate: (user: AuthUser) => void;
  onAccountDeleted: () => Promise<void> | void;
}) {
  const location = useLocation();
  const notice = (location.state as { notice?: string } | null)?.notice;

  return (
    <RequireAuth user={user}>
      {user ? (
        <SpaceLayout space={SPACES.account} user={user}>
          <Routes>
            <Route index element={<AccountOverview user={user} reservations={reservations} notice={notice} />} />
            <Route path="reservations" element={bookings} />
            <Route path="favoris" element={favorites} />
            <Route path="notifications" element={<NotificationsPage />} />
            <Route path="avis" element={<MyReviewsPage />} />
            <Route path="etablissements" element={<MyVenuesPage />} />
            <Route path="messages/*" element={<MessagesPages space="guest" base="/compte/messages" />} />
            <Route path="reclamations/*" element={<ClaimsPages space="guest" base="/compte/reclamations" reservations={reservations} />} />
            <Route
              path="profil"
              element={<AccountProfilePage user={user} onUserUpdate={onUserUpdate} onAccountDeleted={onAccountDeleted} />}
            />
            <Route path="securite" element={<SecurityPanel user={user} onUserUpdate={onUserUpdate} />} />
            <Route path="*" element={<Navigate to="/compte" replace />} />
          </Routes>
        </SpaceLayout>
      ) : null}
    </RequireAuth>
  );
}
