import {
  ArrowRight,
  BedDouble,
  Building2,
  Calendar,
  CheckCircle2,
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
import { Button, Container, StaydineLogo } from './ui';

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
      <StaydineLogo size={32} inverted />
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
      <div className="mb-3 text-xs font-bold tracking-wider text-linen/60 uppercase">{title}</div>
      <div className="flex flex-col items-start gap-2.5 text-[13px] text-linen/80 [&_a:hover]:text-white [&_button]:text-left [&_button:hover]:text-white">
        {children}
      </div>
    </div>
  );
}

export function SiteFooter({
  onNavigate,
  onPartner,
  onOpenAuth,
  onOpenRegisterRole,
}: {
  onNavigate: (view: ActiveView) => void;
  onPartner: () => void;
  onOpenAuth?: () => void;
  onOpenRegisterRole?: (role: 'hotel' | 'restaurant') => void;
}) {
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  return (
    <footer className="mt-20 border-t border-white/10 bg-espresso text-linen">
      <Container>
        {/* Top Newsletter & Member Offers Row */}
        <div className="flex flex-col justify-between gap-6 border-b border-white/10 py-10 lg:flex-row lg:items-center">
          <div className="max-w-[460px]">
            <h2 className="text-xl font-extrabold tracking-[-0.02em] text-white">
              Les meilleures adresses du Sénégal, avant tout le monde
            </h2>
            <p className="mt-1.5 text-sm text-linen/70">
              Recevez nos nouveaux hôtels, nos tables du moment et vos offres membres à -15 %.
            </p>
          </div>

          {subscribed ? (
            <div className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-4 py-3 text-sm font-semibold text-white">
              <CheckCircle2 size={16} /> Inscription confirmée pour {newsletterEmail}
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (newsletterEmail.trim()) setSubscribed(true);
              }}
              className="flex w-full max-w-[440px] flex-col gap-2 sm:flex-row"
            >
              <input
                type="email"
                required
                placeholder="Votre adresse email"
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                className="h-11 flex-1 rounded-lg border border-white/15 bg-white/8 px-4 text-sm text-white outline-none placeholder:text-linen/50 focus:border-linen"
              />
              <button
                type="submit"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-linen px-5 text-sm font-bold text-espresso transition-colors hover:bg-white"
              >
                S’inscrire <ArrowRight size={15} />
              </button>
            </form>
          )}
        </div>

        {/* Main Multi-Column Navigation */}
        <div className="grid grid-cols-2 gap-8 border-b border-white/10 py-12 lg:grid-cols-[1.6fr_1fr_1fr_1fr_1fr]">
          <div className="col-span-2 lg:col-span-1">
            <div className="mb-3">
              <Brand onClick={() => onNavigate('discover')} />
            </div>
            <p className="max-w-[270px] text-[13px] leading-relaxed text-linen/70">
              Réservez vos séjours hôteliers et vos tables au Sénégal avec Pass QR instantané et paiements locaux.
            </p>
            <div className="mt-4 inline-flex items-center gap-2 rounded-md border border-white/15 px-3 py-1.5 text-xs font-semibold text-linen/85">
              <SenegalFlag />
              <span>Sénégal (FCFA)</span>
            </div>
          </div>

          <FooterColumn title="Explorer">
            <button onClick={() => onNavigate('discover')}>Accueil</button>
            <button onClick={() => onNavigate('hotels')}>Hôtels</button>
            <button onClick={() => onNavigate('restaurants')}>Restaurants</button>
            <button onClick={() => onNavigate('bookings')}>Mes réservations</button>
            {onOpenAuth ? <button onClick={onOpenAuth}>Mon compte</button> : null}
          </FooterColumn>

          <FooterColumn title="Destinations">
            <button onClick={() => onNavigate('hotels')}>Dakar, Almadies</button>
            <button onClick={() => onNavigate('hotels')}>Corniche Ouest</button>
            <button onClick={() => onNavigate('restaurants')}>Dakar, Plateau</button>
            <button onClick={() => onNavigate('hotels')}>Saly, Petite Côte</button>
          </FooterColumn>

          <FooterColumn title="Établissements">
            <button onClick={onPartner}>Ajouter votre établissement</button>
            <button onClick={() => (onOpenRegisterRole ? onOpenRegisterRole('hotel') : onPartner())}>
              Compte Hôtelier
            </button>
            <button onClick={() => (onOpenRegisterRole ? onOpenRegisterRole('restaurant') : onPartner())}>
              Compte Restaurateur
            </button>
            <button onClick={() => onNavigate('scanner')}>Espace Pro QR</button>
          </FooterColumn>

          <FooterColumn title="Contact">
            <span>Dakar, Almadies, Sénégal</span>
            <a href="mailto:bonjour@staydine.sn">bonjour@staydine.sn</a>
            <a href="tel:+221338200000">+221 33 820 00 00</a>
            <span className="text-linen/55">Support client 7j/7</span>
          </FooterColumn>
        </div>

        {/* Bottom Legal & Payment Methods Bar */}
        <div className="flex flex-col items-start justify-between gap-4 py-6 text-xs text-linen/60 sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <span>© {new Date().getFullYear()} Staydine. Tous droits réservés.</span>
            <span>Confidentialité</span>
            <span>Conditions d’utilisation</span>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-linen/80">
            <span className="rounded bg-white/10 px-2.5 py-1">Wave</span>
            <span className="rounded bg-white/10 px-2.5 py-1">Orange Money</span>
            <span className="rounded bg-white/10 px-2.5 py-1">Carte bancaire</span>
            <span className="rounded bg-white/10 px-2.5 py-1">Sur place</span>
          </div>
        </div>
      </Container>
    </footer>
  );
}
