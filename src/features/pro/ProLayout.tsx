import {
  ArrowLeft,
  Building2,
  CalendarCheck2,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  MessageSquareWarning,
  QrCode,
  ShieldCheck,
  Star,
  Store,
  UserCircle2,
  X,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { ADMIN_URL } from '../../config/urls';
import { cx } from '../../lib/utils';
import type { AuthUser } from '../../types';

interface NavGroup {
  title: string;
  items: {
    to: string;
    label: string;
    icon: typeof LayoutDashboard;
    end?: boolean;
  }[];
}

const ROUTE_TITLES: [string, string, string][] = [
  ['/pro/etablissements/', 'Gestion de l’établissement', 'Chambres, disponibilités, carte, horaires et équipe.'],
  ['/pro/etablissements', 'Mes établissements', 'Hôtels et restaurants rattachés à votre compte partenaire.'],
  ['/pro/reservations', 'Réservations', 'Confirmez, suivez les arrivées et gérez les annulations.'],
  ['/pro/check-in', 'Check-in & Pass QR', 'Scannez ou vérifiez le code d’une réservation en 2 secondes.'],
  ['/pro/messages', 'Messagerie clients', 'Échangez directement avec vos clients avant et pendant leur séjour.'],
  ['/pro/avis', 'Avis clients', 'Consultez les avis vérifiés et publiez vos réponses.'],
  ['/pro/reclamations', 'Réclamations', 'Suivez et répondez aux demandes ouvertes sur vos réservations.'],
  ['/pro', 'Tableau de bord', 'Revenus, taux de remplissage et activité de vos établissements.'],
];

function currentHeader(pathname: string) {
  for (const [prefix, title, subtitle] of ROUTE_TITLES) {
    if (pathname === prefix || (prefix !== '/pro' && pathname.startsWith(prefix))) {
      return { title, subtitle };
    }
  }
  return { title: 'Espace Pro', subtitle: 'Gestion de vos établissements Staydine' };
}

/**
 * Full-screen dedicated Pro / Partner Backoffice shell (no public header/footer):
 * crisp white sidebar, #F7F9FC workspace canvas, #2F80ED royal blue accents.
 */
export function ProLayout({
  user,
  onLogout,
  children,
}: {
  user: AuthUser | null;
  onLogout: () => void;
  children: ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { pathname } = useLocation();
  const header = currentHeader(pathname);
  const isAdmin = user?.role === 'admin';

  const groups: NavGroup[] = [
    {
      title: 'Général',
      items: [{ to: '/pro', label: 'Tableau de bord', icon: LayoutDashboard, end: true }],
    },
    {
      title: 'Établissements',
      items: [{ to: '/pro/etablissements', label: 'Mes établissements', icon: Building2 }],
    },
    {
      title: 'Opérations',
      items: [
        { to: '/pro/reservations', label: 'Réservations', icon: CalendarCheck2 },
        { to: '/pro/check-in', label: 'Check-in QR', icon: QrCode },
        { to: '/pro/messages', label: 'Messagerie', icon: MessageSquare },
        { to: '/pro/avis', label: 'Avis clients', icon: Star },
        { to: '/pro/reclamations', label: 'Réclamations', icon: MessageSquareWarning },
      ],
    },
  ];

  const sidebarBody = (onNavigate?: () => void) => (
    <div className="flex h-full flex-col justify-between">
      <div>
        {/* Partner Brand */}
        <Link
          to="/pro"
          onClick={onNavigate}
          className="mb-7 flex items-center gap-3 px-2"
        >
          <span className="grid size-9 shrink-0 place-items-center rounded bg-[#2F80ED] text-white shadow-[0_6px_16px_rgba(47,128,237,0.28)]">
            <Store size={19} />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-[17px] font-extrabold tracking-[-0.025em] text-[#0F172A]">
                Staydine
              </span>
              <span className="rounded bg-[#EBF3FE] px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-[#2F80ED] uppercase">
                Pro
              </span>
            </div>
            <p className="text-[11px] font-medium text-[#94A3B8]">Espace établissements</p>
          </div>
        </Link>

        {/* Grouped Navigation */}
        <nav className="flex flex-col gap-5" aria-label="Navigation espace pro">
          {groups.map((group) => (
            <div key={group.title}>
              <div className="mb-1.5 px-3 text-[11px] font-bold tracking-wider text-[#94A3B8] uppercase">
                {group.title}
              </div>
              <div className="flex flex-col gap-0.5">
                {group.items.map(({ to, label, icon: Icon, end }) => (
                  <NavLink
                    key={to}
                    to={to}
                    end={end}
                    onClick={onNavigate}
                    className={({ isActive }) =>
                      cx(
                        'group relative flex items-center justify-between rounded px-3 py-2.5 text-[13.5px] font-semibold transition-all',
                        isActive
                          ? 'bg-[#F1F6FE] text-[#2F80ED]'
                          : 'text-[#64748B] hover:bg-[#F7F9FC] hover:text-[#0F172A]'
                      )
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {isActive ? (
                          <span className="absolute top-1/2 left-0 h-5 w-1 -translate-y-1/2 rounded-r bg-[#2F80ED]" />
                        ) : null}
                        <span className="flex items-center gap-3">
                          <Icon
                            size={17}
                            className={isActive ? 'text-[#2F80ED]' : 'text-[#94A3B8] group-hover:text-[#0F172A]'}
                          />
                          <span>{label}</span>
                        </span>
                      </>
                    )}
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </nav>
      </div>

      {/* Bottom quick switchers & logout */}
      <div className="mt-6 flex flex-col gap-1 border-t border-[#E8EEF5] pt-4">
        {isAdmin && ADMIN_URL ? (
          // Separate application with its own login (2FA): plain link to its subdomain.
          <a
            href={ADMIN_URL}
            className="flex items-center gap-3 rounded px-3 py-2 text-[13px] font-semibold text-[#64748B] transition-colors hover:bg-[#F7F9FC] hover:text-[#0F172A]"
          >
            <ShieldCheck size={16} className="text-[#94A3B8]" />
            <span>Backoffice Admin</span>
          </a>
        ) : null}
        <Link
          to="/compte"
          onClick={onNavigate}
          className="flex items-center gap-3 rounded px-3 py-2 text-[13px] font-semibold text-[#64748B] transition-colors hover:bg-[#F7F9FC] hover:text-[#0F172A]"
        >
          <UserCircle2 size={16} className="text-[#94A3B8]" />
          <span>Mon compte client</span>
        </Link>
        <Link
          to="/"
          onClick={onNavigate}
          className="flex items-center gap-3 rounded px-3 py-2 text-[13px] font-semibold text-[#64748B] transition-colors hover:bg-[#F7F9FC] hover:text-[#0F172A]"
        >
          <ArrowLeft size={16} className="text-[#94A3B8]" />
          <span>Retour au site</span>
        </Link>
        <button
          type="button"
          onClick={() => {
            onNavigate?.();
            onLogout();
          }}
          className="mt-1 flex items-center gap-3 rounded px-3 py-2 text-[13px] font-semibold text-[#EF4444] transition-colors hover:bg-[#FEE2E2]/70"
        >
          <LogOut size={16} />
          <span>Déconnexion</span>
        </button>
      </div>
    </div>
  );

  return (
    <div
      className="flex min-h-screen bg-[#F7F9FC] text-[#0F172A]"
      style={
        {
          '--color-canvas': '#f7f9fc',
          '--color-surface': '#ffffff',
          '--color-linen': '#eff4fb',
          '--color-linen-hover': '#e3ecf8',
          '--color-line': '#e8eef5',
          '--color-line-strong': '#cbd5e1',
          '--color-espresso': '#2f80ed',
          '--color-espresso-hover': '#1d6fe0',
          '--color-accent': '#2f80ed',
          '--color-accent-hover': '#1d6fe0',
          '--color-accent-soft': '#ebf3fe',
          '--color-ink': '#0f172a',
          '--color-ink-secondary': '#64748b',
          '--color-ink-muted': '#94a3b8',
        } as React.CSSProperties
      }
    >
      {/* Desktop persistent white left sidebar */}
      <aside className="sticky top-0 hidden h-screen w-[252px] shrink-0 overflow-y-auto border-r border-[#E8EEF5] bg-white px-4 py-5 lg:block no-scrollbar">
        {sidebarBody()}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen ? (
        <div
          className="fixed inset-0 z-50 bg-[#0F172A]/40 backdrop-blur-[2px] lg:hidden"
          onClick={() => setMobileOpen(false)}
        >
          <div
            className="h-full w-[268px] overflow-y-auto bg-white px-4 py-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {sidebarBody(() => setMobileOpen(false))}
          </div>
        </div>
      ) : null}

      {/* Main backoffice column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[#E8EEF5] bg-white/95 px-4 backdrop-blur-sm sm:px-7">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen((o) => !o)}
              aria-label="Ouvrir la navigation"
              className="grid size-9 shrink-0 place-items-center rounded border border-[#E8EEF5] bg-[#F7F9FC] text-[#0F172A] lg:hidden"
            >
              {mobileOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-[17px] font-extrabold tracking-[-0.02em] text-[#0F172A]">
                {header.title}
              </h1>
              <p className="hidden truncate text-xs text-[#64748B] sm:block">{header.subtitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/pro/check-in"
              className="hidden items-center gap-2 rounded bg-[#2F80ED] px-3.5 py-2 text-xs font-bold text-white shadow-[0_4px_12px_rgba(47,128,237,0.25)] transition-colors hover:bg-[#1D6FE0] sm:inline-flex"
            >
              <QrCode size={15} /> Scanner un Pass QR
            </Link>
            <Link
              to="/compte"
              className="flex items-center gap-2.5 rounded border border-[#E8EEF5] bg-[#F7F9FC] py-1.5 pr-3.5 pl-1.5 transition-colors hover:border-[#2F80ED]/40"
            >
              <img
                src="/images/avatar.jpg"
                alt={user?.name || 'Partenaire'}
                className="size-8 rounded-full object-cover"
              />
              <div className="hidden text-left sm:block">
                <div className="text-xs font-bold leading-tight text-[#0F172A]">
                  {user?.name || 'Partenaire'}
                </div>
                <div className="text-[11px] font-medium text-[#64748B]">
                  {isAdmin ? 'Administrateur' : 'Partenaire Pro'}
                </div>
              </div>
            </Link>
          </div>
        </header>

        {/* Workspace content */}
        <main className="mx-auto w-full max-w-[1320px] flex-1 p-4 sm:p-6 lg:p-7">
          {children}
        </main>
      </div>
    </div>
  );
}
