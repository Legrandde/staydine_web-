import { api } from './client';
import { mapTable } from '../lib/areas';
import type { HostTable, HostTableInput } from '../types';

/* Pro: tables and dining areas (main room, VIP room, private room) of the host's restaurants. */

type Raw = Record<string, unknown>;

const tablesPath = (restaurantId: number) => `host/restaurants/${restaurantId}/tables`;
const tablePath = (tableId: number) => `host/tables/${tableId}`;

function toHostTable(raw: Raw): HostTable {
  return { ...mapTable(raw), restaurant_id: raw.restaurant_id != null ? Number(raw.restaurant_id) : undefined };
}

/** GET host/restaurants/{id}/tables — ordered main → vip → private. */
export async function fetchHostTables(restaurantId: number): Promise<HostTable[]> {
  const { data } = await api.get<{ data: Raw[] }>(tablesPath(restaurantId));
  return (Array.isArray(data.data) ? data.data : []).map(toHostTable);
}

export async function createHostTable(restaurantId: number, input: HostTableInput): Promise<HostTable> {
  return toHostTable((await api.post<{ data: Raw }>(tablesPath(restaurantId), input)).data.data);
}

export async function updateHostTable(tableId: number, patch: Partial<HostTableInput>): Promise<HostTable> {
  return toHostTable((await api.patch<{ data: Raw }>(tablePath(tableId), patch)).data.data);
}

/** 422 "Cette table a des réservations à venir." while bookings are still to come on it. */
export async function deleteHostTable(tableId: number): Promise<void> {
  await api.delete(tablePath(tableId));
}
