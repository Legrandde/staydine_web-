import { useEffect } from 'react';
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import type { LeafletMouseEvent, Marker as LeafletMarker } from 'leaflet';
import { cx } from '../../lib/utils';
import { DAKAR, markerIcon, OSM_ATTRIBUTION, OSM_TILE_URL } from '../../lib/leaflet';
import type { GeoPoint } from '../../types';

type LatLng = [number, number];

/** Moves the view when the pin (or the start point) changes from outside the map. */
function Recenter({ center, zoom }: { center: LatLng; zoom: number }) {
  const map = useMap();
  const [lat, lng] = center;
  useEffect(() => {
    map.setView([lat, lng], Math.max(map.getZoom(), zoom));
  }, [map, lat, lng, zoom]);
  return null;
}

function ClickToPlace({ onPick }: { onPick: (p: GeoPoint) => void }) {
  useMapEvents({
    click: (e: LeafletMouseEvent) => onPick({ latitude: e.latlng.lat, longitude: e.latlng.lng }),
  });
  return null;
}

/**
 * OpenStreetMap map with the venue pin. Read-only by default; with `onPick` the pin is draggable
 * and a click on the map moves it.
 */
export default function VenueMap({
  position,
  start,
  zoom = 15,
  onPick,
  label,
  className,
}: {
  position: GeoPoint | null;
  /** Where to look when there is no pin yet (defaults to Dakar). */
  start?: GeoPoint | null;
  zoom?: number;
  onPick?: (p: GeoPoint) => void;
  /** Accessible name of the map. */
  label: string;
  className?: string;
}) {
  const center: LatLng = position
    ? [position.latitude, position.longitude]
    : start
      ? [start.latitude, start.longitude]
      : DAKAR;
  const viewZoom = position ? zoom : 12;

  return (
    <div role="region" aria-label={label} className={cx('isolate overflow-hidden rounded border border-line', className)}>
      <MapContainer center={center} zoom={viewZoom} scrollWheelZoom={Boolean(onPick)} className="size-full">
        <TileLayer url={OSM_TILE_URL} attribution={OSM_ATTRIBUTION} />
        <Recenter center={center} zoom={viewZoom} />
        {onPick ? <ClickToPlace onPick={onPick} /> : null}
        {position ? (
          <Marker
            position={[position.latitude, position.longitude]}
            icon={markerIcon}
            draggable={Boolean(onPick)}
            eventHandlers={
              onPick
                ? {
                    dragend: (e) => {
                      const ll = (e.target as LeafletMarker).getLatLng();
                      onPick({ latitude: ll.lat, longitude: ll.lng });
                    },
                  }
                : undefined
            }
          />
        ) : null}
      </MapContainer>
    </div>
  );
}
