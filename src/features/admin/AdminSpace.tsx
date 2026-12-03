import { Navigate, Route, Routes } from 'react-router-dom';
import { RequireRole } from '../../app/guards';
import { SpaceLayout } from '../../components/space/SpaceLayout';
import { SPACES } from '../../config/spaces';
import type { AuthUser } from '../../types';
import { AdminUsersPage } from './AdminUsersPage';
import { AdminVenuesPage } from './AdminVenuesPage';
import { AdminCommissionsPage } from './AdminCommissionsPage';
import { ClaimsPages } from '../claims/ClaimsPages';
import { AdminPaymentsPage, AdminReservationsPage } from './AdminTransactionsPages';

/** Admin space, mounted on `/admin/*` (role re-checked with GET /me; the API enforces role:admin). */
export function AdminSpace({ user, onUserUpdate }: { user: AuthUser | null; onUserUpdate: (user: AuthUser) => void }) {
  return (
    <RequireRole user={user} roles={['admin']} onUserUpdate={onUserUpdate}>
      <SpaceLayout space={SPACES.admin} user={user}>
        <Routes>
          <Route index element={<AdminVenuesPage defaultStatus="pending" />} />
          <Route path="etablissements" element={<AdminVenuesPage />} />
          <Route path="reservations" element={<AdminReservationsPage />} />
          <Route path="paiements" element={<AdminPaymentsPage />} />
          <Route path="commissions" element={<AdminCommissionsPage />} />
          <Route path="reclamations/*" element={<ClaimsPages space="admin" base="/admin/reclamations" />} />
          <Route path="utilisateurs" element={<AdminUsersPage currentUserId={user?.id ?? 0} />} />
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Routes>
      </SpaceLayout>
    </RequireRole>
  );
}
