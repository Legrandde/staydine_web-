import { Search } from 'lucide-react';
import { useMemo } from 'react';
import type { Hotel, Restaurant } from '../types';
import { CardGrid, Chip, SectionHeader } from './ui';
import { HotelCard, RestaurantCard } from './VenueCards';

export type SortBy = 'recommended' | 'rating' | 'price';

const SORTS: { id: SortBy; label: string }[] = [
  { id: 'recommended', label: 'Recommandés' },
  { id: 'rating', label: 'Mieux notés' },
  { id: 'price', label: 'Prix croissant' },
];

function sortVenues<T extends { rating: number }>(list: T[], sortBy: SortBy, price: (v: T) => number): T[] {
  if (sortBy === 'rating') return [...list].sort((a, b) => b.rating - a.rating);
  if (sortBy === 'price') return [...list].sort((a, b) => price(a) - price(b));
  return list;
}

const matches = (q: string, ...fields: string[]) => !q || fields.some((f) => f.toLowerCase().includes(q));

export function ListingView({
  mode,
  hotels,
  restaurants,
  favorites,
  query,
  sortBy,
  onQueryChange,
  onSortChange,
  onToggleFavorite,
  onSelectHotel,
  onSelectRestaurant,
}: {
  mode: 'hotels' | 'restaurants';
  hotels: Hotel[];
  restaurants: Restaurant[];
  favorites: string[];
  query: string;
  sortBy: SortBy;
  onQueryChange: (q: string) => void;
  onSortChange: (s: SortBy) => void;
  onToggleFavorite: (id: string) => void;
  onSelectHotel: (hotel: Hotel) => void;
  onSelectRestaurant: (rest: Restaurant, slot?: string) => void;
}) {
  const q = query.trim().toLowerCase();

  const filteredHotels = useMemo(
    () =>
      sortVenues(
        hotels.filter((h) => matches(q, h.name, h.city, h.neighborhood)),
        sortBy,
        (h) => h.pricePerNight
      ),
    [hotels, q, sortBy]
  );

  const filteredRestaurants = useMemo(
    () =>
      sortVenues(
        restaurants.filter((r) => matches(q, r.name, r.city, r.cuisineType)),
        sortBy,
        (r) => r.averagePrice
      ),
    [restaurants, q, sortBy]
  );

  return (
    <>
      <div className="mt-[22px] flex flex-wrap items-center gap-2.5 rounded-lg border border-line bg-canvas p-2.5">
        <label className="flex h-[42px] min-w-60 flex-1 items-center gap-2.5 rounded-md border border-line bg-surface px-3 text-ink-muted">
          <Search size={17} />
          <input
            className="flex-1 border-none bg-transparent text-sm text-ink outline-none"
            placeholder="Filtrer par nom, quartier, Almadies, Ngor, Saly..."
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
          />
        </label>
        <div className="flex flex-wrap gap-1.5">
          {SORTS.map((s) => (
            <Chip key={s.id} active={sortBy === s.id} onClick={() => onSortChange(s.id)}>
              {s.label}
            </Chip>
          ))}
        </div>
      </div>

      <section className="mt-10">
        {mode === 'hotels' ? (
          <>
            <SectionHeader
              level={1}
              title={`Hôtels disponibles (${filteredHotels.length})`}
              sub="Dakar, Saly et la Petite Côte · Remise membre -15 %"
            />
            <CardGrid>
              {filteredHotels.map((hotel) => (
                <HotelCard
                  key={hotel.id}
                  hotel={hotel}
                  isFavorite={favorites.includes(hotel.id)}
                  onOpen={onSelectHotel}
                  onToggleFavorite={onToggleFavorite}
                />
              ))}
            </CardGrid>
          </>
        ) : (
          <>
            <SectionHeader
              level={1}
              title={`Restaurants disponibles (${filteredRestaurants.length})`}
              sub="Choisissez un créneau pour réserver"
            />
            <CardGrid>
              {filteredRestaurants.map((rest) => (
                <RestaurantCard
                  key={rest.id}
                  restaurant={rest}
                  isFavorite={favorites.includes(rest.id)}
                  onOpen={onSelectRestaurant}
                  onToggleFavorite={onToggleFavorite}
                />
              ))}
            </CardGrid>
          </>
        )}
      </section>
    </>
  );
}
