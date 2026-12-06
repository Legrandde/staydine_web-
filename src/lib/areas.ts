import type { DiningArea, DiningAreaKind, RestaurantTable } from '../types';
import { cancellationRuleOf, toPaymentPolicy } from './paymentPolicy';

/** Dining areas in display order (same order as GuestHub). */
export const AREA_ORDER: DiningAreaKind[] = ['main', 'vip', 'private'];

/** Default names, used by GuestHub when the host leaves the room name empty. */
export const AREA_DEFAULT_LABELS: Record<DiningAreaKind, string> = {
  main: 'Salle principale',
  vip: 'Salle VIP',
  private: 'Salle privée',
};

type Raw = Record<string, unknown>;

export function toAreaKind(value: unknown): DiningAreaKind {
  return value === 'vip' || value === 'private' ? value : 'main';
}

/** Name shown to guests: the host's room name, otherwise the default one. */
export function areaName(area: DiningAreaKind, label?: string | null): string {
  return label?.trim() || AREA_DEFAULT_LABELS[area];
}

function optionalInt(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function optionalText(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value : null;
}

/** A table of GET restaurants/{id} or of the host tables endpoints. */
export function mapTable(raw: Raw): RestaurantTable {
  return {
    id: Number(raw.id),
    table_number: typeof raw.table_number === 'string' ? raw.table_number : Number(raw.table_number),
    capacity: Number(raw.capacity) || 0,
    area: toAreaKind(raw.area),
    label: optionalText(raw.label),
    description: optionalText(raw.description),
    min_guests: optionalInt(raw.min_guests),
    supplement: optionalInt(raw.supplement),
    payment_policy: toPaymentPolicy(raw.payment_policy),
    deposit_per_guest: optionalInt(raw.deposit_per_guest),
  };
}

/** One entry of `areas` (GET restaurants/{id}). */
export function mapArea(raw: Raw): DiningArea {
  const area = toAreaKind(raw.area);
  return {
    area,
    label: areaName(area, optionalText(raw.label)),
    description: optionalText(raw.description),
    maxCapacity: Number(raw.max_capacity) || 0,
    minGuests: optionalInt(raw.min_guests),
    supplement: optionalInt(raw.supplement),
    paymentPolicy: toPaymentPolicy(raw.payment_policy),
    depositPerGuest: optionalInt(raw.deposit_per_guest),
    cancellation: cancellationRuleOf(raw),
  };
}

/** Guest bounds of an area: its minimum party (or 1) up to its largest table (or `fallbackMax`). */
export function guestBounds(area: DiningArea | undefined, fallbackMax = 12): { min: number; max: number } {
  const max = area?.maxCapacity || fallbackMax;
  const min = Math.min(area?.minGuests ?? 1, max);
  return { min: Math.max(1, min), max };
}
