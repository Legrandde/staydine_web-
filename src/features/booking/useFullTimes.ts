import { useEffect, useState } from 'react';
import { api, toApiId } from '../../api/client';
import { AVAILABILITY_ENDPOINTS } from '../../shared/apiContract';
import type { ApiRestaurantSlots, DiningArea } from '../../shared/apiContract';

/**
 * Times of the day with no table left for this party and area, from GuestHub (same rule as the
 * booking). `null` while loading, offline or for a demo restaurant: nothing is disabled then.
 */
export function useFullTimes(restaurantId: string, date: string, guests: number, area?: DiningArea): Set<string> | null {
  const apiId = toApiId(restaurantId);
  const key = apiId ? `${apiId}|${date}|${guests}|${area && area !== 'main' ? area : ''}` : '';
  // Answers are kept with the criteria they belong to: a stale answer is never shown.
  const [answer, setAnswer] = useState<{ key: string; full: Set<string> } | null>(null);

  useEffect(() => {
    if (!key) return;
    const [id, day, party, zone] = key.split('|');
    let alive = true;
    api
      .get<ApiRestaurantSlots>(AVAILABILITY_ENDPOINTS.restaurantSlots(id), {
        params: { date: day, guests: party, ...(zone ? { area: zone } : {}) },
      })
      .then((r) => {
        if (alive) setAnswer({ key, full: new Set(r.data.slots.filter((s) => !s.available).map((s) => s.time)) });
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [key]);

  return key && answer?.key === key ? answer.full : null;
}
