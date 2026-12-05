import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { isUnauthorized } from '../api/client';
import { fetchMe } from '../api/spaces';
import { Alert, Button } from '../components/ui';
import type { AuthUser, UserRole } from '../types';

/** Signed-in only; otherwise go to the login page and remember where the user was going. */
export function RequireAuth({ user, children }: { user: AuthUser | null; children: ReactNode }) {
  const location = useLocation();
  if (!user) return <Navigate to="/connexion" replace state={{ from: location.pathname }} />;
  return children;
}

type RoleCheck = 'checking' | 'allowed' | 'denied' | 'signed-out' | 'error';

/**
 * Role-gated space. The role is re-read from `GET /me` on entry (never trusted from localStorage).
 * UX only: GuestHub enforces the role and venue ownership on every call.
 */
export function RequireRole({
  user,
  roles,
  onUserUpdate,
  children,
}: {
  user: AuthUser | null;
  roles: UserRole[];
  onUserUpdate: (user: AuthUser) => void;
  children: ReactNode;
}) {
  const [check, setCheck] = useState<RoleCheck>('checking');
  const [attempt, setAttempt] = useState(0);
  const onUpdate = useRef(onUserUpdate);
  const rolesKey = roles.join(',');
  const userId = user?.id;

  useEffect(() => {
    onUpdate.current = onUserUpdate;
  }, [onUserUpdate]);

  useEffect(() => {
    if (userId === undefined) return;
    let active = true;
    fetchMe()
      .then(({ user: fresh }) => {
        if (!active) return;
        onUpdate.current(fresh);
        setCheck(rolesKey.split(',').includes(fresh.role ?? 'guest') ? 'allowed' : 'denied');
      })
      .catch((err: unknown) => active && setCheck(isUnauthorized(err) ? 'signed-out' : 'error'));
    return () => {
      active = false;
    };
  }, [userId, rolesKey, attempt]);

  if (!user || check === 'signed-out') return <Navigate to="/connexion" replace />;
  if (check === 'denied') return <Navigate to="/compte" replace state={{ notice: 'Accès réservé aux partenaires.' }} />;
  if (check === 'error') {
    return (
      <Alert tone="danger" className="mt-8 justify-between">
        <span>Impossible de vérifier votre accès. Vérifiez votre connexion.</span>
        <Button variant="ghost" size="xs" onClick={() => setAttempt((n) => n + 1)}>
          Réessayer
        </Button>
      </Alert>
    );
  }
  if (check === 'checking') {
    return <p className="mt-10 text-center text-sm text-ink-secondary">Vérification de votre accès…</p>;
  }
  return children;
}
