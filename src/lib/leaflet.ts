import 'leaflet/dist/leaflet.css';
import { Icon } from 'leaflet';
import iconUrl from 'leaflet/dist/images/marker-icon.png';
import iconRetinaUrl from 'leaflet/dist/images/marker-icon-2x.png';
import shadowUrl from 'leaflet/dist/images/marker-shadow.png';

/* Leaflet setup shared by every map (OpenStreetMap tiles, marker icon bundled by Vite). */

export const OSM_TILE_URL = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
export const OSM_ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

/** Default start of the map when a venue has no position yet. */
export const DAKAR: [number, number] = [14.7167, -17.4677];

/**
 * Leaflet's default icon resolves its images from the CSS path, which Vite rewrites:
 * build the icon from the imported assets instead.
 */
export const markerIcon = new Icon({
  iconUrl,
  iconRetinaUrl,
  shadowUrl,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  tooltipAnchor: [16, -28],
  shadowSize: [41, 41],
});
