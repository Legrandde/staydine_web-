import 'maplibre-gl/dist/maplibre-gl.css';
import { useEffect } from 'react';
import Map, { Marker, useMap, type MapLayerMouseEvent, type MarkerDragEvent } from 'react-map-gl/maplibre';
import { cx } from '../../lib/utils';
import { DAKAR, MAP_STYLE_URL } from '../../lib/map';
import type { GeoPoint } from '../../types';

/** Moves the view when the pin (or the start point) changes from outside the map. */
function Recenter({ latitude, longitude, zoom }: GeoPoint & { zoom: number }) {
  const { current: map } = useMap();
  useEffect(() => {
    if (!map) return;
    map.flyTo({ center: [longitude, latitude], zoom: Math.max(map.getZoom(), zoom) });
  }, [map, latitude, longitude, zoom]);
  return null;
}

/** Small pin drawn with theme tokens: espresso body, gold dot, tip on the point. */
function Pin() {
  return (
    <div className="mb-1.5 flex size-7 rotate-45 items-center justify-center rounded-full rounded-br-none border-2 border-surface bg-espresso shadow-md">
      <span className="size-2.5 rounded-full bg-accent" />
    </div>
  );
}

/**
 * OpenFreeMap vector map with the venue pin. Read-only by default; with `onPick` the pin is draggable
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
  const center = position ?? start ?? DAKAR;
  const viewZoom = position ? zoom : 12;

  return (
    <div role="region" aria-label={label} className={cx('isolate overflow-hidden rounded border border-line', className)}>
      <Map
        initialViewState={{ latitude: center.latitude, longitude: center.longitude, zoom: viewZoom }}
        mapStyle={MAP_STYLE_URL}
        scrollZoom={Boolean(onPick)}
        style={{ width: '100%', height: '100%' }}
        onClick={onPick ? (e: MapLayerMouseEvent) => onPick({ latitude: e.lngLat.lat, longitude: e.lngLat.lng }) : undefined}
      >
        <Recenter latitude={center.latitude} longitude={center.longitude} zoom={viewZoom} />
        {position ? (
          <Marker
            latitude={position.latitude}
            longitude={position.longitude}
            anchor="bottom"
            draggable={Boolean(onPick)}
            onDragEnd={onPick ? (e: MarkerDragEvent) => onPick({ latitude: e.lngLat.lat, longitude: e.lngLat.lng }) : undefined}
          >
            <Pin />
          </Marker>
        ) : null}
      </Map>
    </div>
  );
}
