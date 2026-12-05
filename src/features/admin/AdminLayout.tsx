import {
  ArrowLeft,
  Building2,
  CalendarCheck2,
  CreditCard,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareWarning,
  Percent,
  ShieldCheck,
  Store,
  Users,
  X,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { cx } from '../../lib/utils';
import type { AuthUser } from '../../types';

interface NavGroup {
  title: string;
  items: {
    to: string;
    label: string;
    icon: typeof LayoutDashboard;
    end?: boolean;
    badge?: number;
  }[];
}

const ROUTE_TITLES: [string, string, string][] = [
  ['/admin/validation', 'Validation des établissements', 'Approuvez ou refusez les nouvelles demandes partenaires.'],
  ['/admin/etablissements', 'Tous les établissements', 'Catalogue complet des hôtels et restaurants, statuts et modération.'],
  ['/admin/reservations', 'Réservations', 'Suivi global des séjours hôteliers et réservations de tables.'],
  ['/admin/paiements', 'Paiements & Remboursements', 'Transactions encaissées, remboursements manuels et export CSV.'],
  ['/admin/commissions', 'Commissions Staydine', 'Relevés par période, part Staydine, reversements et taux par établissement.'],
  ['/admin/reclamations', 'Réclamations', 'Litiges clients, échanges avec les hôtes et décisions administrateur.'],
  ['/admin/utilisateurs', 'Utilisateurs & Rôles', 'Comptes clients, partenaires, administrateurs et suspensions.'],
  ['/admin', 'Vue d’ensemble', 'Pilotage en temps réel de la plateforme Staydine.'],
];

function currentHeader(pathname: string) {
  for (const [prefix, title, subtitle] of ROUTE_TITLES) {
    if (pathname === prefix || (prefix !== '/admin' && pathname.startsWith(prefix))) {
      return { title, subtitle };
    }
  }
  return { title: 'Administration', subtitle: 'Backoffice Staydine' };
}

/**
 * Full-screen dedicated Admin Backoffice shell (no public site header/footer):
 * crisp white sidebar, #F7F9FC workspace canvas, #2F80ED royal blue active accents.
 */
export function AdminLayout({
  user,
  pendingCount = 0,
  onLogout,
  children,
}: {
  user: AuthUser | null;
  pendingCount?: number;
  onLogout: () => void;
  children: ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { pathname } = useLocation();
  const header = currentHeader(pathname);

  const groups: NavGroup[] = [
    {
      title: 'Général',
      items: [{ to: '/admin', label: 'Vue d’ensemble', icon: LayoutDashboard, end: true }],
    },
    {
      title: 'Modération',
      items: [
        { to: '/admin/validation', label: 'Validation', icon: ShieldCheck, badge: pendingCount || undefined },
        { to: '/admin/etablissements', label: 'Établissements', icon: Building2 },
      ],
    },
    {
      title: 'Opérations',
      items: [
        { to: '/admin/reservations', label: 'Réservations', icon: CalendarCheck2 },
        { to: '/admin/paiements', label: 'Paiements', icon: CreditCard },
        { to: '/admin/commissions', label: 'Commissions', icon: Percent },
        { to: '/admin/reclamations', label: 'Réclamations', icon: MessageSquareWarning },
      ],
    },
    {
      title: 'Comptes',
      items: [{ to: '/admin/utilisateurs', label: 'Utilisateurs', icon: Users }],
    },
  ];

  const sidebarBody = (onNavigate?: () => void) => (
    <div className="flex h-full flex-col justify-between">
      <div>
        {/* Admin Brand */}
        <Link
          to="/admin"
          onClick={onNavigate}
          className="mb-7 flex items-center gap-3 px-2"
        >
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#2F80ED] text-white shadow-[0_6px_16px_rgba(47,128,237,0.28)]">
            <ShieldCheck size={19} />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-[17px] font-extrabold tracking-[-0.025em] text-[#0F172A]">
                Staydine
              </span>
              <span className="rounded-md bg-[#EBF3FE] px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-[#2F80ED] uppercase">
                Admin
              </span>
            </div>
            <p className="text-[11px] font-medium text-[#94A3B8]">Backoffice plateforme</p>
          </div>
        </Link>

        {/* Grouped Navigation */}
        <nav className="flex flex-col gap-5" aria-label="Navigation backoffice">
          {groups.map((group) => (
            <div key={group.title}>
              <div className="mb-1.5 px-3 text-[11px] font-bold tracking-wider text-[#94A3B8] uppercase">
                {group.title}
              </div>
              <div className="flex flex-col gap-0.5">
                {group.items.map(({ to, label, icon: Icon, end, badge }) => (
                  <NavLink
                    key={to}
                    to={to}
                    end={end}
                    onClick={onNavigate}
                    className={({ isActive }) =>
                      cx(
                        'group relative flex items-center justify-between rounded-xl px-3 py-2.5 text-[13.5px] font-semibold transition-all',
                        isActive
                          ? 'bg-[#F1F6FE] text-[#2F80ED]'
                          : 'text-[#64748B] hover:bg-[#F7F9FC] hover:text-[#0F172A]'
                      )
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {isActive ? (
                          <span className="absolute top-1/2 left-0 h-5 w-1 -translate-y-1/2 rounded-r-full bg-[#2F80ED]" />
                        ) : null}
                        <span className="flex items-center gap-3">
                          <Icon
                            size={17}
                            className={isActive ? 'text-[#2F80ED]' : 'text-[#94A3B8] group-hover:text-[#0F172A]'}
                          />
                          <span>{label}</span>
                        </span>
                        {badge ? (
                          <span className="grid min-w-5 place-items-center rounded-full bg-[#EF4444] px-1.5 py-0.5 text-[11px] font-bold text-white">
                            {badge}
                          </span>
                        ) : null}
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
        <Link
          to="/pro"
          onClick={onNavigate}
          className="flex items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-semibold text-[#64748B] transition-colors hover:bg-[#F7F9FC] hover:text-[#0F172A]"
        >
          <Store size={16} className="text-[#94A3B8]" />
          <span>Espace Pro</span>
        </Link>
        <Link
          to="/"
          onClick={onNavigate}
          className="flex items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-semibold text-[#64748B] transition-colors hover:bg-[#F7F9FC] hover:text-[#0F172A]"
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
          className="mt-1 flex items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-semibold text-[#EF4444] transition-colors hover:bg-[#FEE2E2]/70"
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
              className="grid size-9 shrink-0 place-items-center rounded-xl border border-[#E8EEF5] bg-[#F7F9FC] text-[#0F172A] lg:hidden"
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

          {/* Admin profile chip */}
          <div className="flex items-center gap-3">
            <Link
              to="/compte"
              className="flex items-center gap-2.5 rounded-2xl border border-[#E8EEF5] bg-[#F7F9FC] py-1.5 pr-3.5 pl-1.5 transition-colors hover:border-[#2F80ED]/40"
            >
              <img
                src="/images/avatar.jpg"
                alt={user?.name || 'Admin'}
                className="size-8 rounded-full object-cover"
              />
              <div className="hidden text-left sm:block">
                <div className="text-xs font-bold leading-tight text-[#0F172A]">
                  {user?.name || 'Administrateur'}
                </div>
                <div className="text-[11px] font-medium text-[#64748B]">Administrateur</div>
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
