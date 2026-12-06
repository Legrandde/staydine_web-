import { api } from './client';
import type { GeocodeResult, GeoPoint } from '../types';

/* Pro: venue position on the map (GuestHub host endpoints, positions limited to Senegal). */

/** GET host/geocode?q= → up to 5 matches (503 with a message when the provider is down). */
export async function geocodeAddress(q: string): Promise<GeocodeResult[]> {
  const { data } = await api.get<{ results?: GeocodeResult[] }>('host/geocode', { params: { q } });
  return (Array.isArray(data.results) ? data.results : []).slice(0, 5);
}

/** PATCH host/{hotels|restaurants}/{id}/location — 422 "La position doit se trouver au Sénégal." outside Senegal. */
export async function saveVenueLocation(type: 'hotels' | 'restaurants', id: number, point: GeoPoint): Promise<void> {
  await api.patch(`host/${type}/${id}/location`, point);
}
