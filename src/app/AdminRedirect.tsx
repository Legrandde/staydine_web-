import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { buttonClass } from '../components/buttonStyles';
import { Container } from '../components/ui';
import { ADMIN_URL } from '../config/urls';

/**
 * `/admin*` on the public site: the back office is a separate application (own subdomain, own
 * login with mandatory 2FA). Redirect there when `VITE_ADMIN_URL` is set, otherwise act as a 404.
 */
export function AdminRedirect() {
  const { pathname, search } = useLocation();
  const target = ADMIN_URL ? `${ADMIN_URL}${pathname}${search}` : '';

  useEffect(() => {
    if (target) window.location.replace(target);
  }, [target]);

  if (target) return null;
  return (
    <Container className="flex min-h-[60vh] flex-col items-center justify-center gap-3 py-16 text-center">
      <p className="text-sm font-semibold text-ink-muted">Erreur 404</p>
      <h1 className="text-[26px] font-extrabold tracking-[-0.02em] text-ink">Page introuvable</h1>
      <p className="max-w-md text-sm text-ink-secondary">La page demandée n’existe pas ou a été déplacée.</p>
      <a href="/" className={buttonClass('secondary', false, 'mt-2')}>
        Retour à l’accueil
      </a>
    </Container>
  );
}
