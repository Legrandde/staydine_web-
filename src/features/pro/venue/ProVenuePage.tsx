import { ArrowLeft } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { extractError } from '../../../api/client';
import { fetchHostVenueDetail } from '../../../api/spaces';
import { Alert, Button } from '../../../components/ui';
import { cx } from '../../../lib/utils';
import type { HostVenueDetail } from '../../../shared/apiContract';
import { pointOf } from '../../../lib/geo';
import type { GeoPoint } from '../../../types';
import { HoursPanel } from './HoursPanel';
import { LocationPanel } from './LocationPanel';
import { MenuPanel } from './MenuPanel';
import { PlanningPanel } from './PlanningPanel';
import { RoomsPanel } from './RoomsPanel';
import { TablesPanel } from './TablesPanel';
import { TeamPanel } from './TeamPanel';

type Tab = 'rooms' | 'planning' | 'menu' | 'tables' | 'hours' | 'location' | 'team';

const TABS: Record<'hotels' | 'restaurants', { id: Tab; label: string }[]> = {
  hotels: [
    { id: 'rooms', label: 'Chambres' },
    { id: 'planning', label: 'Disponibilités' },
    { id: 'location', label: 'Emplacement' },
    { id: 'team', label: 'Équipe' },
  ],
  restaurants: [
    { id: 'menu', label: 'Carte' },
    { id: 'tables', label: 'Tables & salles' },
    { id: 'hours', label: 'Horaires' },
    { id: 'location', label: 'Emplacement' },
    { id: 'team', label: 'Équipe' },
  ],
};

/** /pro/etablissements/:type/:id — the host manages one of their venues. */
export function ProVenuePage() {
  const params = useParams();
  const type = params.type === 'hotels' || params.type === 'restaurants' ? params.type : null;
  const id = Number(params.id);
  const [detail, setDetail] = useState<HostVenueDetail | null>(null);
  const [error, setError] = useState('');
  const [tab, setTab] = useState<Tab>(type === 'restaurants' ? 'menu' : 'rooms');

  const load = useCallback(async () => {
    if (!type || !id) return;
    setError('');
    try {
      setDetail(await fetchHostVenueDetail(type, id));
    } catch (err) {
      setError(extractError(err, 'Établissement introuvable.'));
    }
  }, [type, id]);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  if (!type || !id) return <Navigate to="/pro" replace />;

  const venue = detail?.venue;
  const update = (patch: Partial<HostVenueDetail['venue']>) =>
    setDetail((d) => (d ? { ...d, venue: { ...d.venue, ...patch } } : d));
  // latitude / longitude are not in the shared contract yet: kept on the venue object as sent by GuestHub.
  const updatePosition = (p: GeoPoint) => setDetail((d) => (d ? { ...d, venue: { ...d.venue, ...p } } : d));

  return (
    <div className="flex flex-col gap-4">
      <Link to="/pro/etablissements" className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-secondary hover:text-ink">
        <ArrowLeft size={15} /> Mes établissements
      </Link>

      {error ? (
        <Alert tone="danger" className="justify-between">
          <span>{error}</span>
          <Button variant="ghost" onClick={() => void load()}>
            Réessayer
          </Button>
        </Alert>
      ) : !venue ? (
        <p className="text-sm text-ink-secondary">Chargement…</p>
      ) : (
        <>
          <div>
            <h2 className="text-xl font-extrabold text-ink">{venue.name}</h2>
            <p className="text-sm text-ink-secondary">
              {venue.address}, {venue.city}
            </p>
          </div>
          <div className="flex gap-1" role="tablist">
            {TABS[type].map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => setTab(t.id)}
                className={cx(
                  'rounded px-3 py-1.5 text-sm font-semibold',
                  tab === t.id ? 'bg-espresso text-white' : 'bg-linen text-ink-secondary hover:text-ink'
                )}
              >
                {t.label}
              </button>
            ))}
          </div>

          {tab === 'rooms' ? <RoomsPanel hotelId={venue.id} rooms={venue.rooms ?? []} onChange={(rooms) => update({ rooms })} /> : null}
          {tab === 'planning' ? <PlanningPanel hotelId={venue.id} /> : null}
          {tab === 'location' ? (
            <LocationPanel
              type={type}
              venueId={venue.id}
              address={venue.address}
              city={venue.city}
              initial={pointOf(venue)}
              onSaved={updatePosition}
            />
          ) : null}
          {tab === 'team' ? <TeamPanel type={type} venueId={venue.id} /> : null}
          {tab === 'menu' ? (
            <MenuPanel restaurantId={venue.id} items={venue.menu_items ?? []} onChange={(menu_items) => update({ menu_items })} />
          ) : null}
          {tab === 'tables' ? <TablesPanel restaurantId={venue.id} /> : null}
          {tab === 'hours' ? (
            <HoursPanel restaurantId={venue.id} openings={venue.opening ?? []} onSaved={(opening) => update({ opening })} />
          ) : null}
        </>
      )}
    </div>
  );
}
