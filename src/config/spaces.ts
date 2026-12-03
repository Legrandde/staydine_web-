import {
  Bell,
  Building2,
  CalendarCheck,
  CalendarDays,
  ChartColumn,
  ClipboardCheck,
  CreditCard,
  Heart,
  MessageCircle,
  MessageSquareWarning,
  Percent,
  LayoutDashboard,
  QrCode,
  ShieldCheck,
  Store,
  Star,
  UserRound,
  Users,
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
  admin: {
    key: 'admin',
    title: 'Administration',
    subtitle: 'Validation, réservations, paiements, commissions et comptes.',
    home: '/admin',
    nav: [
      { to: '/admin', label: 'À valider', icon: ClipboardCheck, end: true },
      { to: '/admin/etablissements', label: 'Établissements', icon: Building2 },
      { to: '/admin/reservations', label: 'Réservations', icon: CalendarDays },
      { to: '/admin/paiements', label: 'Paiements', icon: CreditCard },
      { to: '/admin/commissions', label: 'Commissions', icon: Percent },
      { to: '/admin/reclamations', label: 'Litiges', icon: MessageSquareWarning },
      { to: '/admin/utilisateurs', label: 'Utilisateurs', icon: Users },
    ],
  },
};

/** Spaces shown in the switcher. Display only: each space re-checks the role with the server. */
export function availableSpaces(user: AuthUser | null): SpaceConfig[] {
  if (!user) return [];
  if (user.role === 'admin') return [SPACES.account, SPACES.pro, SPACES.admin];
  if (user.role === 'host') return [SPACES.account, SPACES.pro];
  return [SPACES.account];
}
