import { BedDouble, Calendar, Home, LogOut, QrCode, ShieldCheck, UtensilsCrossed } from 'lucide-react';
import type { ReactNode } from 'react';
import { cx } from '../lib/utils';
import type { AuthUser } from '../types';
import { Button, Container } from './ui';

export type ActiveView = 'discover' | 'hotels' | 'restaurants' | 'bookings' | 'scanner';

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
        'inline-flex items-center gap-[7px] rounded-lg px-3.5 py-2 text-[13px] font-semibold whitespace-nowrap transition-colors',
        active
          ? 'bg-white/15 text-white'
          : 'text-linen/75 hover:bg-white/10 hover:text-white'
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
  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-espresso text-white">
      <Container>
        <div className="flex h-16 items-center justify-between gap-4">
          <Brand onClick={() => onNavigate('discover')} />

          <div className="flex items-center gap-2">
            <span className="hidden items-center gap-2 rounded-md px-3 py-2 text-[13px] font-semibold text-linen/85 sm:inline-flex">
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
              <span>FCFA</span>
            </span>
            <Button variant="inverse" className="max-sm:hidden" onClick={onPartner}>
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
        </div>

        <nav
          className="no-scrollbar flex items-center justify-start gap-1.5 overflow-x-auto pt-0.5 pb-3 sm:justify-center"
          aria-label="Catégories"
        >
          <Tab active={activeTab === 'discover'} onClick={() => onNavigate('discover')}>
            <Home size={16} /> Accueil
          </Tab>
          <Tab active={activeTab === 'hotels'} onClick={() => onNavigate('hotels')}>
            <BedDouble size={16} /> Hôtels
          </Tab>
          <Tab active={activeTab === 'restaurants'} onClick={() => onNavigate('restaurants')}>
            <UtensilsCrossed size={16} /> Restaurants
          </Tab>
          <Tab active={activeTab === 'bookings'} onClick={() => onNavigate('bookings')}>
            <Calendar size={16} /> Mes réservations ({upcomingCount})
          </Tab>
          <Tab active={activeTab === 'scanner'} onClick={() => onNavigate('scanner')}>
            <QrCode size={16} /> Espace Pro
          </Tab>
        </nav>
      </Container>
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
