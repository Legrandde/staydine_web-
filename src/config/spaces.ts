import {
  Bell,
  Building2,
  CalendarCheck,
  CalendarDays,
  ChartColumn,
  Heart,
  MessageCircle,
  MessageSquareWarning,
  LayoutDashboard,
  QrCode,
  ShieldCheck,
  Store,
  Star,
  UserRound,
  type LucideIcon,
} from 'lucide-react';
import type { AuthUser, Space } from '../types';
import { ADMIN_URL } from './urls';

export interface SpaceNavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  /** Exact match only (index route). */
  end?: boolean;
}

export interface SpaceConfig {
  key: Space;
  title: string;
  subtitle: string;
  home: string;
  nav: SpaceNavItem[];
}

/** Navigation of each personal space, config-driven (see ESPACES_PERSONNELS.md). */
export const SPACES: Record<Space, SpaceConfig> = {
  account: {
    key: 'account',
    title: 'Mon espace',
    subtitle: 'Vos réservations, votre profil et la sécurité de votre compte.',
    home: '/compte',
    nav: [
      { to: '/compte', label: 'Aperçu', icon: LayoutDashboard, end: true },
      { to: '/compte/reservations', label: 'Réservations', icon: CalendarDays },
      { to: '/compte/favoris', label: 'Favoris', icon: Heart },
      { to: '/compte/notifications', label: 'Notifications', icon: Bell },
      { to: '/compte/avis', label: 'Avis', icon: Star },
      { to: '/compte/messages', label: 'Messages', icon: MessageCircle },
      { to: '/compte/reclamations', label: 'Réclamations', icon: MessageSquareWarning },
      { to: '/compte/etablissements', label: 'Mes établissements', icon: Store },
      { to: '/compte/profil', label: 'Profil', icon: UserRound },
      { to: '/compte/securite', label: 'Sécurité', icon: ShieldCheck },
    ],
  },
  pro: {
    key: 'pro',
    title: 'Espace Pro',
    subtitle: 'Vos établissements, vos réservations et le check-in des pass QR.',
    home: '/pro',
    nav: [
      { to: '/pro', label: 'Tableau de bord', icon: ChartColumn, end: true },
      { to: '/pro/etablissements', label: 'Établissements', icon: Building2 },
      { to: '/pro/reservations', label: 'Réservations', icon: CalendarCheck },
      { to: '/pro/avis', label: 'Avis', icon: Star },
      { to: '/pro/messages', label: 'Messages', icon: MessageCircle },
      { to: '/pro/reclamations', label: 'Réclamations', icon: MessageSquareWarning },
      { to: '/pro/check-in', label: 'Check-in', icon: QrCode },
    ],
  },
  // Separate application (own login with mandatory 2FA): only an external link from the public site.
  admin: {
    key: 'admin',
    title: 'Administration',
    subtitle: 'Back office Staydine (application séparée).',
    home: ADMIN_URL,
    nav: [],
  },
};

/** Spaces shown in the switcher. Display only: each space re-checks the role with the server. */
export function availableSpaces(user: AuthUser | null): SpaceConfig[] {
  if (!user) return [];
  if (user.role === 'admin') return ADMIN_URL ? [SPACES.account, SPACES.pro, SPACES.admin] : [SPACES.account, SPACES.pro];
  if (user.role === 'host') return [SPACES.account, SPACES.pro];
  return [SPACES.account];
}
