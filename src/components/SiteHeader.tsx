import { ArrowUpRight, BedDouble, Building2, Calendar, Home, LogOut, Menu, UtensilsCrossed, X } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { cx } from '../lib/utils';
import type { AuthUser } from '../types';
import { Button, Container, StaydineLogo } from './ui';

export type ActiveView = 'discover' | 'hotels' | 'restaurants' | 'bookings' | 'scanner';

interface NavItem {
  id: ActiveView;
  label: string;
  icon: ReactNode;
  count?: number;
}

function SenegalFlag() {
  return (
    <svg width="18" height="12" viewBox="0 0 18 12" className="shrink-0 rounded" aria-label="Sénégal">
      <rect width="6" height="12" fill="#00853F" />
      <rect x="6" width="6" height="12" fill="#FDEF42" />
      <rect x="12" width="6" height="12" fill="#E31B23" />
      <polygon points="9,3.6 9.55,5.25 11.3,5.25 9.9,6.25 10.42,7.9 9,6.9 7.58,7.9 8.1,6.25 6.7,5.25 8.45,5.25" fill="#00853F" />
    </svg>
  );
}

/** "Sénégal · FCFA" chip, styled like a secondary pill next to the logo. */
function LocaleChip() {
  return (
    <span className="inline-flex items-center gap-2 rounded border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-ink">
      <SenegalFlag />
      FCFA
    </span>
  );
}

function CountBadge({ count }: { count: number }) {
  return (
    <span className="grid min-w-5 place-items-center rounded-full bg-accent px-1.5 text-[11px] leading-5 font-bold text-ink">
      {count}
    </span>
  );
}

/** Desktop nav: a linen track, the active item lifted as a white card. */
function NavTrack({ items, active, onNavigate }: { items: NavItem[]; active: ActiveView; onNavigate: (v: ActiveView) => void }) {
  return (
    <nav aria-label="Navigation principale" className="flex items-center gap-1 rounded border border-line bg-linen/70 p-1">
      {items.map((item) => {
        const isActive = item.id === active;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onNavigate(item.id)}
            aria-current={isActive ? 'page' : undefined}
            className={cx(
              'inline-flex items-center gap-2 rounded px-3.5 py-2 text-[13px] font-semibold whitespace-nowrap transition-colors',
              isActive ? 'bg-surface text-ink shadow-xs ring-1 ring-line' : 'text-ink-secondary hover:bg-surface/70 hover:text-ink'
            )}
          >
            {item.icon}
            {item.label}
            {item.count ? <CountBadge count={item.count} /> : null}
          </button>
        );
      })}
    </nav>
  );
}

/** Main call-to-action of the header (the 10 % gold accent). */
function SignInButton({ onClick, label = 'Se connecter' }: { onClick: () => void; label?: string }) {
  return (
    <Button onClick={onClick}>
      {label}
      <ArrowUpRight size={16} />
    </Button>
  );
}

function UserChip({ user, onOpen, onLogout }: { user: AuthUser; onOpen: () => void; onLogout: () => void }) {
  return (
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        onClick={onOpen}
        className="inline-flex items-center gap-2.5 rounded border border-line bg-surface py-1 pr-3 pl-1 text-sm font-semibold text-ink hover:bg-linen"
      >
        <img src="/images/avatar.jpg" alt="" className="size-8 rounded-full object-cover" />
        <span className="max-w-[140px] truncate">{user.name}</span>
      </button>
      <button
        type="button"
        onClick={onLogout}
        aria-label="Déconnexion"
        title="Déconnexion"
        className="grid size-10 place-items-center rounded text-ink-secondary hover:bg-linen hover:text-ink"
      >
        <LogOut size={17} />
      </button>
    </div>
  );
}

export function SiteHeader({
  activeTab,
  user,
  upcomingCount,
  onNavigate,
  onPartner,
  onOpenAuth,
  onOpenRegister,
  onLogout,
}: {
  activeTab: ActiveView;
  user: AuthUser | null;
  upcomingCount: number;
  onNavigate: (view: ActiveView) => void;
  onPartner: () => void;
  onOpenAuth: () => void;
  onOpenRegister?: () => void;
  onLogout: () => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const register = onOpenRegister ?? onOpenAuth;
  const items: NavItem[] = [
    { id: 'discover', label: 'Accueil', icon: <Home size={15} /> },
    { id: 'hotels', label: 'Hôtels', icon: <BedDouble size={15} /> },
    { id: 'restaurants', label: 'Restaurants', icon: <UtensilsCrossed size={15} /> },
    { id: 'bookings', label: 'Mes réservations', icon: <Calendar size={15} />, count: upcomingCount },
  ];
  const run = (fn: () => void) => {
    setMenuOpen(false);
    fn();
  };

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-canvas/90 backdrop-blur-md">
      <Container>
        <div className="flex h-[72px] items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => run(() => onNavigate('discover'))}
              className="flex items-center gap-2.5 text-xl font-extrabold tracking-[-0.025em] text-ink"
            >
              <StaydineLogo size={34} />
              Staydine
            </button>
            <span className="hidden xl:inline-flex">
              <LocaleChip />
            </span>
          </div>

          <div className="hidden lg:block">
            <NavTrack items={items} active={activeTab} onNavigate={onNavigate} />
          </div>

          <div className="hidden items-center gap-1 lg:flex">
            <Button variant="ghost" onClick={onPartner}>
              Ajouter votre établissement
            </Button>
            {user ? (
              <UserChip user={user} onOpen={onOpenAuth} onLogout={onLogout} />
            ) : (
              <>
                <Button variant="ghost" onClick={register}>
                  S’inscrire
                </Button>
                <SignInButton onClick={onOpenAuth} />
              </>
            )}
          </div>

          <div className="flex items-center gap-2 lg:hidden">
            {user ? (
              <button type="button" onClick={() => run(onOpenAuth)} aria-label={user.name} className="rounded-full">
                <img src="/images/avatar.jpg" alt="" className="size-9 rounded-full object-cover" />
              </button>
            ) : (
              <SignInButton onClick={() => run(onOpenAuth)} label="Connexion" />
            )}
            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              aria-expanded={menuOpen}
              aria-label={menuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
              className="grid size-11 place-items-center rounded border border-line bg-surface text-ink hover:bg-linen"
            >
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </Container>

      {menuOpen ? (
        <div className="border-t border-line bg-canvas lg:hidden">
          <Container>
            <nav aria-label="Menu mobile" className="flex flex-col gap-1 py-3">
              {items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => run(() => onNavigate(item.id))}
                  aria-current={activeTab === item.id ? 'page' : undefined}
                  className={cx(
                    'flex items-center gap-3 rounded px-3.5 py-3 text-left text-sm font-semibold',
                    activeTab === item.id ? 'bg-surface text-ink ring-1 ring-line' : 'text-ink-secondary hover:bg-linen hover:text-ink'
                  )}
                >
                  {item.icon}
                  <span className="flex-1">{item.label}</span>
                  {item.count ? <CountBadge count={item.count} /> : null}
                </button>
              ))}
              <div className="my-2 h-px bg-line" />
              <button
                type="button"
                onClick={() => run(onPartner)}
                className="flex items-center gap-3 rounded px-3.5 py-3 text-left text-sm font-semibold text-ink-secondary hover:bg-linen hover:text-ink"
              >
                <Building2 size={15} /> Ajouter votre établissement
              </button>
              <div className="flex items-center justify-between px-3.5 py-2">
                <LocaleChip />
                {user ? (
                  <Button variant="ghost" onClick={() => run(onLogout)}>
                    <LogOut size={15} /> Déconnexion
                  </Button>
                ) : (
                  <Button variant="outline" onClick={() => run(register)}>
                    Créer un compte
                  </Button>
                )}
              </div>
            </nav>
          </Container>
        </div>
      ) : null}
    </header>
  );
}
