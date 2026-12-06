import { MapPin, Search } from 'lucide-react';
import { lazy, Suspense, useEffect, useState, type FormEvent } from 'react';
import { extractError } from '../../../api/client';
import { geocodeAddress, saveVenueLocation } from '../../../api/location';
import { Alert, Button, Field, Input } from '../../../components/ui';
import { formatPoint } from '../../../lib/geo';
import type { GeocodeResult, GeoPoint } from '../../../types';

const VenueMap = lazy(() => import('../../../components/map/VenueMap'));

/**
 * Position of the venue on the map: address search (GuestHub geocoder), then a draggable pin
 * (or a click on the map) to fine-tune before saving.
 */
export function LocationPanel({
  type,
  venueId,
  address,
  city,
  initial,
  onSaved,
}: {
  type: 'hotels' | 'restaurants';
  venueId: number;
  address: string;
  city: string;
  initial: GeoPoint | null;
  onSaved: (p: GeoPoint) => void;
}) {
  const [query, setQuery] = useState([address, city].filter(Boolean).join(', '));
  const [results, setResults] = useState<GeocodeResult[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [point, setPoint] = useState<GeoPoint | null>(initial);
  const [start, setStart] = useState<GeoPoint | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  // No position yet: open the map on the venue's city (Dakar when it cannot be found).
  useEffect(() => {
    if (initial || !city) return;
    let alive = true;
    geocodeAddress(city)
      .then((r) => {
        if (alive && r[0]) setStart({ latitude: r[0].latitude, longitude: r[0].longitude });
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [initial, city]);

  const pick = (p: GeoPoint) => {
    setSaved(false);
    setError('');
    setPoint(p);
  };

  const search = async (e: FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setSearching(true);
    setError('');
    try {
      setResults(await geocodeAddress(query.trim()));
    } catch (err) {
      setResults(null);
      setError(extractError(err, 'Recherche d’adresse indisponible pour le moment.'));
    } finally {
      setSearching(false);
    }
  };

  const save = async () => {
    if (!point) return;
    setBusy(true);
    setError('');
    try {
      await saveVenueLocation(type, venueId, point);
      onSaved(point);
      setSaved(true);
    } catch (err) {
      setError(extractError(err, 'Enregistrement impossible.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-4 rounded border border-line bg-surface p-4">
      <form onSubmit={search} className="flex flex-wrap items-end gap-2">
        <div className="min-w-[220px] flex-1">
          <Field label="Rechercher une adresse">
            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Rue, quartier, ville…" />
          </Field>
        </div>
        <Button type="submit" variant="secondary" disabled={searching || !query.trim()}>
          <Search size={15} /> {searching ? 'Recherche…' : 'Rechercher'}
        </Button>
      </form>

      {results ? (
        results.length ? (
          <ul className="flex flex-col divide-y divide-line rounded border border-line">
            {results.map((r) => (
              <li key={`${r.latitude},${r.longitude},${r.label}`}>
                <button
                  type="button"
                  onClick={() => {
                    pick({ latitude: r.latitude, longitude: r.longitude });
                    setResults(null);
                  }}
                  className="flex w-full items-start gap-2 px-3 py-2.5 text-left text-sm text-ink hover:bg-linen"
                >
                  <MapPin size={15} className="mt-0.5 shrink-0 text-ink-muted" />
                  {r.label}
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-ink-secondary">Aucune adresse trouvée. Placez le repère directement sur la carte.</p>
        )
      ) : null}

      <Suspense fallback={<div className="h-[380px] rounded bg-linen" />}>
        <VenueMap position={point} start={start} onPick={pick} label="Position de l’établissement" className="h-[380px]" />
      </Suspense>

      <p className="text-sm text-ink-secondary">
        {point ? (
          <>
            Coordonnées : <strong className="text-ink">{formatPoint(point)}</strong> — faites glisser le repère ou cliquez sur la carte pour
            ajuster.
          </>
        ) : (
          'Aucune position enregistrée : recherchez l’adresse ou cliquez sur la carte pour placer le repère.'
        )}
      </p>

      {error ? <Alert tone="danger">{error}</Alert> : null}
      {saved ? <Alert>Position enregistrée. Les clients voient désormais la carte et l’itinéraire.</Alert> : null}

      <div>
        <Button onClick={() => void save()} disabled={busy || !point}>
          {busy ? 'Enregistrement…' : 'Enregistrer la position'}
        </Button>
      </div>
    </div>
  );
}
