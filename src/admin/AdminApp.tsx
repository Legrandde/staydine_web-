import { useCallback, useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AdminSpace } from '../features/admin/AdminSpace';
import {
  adminLogoutApi,
  clearAdminSession,
  loadAdminSession,
  saveAdminSession,
  setSessionLostHandler,
  type AdminSession,
} from './adminApi';
import { AdminLogin } from './AdminLogin';

const EXPIRED_NOTICE = 'Votre session administrateur a expiré. Reconnectez-vous.';
/** setTimeout fires at once beyond 2^31 - 1 ms: re-check daily for very long sessions. */
const MAX_TIMER_MS = 24 * 60 * 60 * 1000;

/** Unauthenticated: back to the login page, remembering where the admin was going. */
function ToLogin() {
  const location = useLocation();
  return <Navigate to="/connexion" replace state={{ from: location.pathname + location.search }} />;
}

/** After sign-in, return to the page asked for (admin pages only). */
function AfterLogin() {
  const from = (useLocation().state as { from?: string } | null)?.from;
  return <Navigate to={from?.startsWith('/admin') ? from : '/admin'} replace />;
}

/**
 * Admin application root: own router, own session (sessionStorage, `expires_at`), own HTTP
 * client. Nothing here is shared with the public site's session.
 */
export function AdminApp() {
  const [session, setSession] = useState<AdminSession | null>(() => loadAdminSession());
  const [notice, setNotice] = useState('');

  const expire = useCallback(() => {
    clearAdminSession();
    setSession(null);
    setNotice(EXPIRED_NOTICE);
  }, []);

  // 401 `admin_session_required` (expired, revoked or replaced token) → sign out.
  useEffect(() => {
    setSessionLostHandler(expire);
    return () => setSessionLostHandler(null);
  }, [expire]);

  // Auto sign-out at `expires_at`.
  const expiresAt = session?.expires_at;
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!expiresAt) return;
    // NaN (unparsable date) counts as expired.
    const remaining = Math.max(0, Date.parse(expiresAt) - Date.now() || 0);
    const timer = setTimeout(() => (remaining > MAX_TIMER_MS ? setTick((n) => n + 1) : expire()), Math.min(remaining, MAX_TIMER_MS));
    return () => clearTimeout(timer);
  }, [expiresAt, expire, tick]);

  const signIn = (next: AdminSession) => {
    saveAdminSession(next);
    setNotice('');
    setSession(next);
  };

  const logout = async () => {
    await adminLogoutApi();
    setNotice('');
    setSession(null);
  };

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/connexion" element={session ? <AfterLogin /> : <AdminLogin notice={notice} onSignedIn={signIn} />} />
        <Route
          path="/admin/*"
          element={session ? <AdminSpace user={session.user} onLogout={() => void logout()} /> : <ToLogin />}
        />
        <Route path="*" element={<Navigate to={session ? '/admin' : '/connexion'} replace />} />
      </Routes>
    </BrowserRouter>
  );
}
