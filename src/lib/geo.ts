import type { GeoPoint } from '../types';

/** Reads `latitude` / `longitude` (number | null, sometimes numeric strings) of an API venue. */
export function pointOf(venue: object): GeoPoint | null {
  const raw = venue as { latitude?: unknown; longitude?: unknown };
  if (raw.latitude == null || raw.longitude == null || raw.latitude === '' || raw.longitude === '') return null;
  const latitude = Number(raw.latitude);
  const longitude = Number(raw.longitude);
  return Number.isFinite(latitude) && Number.isFinite(longitude) ? { latitude, longitude } : null;
}

/** OpenStreetMap directions to the point (open source, the visitor picks the start). */
export function directionsUrl({ latitude, longitude }: GeoPoint) {
  return `https://www.openstreetmap.org/directions?route=%3B${latitude}%2C${longitude}`;
}

/** Google Maps directions to the point (opens the app on mobile), offered as a fallback. */
export function googleDirectionsUrl({ latitude, longitude }: GeoPoint) {
  return `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`;
}

export function formatPoint({ latitude, longitude }: GeoPoint) {
  return `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
}
