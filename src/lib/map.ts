/* Map setup shared by every map: MapLibre GL + OpenFreeMap vector tiles (open source, no key). */

/** Vector style of the maps; override with VITE_MAP_STYLE_URL (e.g. a self-hosted OpenFreeMap). */
export const MAP_STYLE_URL: string = import.meta.env.VITE_MAP_STYLE_URL || 'https://tiles.openfreemap.org/styles/liberty';

/** Default start of the map when a venue has no position yet. */
export const DAKAR = { latitude: 14.7167, longitude: -17.4677 };
