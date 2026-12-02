import {
  BedDouble,
  Building2,
  Calendar,
  Home,
  LogOut,
  Menu,
  QrCode,
  ShieldCheck,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { cx } from '../lib/utils';
import type { AuthUser } from '../types';
import { Button, Container } from './ui';

export type ActiveView = 'discover' | 'hotels' | 'restaurants' | 'bookings' | 'scanner';

function SenegalFlag() {
  return (
    <svg
      width="18"
      height="12"
      viewBox="0 0 18 12"
      className="shrink-0 rounded-[2px]"
      aria-label="Sénégal"
    >
      <rect width="6" height="12" fill="#00853F" />
      <rect x="6" width="6" height="12" fill="#FDEF42" />
      <rect x="12" width="6" height="12" fill="#E31B23" />
      <polygon
        points="9,3.6 9.55,5.25 11.3,5.25 9.9,6.25 10.42,7.9 9,6.9 7.58,7.9 8.1,6.25 6.7,5.25 8.45,5.25"
        fill="#00853F"
      />
    </svg>
  );
}

function Brand({ onClick }: { onClick?: () => void }) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      onClick={onClick}
      className="flex items-center gap-2.5 text-xl font-extrabold tracking-[-0.025em] text-white"
    >
      <span className="grid size-[30px] place-items-center rounded-md bg-linen text-xs font-extrabold text-espresso">
        SD
      </span>
      <span>Staydine</span>
    </Tag>
  );
}

function Tab({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      className={cx(
        'inline-flex items-center gap-[7px] border-b-2 px-3 py-2 text-[13px] font-semibold whitespace-nowrap transition-colors',
        active
          ? 'border-white text-white'
          : 'border-transparent text-linen/75 hover:border-white/45 hover:text-white'
      )}
    >
      {children}
    </button>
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

  const navItems: { id: ActiveView; label: string; icon: ReactNode }[] = [
    { id: 'discover', label: 'Accueil', icon: <Home size={16} /> },
    { id: 'hotels', label: 'Hôtels', icon: <BedDouble size={16} /> },
    { id: 'restaurants', label: 'Restaurants', icon: <UtensilsCrossed size={16} /> },
    { id: 'bookings', label: `Mes réservations (${upcomingCount})`, icon: <Calendar size={16} /> },
    { id: 'scanner', label: 'Espace Pro', icon: <QrCode size={16} /> },
  ];

  const handleMobileAction = (fn: () => void) => {
    setMenuOpen(false);
    fn();
  };

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-espresso text-white">
      <Container>
        <div className="flex h-16 items-center justify-between gap-4">
          <Brand onClick={() => handleMobileAction(() => onNavigate('discover'))} />

          {/* Desktop actions */}
          <div className="hidden items-center gap-2 md:flex">
            <span className="inline-flex items-center gap-2 rounded-md px-3 py-2 text-[13px] font-semibold text-linen/85">
              <SenegalFlag />
              <span>FCFA</span>
            </span>
            <Button variant="inverse" onClick={onPartner}>
              Ajouter votre établissement
            </Button>
            {user ? (
              <>
                <button
                  type="button"
                  onClick={onOpenAuth}
                  className="inline-flex items-center gap-2 rounded-full bg-linen py-1 pr-3 pl-1 text-[13px] font-semibold text-ink"
                >
                  <img src="/images/avatar.jpg" alt={user.name} className="size-7 rounded-full object-cover" />
                  <span>{user.name.split(' ')[0]}</span>
                  <ShieldCheck size={14} />
                </button>
                <Button variant="inverse" onClick={onLogout} title="Déconnexion" aria-label="Déconnexion">
                  <LogOut size={16} />
                </Button>
              </>
            ) : (
              <>
                <Button variant="linen" size="xs" onClick={onOpenRegister ?? onOpenAuth}>
                  S’inscrire
                </Button>
                <Button size="xs" onClick={onOpenAuth}>
                  Se connecter
                </Button>
              </>
            )}
          </div>

          {/* Mobile right controls: compact auth/avatar + burger button */}
          <div className="flex items-center gap-2 md:hidden">
            {user ? (
              <button
                type="button"
                onClick={() => handleMobileAction(onOpenAuth)}
                className="inline-flex items-center gap-1.5 rounded-full bg-linen py-1 pr-2.5 pl-1 text-xs font-semibold text-ink"
              >
                <img src="/images/avatar.jpg" alt={user.name} className="size-6 rounded-full object-cover" />
                <span>{user.name.split(' ')[0]}</span>
              </button>
            ) : (
              <Button size="xs" onClick={() => handleMobileAction(onOpenAuth)}>
                Connexion
              </Button>
            )}
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-expanded={menuOpen}
              aria-label={menuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
              className="grid size-10 place-items-center rounded-lg bg-white/10 text-white transition-colors hover:bg-white/20"
            >
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {/* Desktop centered category tabs */}
        <nav
          className="hidden items-center justify-center gap-1.5 pt-0.5 pb-3 md:flex"
          aria-label="Catégories"
        >
          {navItems.map((item) => (
            <Tab key={item.id} active={activeTab === item.id} onClick={() => onNavigate(item.id)}>
              {item.icon} {item.label}
            </Tab>
          ))}
        </nav>
      </Container>

      {/* Mobile Burger Menu Drawer */}
      {menuOpen ? (
        <div className="border-t border-white/10 bg-espresso md:hidden">
          <Container>
            <nav className="flex flex-col gap-1 py-3" aria-label="Menu mobile">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleMobileAction(() => onNavigate(item.id))}
                  aria-current={activeTab === item.id ? 'page' : undefined}
                  className={cx(
                    'flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-left text-sm font-semibold transition-colors',
                    activeTab === item.id
                      ? 'bg-white/15 text-white'
                      : 'text-linen/80 hover:bg-white/10 hover:text-white'
                  )}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              ))}

              <div className="my-2 h-px bg-white/10" />

              <button
                type="button"
                onClick={() => handleMobileAction(onPartner)}
                className="flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-left text-sm font-semibold text-linen/90 hover:bg-white/10 hover:text-white"
              >
                <Building2 size={16} />
                <span>Ajouter votre établissement</span>
              </button>

              <div className="flex items-center justify-between px-3.5 py-2 text-xs font-semibold text-linen/75">
                <span className="inline-flex items-center gap-2">
                  <SenegalFlag /> Sénégal (FCFA)
                </span>
              </div>

              <div className="mt-1 flex gap-2 pb-1">
                {user ? (
                  <>
                    <Button
                      variant="linen"
                      className="flex-1"
                      onClick={() => handleMobileAction(onOpenAuth)}
                    >
                      <ShieldCheck size={15} /> Mon compte
                    </Button>
                    <Button
                      variant="inverse"
                      onClick={() => handleMobileAction(onLogout)}
                      aria-label="Déconnexion"
                    >
                      <LogOut size={16} /> Déconnexion
                    </Button>
                  </>
                ) : (
                  <>
                    <Button
                      variant="linen"
                      className="flex-1"
                      onClick={() => handleMobileAction(onOpenRegister ?? onOpenAuth)}
                    >
                      S’inscrire
                    </Button>
                    <Button
                      className="flex-1"
                      onClick={() => handleMobileAction(onOpenAuth)}
                    >
                      Se connecter
                    </Button>
                  </>
                )}
              </div>
            </nav>
          </Container>
        </div>
      ) : null}
    </header>
  );
}

function FooterColumn({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <div className="mb-2.5 text-[13px] font-bold text-white">{title}</div>
      <div className="flex flex-col items-start gap-2 text-[13px] text-linen/70 [&_button]:text-left [&_button:hover]:text-white">
        {children}
      </div>
    </div>
  );
}

export function SiteFooter({
  onNavigate,
  onPartner,
}: {
  onNavigate: (view: ActiveView) => void;
  onPartner: () => void;
}) {
  return (
    <footer className="mt-16 border-t border-espresso-hover bg-espresso pt-10 pb-7 text-linen">
      <Container>
        <div className="grid grid-cols-1 gap-7 border-b border-white/10 pb-7 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
          <div>
            <div className="mb-2.5">
              <Brand />
            </div>
            <p className="max-w-[280px] text-[13px] text-linen/70">
              Hôtels et restaurants vérifiés au Sénégal, avec réservation instantanée et Pass QR.
            </p>
          </div>
          <FooterColumn title="Explorer">
            <button onClick={() => onNavigate('hotels')}>Hôtels</button>
            <button onClick={() => onNavigate('restaurants')}>Restaurants</button>
            <button onClick={() => onNavigate('bookings')}>Mes réservations</button>
          </FooterColumn>
          <FooterColumn title="Partenaires">
            <button onClick={onPartner}>Ajouter votre établissement</button>
            <button onClick={() => onNavigate('scanner')}>Espace Pro QR</button>
          </FooterColumn>
          <FooterColumn title="Contact">
            <span>Dakar, Almadies, Sénégal</span>
            <span>bonjour@staydine.sn</span>
            <span>+221 33 820 00 00</span>
          </FooterColumn>
        </div>

        <div className="mt-[18px] flex flex-wrap justify-between gap-3 text-xs text-linen/60">
          <span>© {new Date().getFullYear()} Staydine. Tous droits réservés.</span>
          <span>Confidentialité, Conditions d’utilisation</span>
        </div>
      </Container>
    </footer>
  );
}
