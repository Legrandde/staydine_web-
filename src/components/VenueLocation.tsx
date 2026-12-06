import { Navigation } from 'lucide-react';
import { lazy, Suspense } from 'react';
import { directionsUrl } from '../lib/geo';
import type { GeoPoint } from '../types';
import { buttonClass } from './buttonStyles';
import { DetailBlock } from './VenueDetail';

// Leaflet is only downloaded when a venue page with a position is opened.
const VenueMap = lazy(() => import('./map/VenueMap'));

/** "Emplacement" block of a venue page: read-only map + Google Maps directions. Hidden without coordinates. */
export function VenueLocation({ position, address }: { position?: GeoPoint | null; address: string }) {
  if (!position) return null;
  return (
    <DetailBlock title="Emplacement">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-ink-secondary">{address}</p>
        <a href={directionsUrl(position)} target="_blank" rel="noopener noreferrer" className={buttonClass('secondary')}>
          <Navigation size={15} /> Itinéraire
        </a>
      </div>
      <Suspense fallback={<div className="h-[260px] rounded bg-linen" />}>
        <VenueMap position={position} label="Carte de l’établissement" className="h-[260px]" />
      </Suspense>
    </DetailBlock>
  );
}
