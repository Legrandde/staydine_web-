import { useEffect, useState } from 'react';
import { api } from '../../api/client';
import { AVAILABILITY_ENDPOINTS } from '../../shared/apiContract';
import type { ApiRestaurantsAvailability, TableAvailabilityStatus } from '../../shared/apiContract';
import { todayISO } from '../../lib/utils';

/** Table criteria of a restaurant search: one date, one time, one party size. */
export interface TableSearch {
  date: string;
  time: string;
  guests: number;
}

export const DEFAULT_TABLE_SEARCH = (): TableSearch => ({ date: todayISO(), time: '20:00', guests: 2 });

/** Half-hour times offered in the search (the restaurant page then shows its own hours). */
export const SEARCH_TIMES = Array.from({ length: 22 }, (_, i) => {
  const minutes = 12 * 60 + i * 30;
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${minutes % 60 ? '30' : '00'}`;
});

export type AvailabilityMap = Record<string, TableAvailabilityStatus>;

/**
 * Status of every restaurant for these criteria, from GuestHub (same rule as the booking).
 * `null` without criteria, while loading or when the server cannot answer: then nothing is hidden.
 */
export function useRestaurantsAvailability(search: TableSearch | null): AvailabilityMap | null {
  const key = search ? `${search.date}|${search.time}|${search.guests}` : '';
  // Answers are kept with the criteria they belong to: a stale answer is never shown.
  const [answer, setAnswer] = useState<{ key: string; statuses: AvailabilityMap } | null>(null);

  useEffect(() => {
    if (!key) return;
    const [date, time, guests] = key.split('|');
    let alive = true;
    api
      .get<ApiRestaurantsAvailability>(AVAILABILITY_ENDPOINTS.restaurants, { params: { date, time, guests } })
      .then((r) => alive && setAnswer({ key, statuses: r.data.restaurants ?? {} }))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [key]);

  return key && answer?.key === key ? answer.statuses : null;
}

/** Restaurants unknown to the availability answer (demo venues) are never hidden. */
export function isBookableAt(statuses: AvailabilityMap | null, restaurantId: string): boolean {
  const status = statuses?.[restaurantId];
  return status === undefined || status === 'available';
}

export function formatSearchDate(date: string): string {
  const d = new Date(`${date}T00:00:00`);
  return Number.isNaN(d.getTime())
    ? date
    : d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
}
