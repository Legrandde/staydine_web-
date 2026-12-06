import { MapPin, Search } from 'lucide-react';
import { TableSearchBar } from '../features/search/TableSearchBar';
import { formatSearchDate, isBookableAt, useRestaurantsAvailability, type TableSearch } from '../features/search/tableSearch';
import { useMemo, useState } from 'react';
import type { Hotel, Restaurant } from '../types';
import { Button, CardGrid, Chip, SectionHeader } from './ui';
import { HotelCard, RestaurantCard } from './VenueCards';
import { favKey } from '../hooks/useFavorites';

export type SortBy = 'recommended' | 'rating' | 'price';

const SORTS: { id: SortBy; label: string }[] = [
  { id: 'recommended', label: 'Recommandés' },
  { id: 'rating', label: 'Mieux notés' },
  { id: 'price', label: 'Prix croissant' },
];

const REGIONS: { id: string; label: string; keywords: string[]; cities: string[] }[] = [
  {
    id: 'dakar',
    label: 'Dakar',
    keywords: ['dakar', 'almadies', 'ngor', 'plateau', 'corniche'],
    cities: ['Almadies', 'Corniche Ouest', 'Ngor', 'Plateau'],
  },
  {
    id: 'thies',
    label: 'Thiès (Saly)',
    keywords: ['thiès', 'thies', 'saly', 'somone', 'mbour', 'petite côte'],
    cities: ['Saly', 'Saly Portudal', 'Somone', 'Mbour'],
  },
  {
    id: 'saint-louis',
    label: 'Saint-Louis',
    keywords: ['saint-louis', 'langue de barbarie'],
    cities: ['Saint-Louis', 'Langue de Barbarie'],
  },
  {
    id: 'ziguinchor',
    label: 'Ziguinchor (Casamance)',
    keywords: ['ziguinchor', 'casamance', 'cap skirring'],
    cities: ['Ziguinchor', 'Cap Skirring'],
  },
  {
    id: 'fatick',
    label: 'Fatick (Sine-Saloum)',
    keywords: ['fatick', 'saloum', 'ndangane', 'toubacouta'],
    cities: ['Ndangane', 'Toubacouta', 'Foundiougne'],
  },
];

function sortVenues<T extends { rating: number }>(list: T[], sortBy: SortBy, price: (v: T) => number): T[] {
  if (sortBy === 'rating') return [...list].sort((a, b) => b.rating - a.rating);
  if (sortBy === 'price') return [...list].sort((a, b) => price(a) - price(b));
  return list;
}

const matchesQuery = (q: string, ...fields: string[]) =>
  !q || fields.some((f) => f.toLowerCase().includes(q));

function matchesLocation(regionId: string, city: string, ...fields: string[]): boolean {
  const haystack = fields.join(' ').toLowerCase();
  if (regionId) {
    const region = REGIONS.find((r) => r.id === regionId);
    if (region && !region.keywords.some((kw) => haystack.includes(kw))) return false;
  }
  if (city && !haystack.includes(city.toLowerCase())) return false;
  return true;
}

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
  tableSearch = null,
  onTableSearchChange,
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
  /** Restaurants only: date, time and party; full or closed restaurants are then hidden. */
  tableSearch?: TableSearch | null;
  onTableSearchChange?: (next: TableSearch | null) => void;
}) {
  const [regionId, setRegionId] = useState('');
  const [showUnavailable, setShowUnavailable] = useState(false);
  const statuses = useRestaurantsAvailability(mode === 'restaurants' ? tableSearch : null);
  const [cityFilter, setCityFilter] = useState('');
  const q = query.trim().toLowerCase();

  const activeRegion = REGIONS.find((r) => r.id === regionId);

  const filteredHotels = useMemo(
    () =>
      sortVenues(
        hotels.filter(
          (h) =>
            matchesQuery(q, h.name, h.city, h.neighborhood, h.address) &&
            matchesLocation(regionId, cityFilter, h.city, h.neighborhood, h.address)
        ),
        sortBy,
        (h) => h.pricePerNight
      ),
    [hotels, q, regionId, cityFilter, sortBy]
  );

  const filteredRestaurants = useMemo(
    () =>
      sortVenues(
        restaurants.filter(
          (r) =>
            matchesQuery(q, r.name, r.city, r.neighborhood, r.cuisineType) &&
            matchesLocation(regionId, cityFilter, r.city, r.neighborhood, r.address)
        ),
        sortBy,
        (r) => r.averagePrice
      ),
    [restaurants, q, regionId, cityFilter, sortBy]
  );
  const bookableRestaurants = filteredRestaurants.filter((r) => isBookableAt(statuses, r.id));
  const unavailableRestaurants = filteredRestaurants.filter((r) => !isBookableAt(statuses, r.id));
  const openRestaurant = (rest: Restaurant, slot?: string) => onSelectRestaurant(rest, slot ?? tableSearch?.time);

  const resetFilters = () => {
    setRegionId('');
    setCityFilter('');
    onQueryChange('');
  };

  const isEmpty = mode === 'hotels' ? filteredHotels.length === 0 : bookableRestaurants.length === 0;

  return (
    <>
      <div className="mt-[22px] flex flex-wrap items-center gap-2.5 rounded border border-line bg-canvas p-2.5">
        <label className="flex h-[42px] min-w-[220px] flex-1 items-center gap-2.5 rounded border border-line bg-surface px-3 text-ink-muted">
          <Search size={17} />
          <input
            className="flex-1 border-none bg-transparent text-sm text-ink outline-none"
            placeholder="Filtrer par nom, quartier, Almadies, Ngor, Saly..."
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
          />
        </label>

        {/* Region select */}
        <label className="flex h-[42px] items-center gap-2 rounded border border-line bg-surface px-3 text-ink-muted">
          <MapPin size={15} />
          <select
            aria-label="Filtrer par région"
            value={regionId}
            onChange={(e) => {
              setRegionId(e.target.value);
              setCityFilter('');
            }}
            className="border-none bg-transparent text-sm font-medium text-ink outline-none"
          >
            <option value="">Toutes les régions</option>
            {REGIONS.map((r) => (
              <option key={r.id} value={r.id}>
                {r.label}
              </option>
            ))}
          </select>
        </label>

        {/* City / neighborhood select for selected region */}
        {activeRegion ? (
          <label className="flex h-[42px] items-center rounded border border-line bg-surface px-3">
            <select
              aria-label="Filtrer par ville ou quartier"
              value={cityFilter}
              onChange={(e) => setCityFilter(e.target.value)}
              className="border-none bg-transparent text-sm font-medium text-ink outline-none"
            >
              <option value="">Toute la région ({activeRegion.label})</option>
              {activeRegion.cities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
        ) : null}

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
              sub={
                activeRegion
                  ? `Région ${activeRegion.label}${cityFilter ? `, ${cityFilter}` : ''}`
                  : 'Dakar, Saly et les principales régions du Sénégal'
              }
            />
            {isEmpty ? (
              <div className="rounded border border-line bg-canvas p-8 text-center">
                <p className="text-sm text-ink-secondary">
                  Aucun hôtel trouvé pour cette sélection.
                </p>
                <Button variant="linen" className="mt-3" onClick={resetFilters}>
                  Réinitialiser les filtres
                </Button>
              </div>
            ) : (
              <CardGrid>
                {filteredHotels.map((hotel) => (
                  <HotelCard
                    key={hotel.id}
                    hotel={hotel}
                    isFavorite={favorites.includes(favKey('hotel', hotel.id))}
                    onOpen={onSelectHotel}
                    onToggleFavorite={onToggleFavorite}
                  />
                ))}
              </CardGrid>
            )}
          </>
        ) : (
          <>
            <SectionHeader
              level={1}
              title={`Restaurants disponibles (${bookableRestaurants.length})`}
              sub={
                tableSearch
                  ? `Table libre le ${formatSearchDate(tableSearch.date)} à ${tableSearch.time} pour ${tableSearch.guests} pers.`
                  : activeRegion
                    ? `Région ${activeRegion.label}${cityFilter ? `, ${cityFilter}` : ''}`
                    : 'Choisissez une table et votre menu à l’avance'
              }
            />
            {onTableSearchChange ? (
              <div className="-mt-3 mb-5">
                <TableSearchBar
                  value={tableSearch}
                  onChange={onTableSearchChange}
                  hiddenCount={unavailableRestaurants.length}
                  showHidden={showUnavailable}
                  onToggleHidden={() => setShowUnavailable((v) => !v)}
                />
              </div>
            ) : null}
            {isEmpty ? (
              <div className="rounded border border-line bg-canvas p-8 text-center">
                <p className="text-sm text-ink-secondary">
                  {tableSearch && unavailableRestaurants.length
                    ? `Aucun restaurant n’a de table libre à ${tableSearch.time} pour ${tableSearch.guests} pers. Essayez un autre horaire.`
                    : 'Aucun restaurant trouvé pour cette sélection.'}
                </p>
                <Button variant="linen" className="mt-3" onClick={resetFilters}>
                  Réinitialiser les filtres
                </Button>
              </div>
            ) : (
              <CardGrid>
                {bookableRestaurants.map((rest) => (
                  <RestaurantCard
                    key={rest.id}
                    restaurant={rest}
                    isFavorite={favorites.includes(favKey('restaurant', rest.id))}
                    onOpen={openRestaurant}
                    onToggleFavorite={onToggleFavorite}
                  />
                ))}
              </CardGrid>
            )}
            {tableSearch && showUnavailable && unavailableRestaurants.length ? (
              <>
                <h2 className="mb-3 mt-8 text-sm font-semibold text-ink-secondary">
                  Complets ou fermés à {tableSearch.time}
                </h2>
                <CardGrid>
                  {unavailableRestaurants.map((rest) => (
                    <div key={rest.id} className="opacity-60" title={statuses?.[rest.id] === 'closed' ? `Fermé à ${tableSearch.time}` : `Complet à ${tableSearch.time}`}>
                      <RestaurantCard
                        restaurant={rest}
                        isFavorite={favorites.includes(favKey('restaurant', rest.id))}
                        onOpen={(r) => onSelectRestaurant(r)}
                        onToggleFavorite={onToggleFavorite}
                      />
                    </div>
                  ))}
                </CardGrid>
              </>
            ) : null}
          </>
        )}
      </section>
    </>
  );
}
