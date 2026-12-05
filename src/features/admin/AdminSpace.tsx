import { useEffect, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { fetchAdminVenues } from '../../api/spaces';
import { RequireRole } from '../../app/guards';
import type { AuthUser } from '../../types';
import { ClaimsPages } from '../claims/ClaimsPages';
import { AdminCommissionsPage } from './AdminCommissionsPage';
import { AdminLayout } from './AdminLayout';
import { AdminOverviewPage } from './AdminOverviewPage';
import { AdminPaymentsPage, AdminReservationsPage } from './AdminTransactionsPages';
import { AdminUsersPage } from './AdminUsersPage';
import { AdminVenuesPage } from './AdminVenuesPage';

/** Full-screen Admin Backoffice, mounted on `/admin/*` (role re-checked with GET /me). */
export function AdminSpace({
  user,
  onUserUpdate,
  onLogout,
}: {
  user: AuthUser | null;
  onUserUpdate: (user: AuthUser) => void;
  onLogout: () => void;
}) {
  const [pendingCount, setPendingCount] = useState(0);

  useEffect(() => {
    if (!user || user.role !== 'admin') return;
    fetchAdminVenues('pending')
      .then((list) => setPendingCount(list.length))
      .catch(() => undefined);
  }, [user]);

  return (
    <RequireRole user={user} roles={['admin']} onUserUpdate={onUserUpdate}>
      <AdminLayout user={user} pendingCount={pendingCount} onLogout={onLogout}>
        <Routes>
          <Route index element={<AdminOverviewPage onPendingCountChange={setPendingCount} />} />
          <Route path="validation" element={<AdminVenuesPage defaultStatus="pending" />} />
          <Route path="etablissements" element={<AdminVenuesPage />} />
          <Route path="reservations" element={<AdminReservationsPage />} />
          <Route path="paiements" element={<AdminPaymentsPage />} />
          <Route path="commissions" element={<AdminCommissionsPage />} />
          <Route path="reclamations/*" element={<ClaimsPages space="admin" base="/admin/reclamations" />} />
          <Route path="utilisateurs" element={<AdminUsersPage currentUserId={user?.id ?? 0} />} />
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Routes>
      </AdminLayout>
    </RequireRole>
  );
}
