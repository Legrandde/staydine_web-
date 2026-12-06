import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { ActiveView } from './SiteHeader';
import { Container, StaydineLogo } from './ui';
import { buttonClass } from './buttonStyles';

export { SiteHeader, type ActiveView } from './SiteHeader';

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
            <div className="inline-flex items-center gap-2 rounded bg-white/10 px-4 py-3 text-sm font-semibold text-white">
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
                className="h-11 flex-1 rounded border border-white/15 bg-white/8 px-4 text-sm text-white outline-none placeholder:text-linen/50 focus:border-linen"
              />
              <button
                type="submit"
                className={buttonClass('linen')}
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
          </div>

          <FooterColumn title="Explorer">
            <button onClick={() => onNavigate('discover')}>Accueil</button>
            <button onClick={() => onNavigate('hotels')}>Hôtels</button>
            <button onClick={() => onNavigate('restaurants')}>Restaurants</button>
            <button onClick={() => onNavigate('bookings')}>Mes réservations</button>
            <Link to="/gerer-ma-reservation">Gérer une réservation (code + PIN)</Link>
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
