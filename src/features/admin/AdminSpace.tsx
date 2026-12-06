import { useEffect, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { fetchAdminVenues } from '../../api/spaces';
import type { AuthUser } from '../../types';
import { ClaimsPages } from '../claims/ClaimsPages';
import { AdminAuditLogPage } from './AdminAuditLogPage';
import { AdminCommissionsPage } from './AdminCommissionsPage';
import { AdminLayout } from './AdminLayout';
import { AdminOverviewPage } from './AdminOverviewPage';
import { AdminPaymentsPage, AdminReservationsPage } from './AdminTransactionsPages';
import { AdminUsersPage } from './AdminUsersPage';
import { AdminVenuesPage } from './AdminVenuesPage';

/**
 * Admin back office routes, mounted on `/admin/*` by the separate admin application
 * (src/admin/AdminApp.tsx) once its own session (2FA login) is open. GuestHub enforces the role.
 */
export function AdminSpace({ user, onLogout }: { user: AuthUser; onLogout: () => void }) {
  const [pendingCount, setPendingCount] = useState(0);

  useEffect(() => {
    fetchAdminVenues('pending')
      .then((list) => setPendingCount(list.length))
      .catch(() => undefined);
  }, []);

  return (
    <AdminLayout user={user} pendingCount={pendingCount} onLogout={onLogout}>
      <Routes>
        <Route index element={<AdminOverviewPage onPendingCountChange={setPendingCount} />} />
        <Route path="validation" element={<AdminVenuesPage defaultStatus="pending" />} />
        <Route path="etablissements" element={<AdminVenuesPage />} />
        <Route path="reservations" element={<AdminReservationsPage />} />
        <Route path="paiements" element={<AdminPaymentsPage />} />
        <Route path="commissions" element={<AdminCommissionsPage />} />
        <Route path="reclamations/*" element={<ClaimsPages space="admin" base="/admin/reclamations" />} />
        <Route path="utilisateurs" element={<AdminUsersPage currentUserId={user.id} />} />
        <Route path="journal" element={<AdminAuditLogPage />} />
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Routes>
    </AdminLayout>
  );
}
