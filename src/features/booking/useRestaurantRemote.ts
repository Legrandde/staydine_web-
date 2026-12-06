import { useEffect, useState } from 'react';
import { fetchRestaurantDetail, toApiId } from '../../api/client';
import type { ApiOpening } from '../../shared/apiContract';
import type { DiningArea, MenuItem, Restaurant, RestaurantTable, TableOption } from '../../types';

/** Opening hours, tables, dining areas and menu from GuestHub (the list endpoint carries the menu only). */
export function useRestaurantRemote(restaurant: Restaurant): {
  menu: MenuItem[];
  tables: TableOption[];
  areas: DiningArea[];
  opening: ApiOpening[] | null;
} {
  const [remote, setRemote] = useState<{
    id: string;
    opening: ApiOpening[];
    menu: MenuItem[];
    tables: RestaurantTable[];
    areas: DiningArea[];
  } | null>(null);
  const apiId = toApiId(restaurant.id);

  useEffect(() => {
    if (!apiId) return;
    let active = true;
    fetchRestaurantDetail(apiId, restaurant.image)
      .then((d) => active && setRemote({ id: String(apiId), ...d }))
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [apiId, restaurant.image]);

  const current = remote?.id === restaurant.id ? remote : null;
  return {
    menu: current?.menu.length ? current.menu : restaurant.menu,
    tables: (current?.tables ?? []).map((t) => ({
      id: String(t.id),
      serverId: t.id,
      name: `Table n° ${t.table_number}`,
      capacity: t.capacity,
      area: t.area,
      minGuests: t.min_guests,
    })),
    areas: current?.areas ?? [],
    opening: current ? current.opening : null,
  };
}
