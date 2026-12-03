import { BedDouble, MapPin, UtensilsCrossed } from 'lucide-react';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Link, Navigate, Route, Routes } from 'react-router-dom';
import { extractError } from '../../api/client';
import { fetchHostVenues } from '../../api/spaces';
import { RequireRole } from '../../app/guards';
import { SpaceLayout } from '../../components/space/SpaceLayout';
import { Alert, Badge, Button } from '../../components/ui';
import { SPACES } from '../../config/spaces';
import { VENUE_ACCESS_HINTS, VENUE_ACCESS_LABELS, VENUE_STATUS_LABELS } from '../../shared/apiContract';
import type { AuthUser, HostVenue } from '../../types';
import { ProReservationsPage } from './ProReservationsPage';
import { HostReviewsPage } from '../reviews/HostReviewsPage';
import { ProVenuePage } from './venue/ProVenuePage';
import { ClaimsPages } from '../claims/ClaimsPages';
import { MessagesPages } from '../messages/MessagesPages';
import { ProDashboardPage } from './dashboard/ProDashboardPage';

type ProVenue = HostVenue & { kind: 'hotel' | 'restaurant' };

/** Venues the host operates (`GET /host/venues`), with loading / error / empty states. */
function useHostVenues() {
  const [venues, setVenues] = useState<ProVenue[] | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      const { hotels, restaurants } = await fetchHostVenues();
      setVenues([
        ...hotels.map((v) => ({ ...v, kind: 'hotel' as const })),
        ...restaurants.map((v) => ({ ...v, kind: 'restaurant' as const })),
      ]);
    } catch (err) {
      setError(extractError(err, 'Impossible de charger vos établissements.'));
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  return { venues, error, retry: load };
}

function VenueCard({ venue }: { venue: ProVenue }) {
  const hotel = venue.kind === 'hotel';
  const count = hotel ? venue.rooms_count : venue.tables_count;
  return (
    <article className="rounded-xl border border-line bg-surface p-4">
      <div className="flex items-center gap-3">
        <span className="grid size-9 place-items-center rounded-full bg-linen text-espresso">
          {hotel ? <BedDouble size={17} /> : <UtensilsCrossed size={17} />}
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-semibold text-ink">{venue.name}</h3>
          <p className="text-xs text-ink-secondary">{hotel ? 'Hôtel' : 'Restaurant'}</p>
        </div>
        {count !== undefined ? (
          <Badge tone="subtle">
            {count} {hotel ? 'chambre' : 'table'}
            {count > 1 ? 's' : ''}
          </Badge>
        ) : null}
        {venue.my_role && venue.my_role !== 'owner' ? <Badge tone="outline">{VENUE_ACCESS_LABELS[venue.my_role]}</Badge> : null}
        {venue.status && venue.status !== 'published' ? (
          <Badge tone={venue.status === 'pending' ? 'warning' : 'danger'}>{VENUE_STATUS_LABELS[venue.status]}</Badge>
        ) : null}
      </div>
      <p className="mt-3 flex items-center gap-1.5 text-sm text-ink-secondary">
        <MapPin size={14} aria-hidden="true" /> {venue.address}, {venue.city}
      </p>
      {venue.my_role === 'reception' ? (
        <p className="mt-3 text-xs text-ink-secondary">Accès réception : {VENUE_ACCESS_HINTS.reception.toLowerCase()}.</p>
      ) : (
        <Link
          to={`/pro/etablissements/${hotel ? 'hotels' : 'restaurants'}/${venue.id}`}
          className="mt-3 inline-flex text-sm font-semibold text-espresso underline"
        >
          {hotel ? 'Gérer les chambres, les disponibilités et l’équipe' : 'Gérer la carte, les horaires et l’équipe'}
        </Link>
      )}
    </article>
  );
}

/** /pro — venues attached to the partner account. */
function ProVenuesPage() {
  const { venues, error, retry } = useHostVenues();
  if (error) {
    return (
      <Alert tone="danger" className="justify-between">
        <span>{error}</span>
        <Button variant="ghost" size="xs" onClick={() => void retry()}>
          Réessayer
        </Button>
      </Alert>
    );
  }
  if (!venues) return <p className="text-sm text-ink-secondary">Chargement de vos établissements…</p>;
  if (venues.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-line bg-surface p-8 text-center">
        <p className="font-semibold text-ink">Aucun établissement rattaché</p>
        <p className="mt-1 text-sm text-ink-secondary">
          Contactez l’équipe Staydine pour finaliser votre partenariat.
        </p>
      </div>
    );
  }
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {venues.map((venue) => (
        <VenueCard key={`${venue.kind}-${venue.id}`} venue={venue} />
      ))}
    </div>
  );
}

/** Pro space, mounted on `/pro/*` (host / admin; the role is re-checked with GET /me on entry). */
export function ProSpace({
  user,
  onUserUpdate,
  checkIn,
}: {
  user: AuthUser | null;
  onUserUpdate: (user: AuthUser) => void;
  /** The QR check-in element (existing ProScannerView). */
  checkIn: ReactNode;
}) {
  return (
    <RequireRole user={user} roles={['host', 'admin']} onUserUpdate={onUserUpdate}>
      <SpaceLayout space={SPACES.pro} user={user}>
        <Routes>
          <Route index element={<ProDashboardPage />} />
          <Route path="etablissements" element={<ProVenuesPage />} />
          <Route path="reservations" element={<ProReservationsPage />} />
          <Route path="avis" element={<HostReviewsPage />} />
          <Route path="messages/*" element={<MessagesPages space="host" base="/pro/messages" />} />
          <Route path="reclamations/*" element={<ClaimsPages space="host" base="/pro/reclamations" />} />
          <Route path="etablissements/:type/:id" element={<ProVenuePage />} />
          <Route path="check-in" element={checkIn} />
          <Route path="*" element={<Navigate to="/pro" replace />} />
        </Routes>
      </SpaceLayout>
    </RequireRole>
  );
}
