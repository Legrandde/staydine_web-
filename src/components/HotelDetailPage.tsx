import { ArrowRight, BedDouble, Compass, Users } from 'lucide-react';
import { useState } from 'react';
import { formatFCFA, memberPrice } from '../lib/utils';
import type { Hotel } from '../types';
import { Button } from './ui';
import { PriceStrike, PriceValue } from './VenueCards';
import { VerifiedReviews } from '../features/reviews/VerifiedReviews';
import { DetailBlock, DetailPageFrame } from './VenueDetail';
import { VenueLocation } from './VenueLocation';
import { VirtualTourModal, type VirtualTourScene } from './VirtualTourModal';
import { favKey } from '../hooks/useFavorites';
import { ContactVenueButton } from '../features/messages/ContactVenueButton';

export function HotelDetailPage({
  hotel,
  isFavorite,
  onBack,
  onViewRooms,
  onToggleFavorite,
}: {
  hotel: Hotel;
  isFavorite: boolean;
  onBack: () => void;
  onViewRooms: () => void;
  onToggleFavorite: (id: string) => void;
}) {
  const [tourOpen, setTourOpen] = useState(false);

  const minPrice = hotel.rooms.length
    ? Math.min(...hotel.rooms.map((r) => r.pricePerNight))
    : hotel.pricePerNight;
  const maxGuests = hotel.rooms.length ? Math.max(...hotel.rooms.map((r) => r.maxGuests)) : 2;

  const sidebar = (
    <div className="flex flex-col gap-4">
      <div>
        <div className="text-xs font-semibold text-ink-muted">À partir de</div>
        <div className="mt-0.5">
          <PriceStrike>{formatFCFA(minPrice)}</PriceStrike>
          <PriceValue unit="/ nuit">{formatFCFA(memberPrice(minPrice))}</PriceValue>
        </div>
        <div className="mt-1 text-xs font-semibold text-success">Remise membre -15 % incluse</div>
      </div>

      <div className="grid grid-cols-2 gap-2.5 rounded bg-linen p-3.5 text-xs">
        <div>
          <div className="text-ink-muted">Chambres</div>
          <div className="mt-0.5 flex items-center gap-1.5 font-bold text-ink">
            <BedDouble size={14} /> {hotel.rooms.length} type{hotel.rooms.length > 1 ? 's' : ''}
          </div>
        </div>
        <div>
          <div className="text-ink-muted">Capacité</div>
          <div className="mt-0.5 flex items-center gap-1.5 font-bold text-ink">
            <Users size={14} /> Jusqu’à {maxGuests} pers.
          </div>
        </div>
      </div>

      <Button block onClick={onViewRooms}>
        Voir les chambres ({hotel.rooms.length}) <ArrowRight size={16} />
      </Button>

      <Button variant="linen" block onClick={() => setTourOpen(true)}>
        <Compass size={16} /> Visite virtuelle 360°
      </Button>

      <p className="text-center text-xs text-ink-muted">
        Comparez les prix, surfaces et capacités de chaque chambre sur la page dédiée.
      </p>
    </div>
  );

  return (
    <DetailPageFrame
      section="Hôtels"
      backLabel="Retour aux hôtels"
      name={hotel.name}
      location={`${hotel.address}, ${hotel.neighborhood}, ${hotel.city}`}
      rating={hotel.rating}
      reviewCount={hotel.reviewCount}
      image={hotel.image}
      gallery={hotel.rooms
        .flatMap((r) => [r.image, ...(r.gallery ?? [])])
        .filter((s): s is string => Boolean(s))}
      isFavorite={isFavorite}
      onBack={onBack}
      onToggleFavorite={() => onToggleFavorite(favKey('hotel', hotel.id))}
      actions={<ContactVenueButton type="hotel" id={hotel.id} name={hotel.name} />}
      sidebar={sidebar}
    >
      <DetailBlock title="À propos de l’établissement">
        <p className="text-[15px] leading-[1.65] text-ink-secondary">{hotel.description}</p>
      </DetailBlock>

      <DetailBlock title="Chambres et suites">
        <div className="flex flex-col items-start justify-between gap-4 rounded border border-line bg-canvas p-5 sm:flex-row sm:items-center">
          <div>
            <div className="text-base font-bold text-ink">
              {hotel.rooms.length} catégorie{hotel.rooms.length > 1 ? 's' : ''} de chambres disponibles
            </div>
            <p className="mt-1 text-sm text-ink-secondary">
              Consultez les photos, superficies, capacités et tarifs par nuit de chaque chambre.
            </p>
          </div>
          <Button variant="secondary" className="shrink-0" onClick={onViewRooms}>
            Voir les chambres <ArrowRight size={15} />
          </Button>
        </div>
      </DetailBlock>

      <VenueLocation position={hotel.position} address={[hotel.address, hotel.city].filter(Boolean).join(', ')} />

      <VerifiedReviews kind="hotel" venueId={hotel.id} title="Avis des voyageurs" />

      {tourOpen ? (
        <VirtualTourModal
          title={hotel.name}
          initialKey={`room:${hotel.id}:${hotel.rooms[0]?.id ?? 'main'}`}
          scenes={hotel.rooms.map(
            (r): VirtualTourScene => ({
              key: `room:${hotel.id}:${r.id}`,
              label: r.name,
              image: r.image || hotel.image,
              embedUrl: r.virtualTourUrl,
            })
          )}
          onClose={() => setTourOpen(false)}
        />
      ) : null}
    </DetailPageFrame>
  );
}
