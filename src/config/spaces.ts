import {
  Bell,
  Building2,
  CalendarCheck,
  CalendarDays,
  ChartColumn,
  LayoutDashboard,
  QrCode,
  ShieldCheck,
  Star,
  UserRound,
  type LucideIcon,
} from 'lucide-react';
import type { AuthUser, Space } from '../types';

export interface SpaceNavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  /** Exact match only (index route). */
  end?: boolean;
}

export interface SpaceConfig {
  key: Exclude<Space, 'admin'>;
  title: string;
  subtitle: string;
  home: string;
  nav: SpaceNavItem[];
}

/** Navigation of each personal space, config-driven (see ESPACES_PERSONNELS.md). */
export const SPACES: Record<SpaceConfig['key'], SpaceConfig> = {
  account: {
    key: 'account',
    title: 'Mon espace',
    subtitle: 'Vos réservations, votre profil et la sécurité de votre compte.',
    home: '/compte',
    nav: [
      { to: '/compte', label: 'Aperçu', icon: LayoutDashboard, end: true },
      { to: '/compte/reservations', label: 'Réservations', icon: CalendarDays },
      { to: '/compte/notifications', label: 'Notifications', icon: Bell },
      { to: '/compte/avis', label: 'Avis', icon: Star },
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
      { to: '/pro/check-in', label: 'Check-in', icon: QrCode },
    ],
  },
};

/** Spaces shown in the switcher. Display only: the Pro space re-checks the role with the server. */
export function availableSpaces(user: AuthUser | null): SpaceConfig[] {
  if (!user) return [];
  const isHost = user.role === 'host' || user.role === 'admin';
  return isHost ? [SPACES.account, SPACES.pro] : [SPACES.account];
}
