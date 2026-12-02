import { ArrowRight, BedDouble, Compass, Users } from 'lucide-react';
import { useState } from 'react';
import { formatFCFA, memberPrice } from '../lib/utils';
import type { Hotel, ReviewDraft } from '../types';
import { Button } from './ui';
import { PriceStrike, PriceValue } from './VenueCards';
import { DetailBlock, DetailPageFrame, ReviewsBlock } from './VenueDetail';
import { VirtualTourModal, type VirtualTourScene } from './VirtualTourModal';

export function HotelDetailPage({
  hotel,
  isFavorite,
  defaultAuthor,
  onBack,
  onViewRooms,
  onToggleFavorite,
  onAddReview,
}: {
  hotel: Hotel;
  isFavorite: boolean;
  defaultAuthor?: string;
  onBack: () => void;
  onViewRooms: () => void;
  onToggleFavorite: (id: string) => void;
  onAddReview: (hotelId: string, review: ReviewDraft) => void;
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

      <div className="grid grid-cols-2 gap-2.5 rounded-xl bg-linen p-3.5 text-xs">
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

      <Button size="lg" block onClick={onViewRooms}>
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
      onToggleFavorite={() => onToggleFavorite(hotel.id)}
      sidebar={sidebar}
    >
      <DetailBlock title="À propos de l’établissement">
        <p className="text-[15px] leading-[1.65] text-ink-secondary">{hotel.description}</p>
      </DetailBlock>

      <DetailBlock title="Chambres et suites">
        <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-line bg-canvas p-5 sm:flex-row sm:items-center">
          <div>
            <div className="text-base font-bold text-ink">
              {hotel.rooms.length} catégorie{hotel.rooms.length > 1 ? 's' : ''} de chambres disponibles
            </div>
            <p className="mt-1 text-sm text-ink-secondary">
              Consultez les photos, superficies, capacités et tarifs par nuit de chaque chambre.
            </p>
          </div>
          <Button variant="secondary" onClick={onViewRooms}>
            Voir les chambres <ArrowRight size={15} />
          </Button>
        </div>
      </DetailBlock>

      <ReviewsBlock
        title={`Avis des voyageurs (${hotel.reviewCount})`}
        reviews={hotel.reviews}
        placeholder="Partagez votre expérience..."
        defaultAuthor={defaultAuthor}
        onSubmit={(draft) => onAddReview(hotel.id, draft)}
      />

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
