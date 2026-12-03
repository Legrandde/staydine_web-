import { BedDouble, Clock, UtensilsCrossed, X } from 'lucide-react';
import { HotelCard, RestaurantCard } from '../../components/VenueCards';
import { favKey } from '../../hooks/useFavorites';
import type { RecentSearch } from '../../shared/apiContract';
import type { Hotel, Restaurant } from '../../types';

/** Client space: saved venues (synced with the mobile app) and recent searches. */
export function FavoritesPage({
  hotels,
  restaurants,
  favorites,
  onToggleFavorite,
  onOpenHotel,
  onOpenRestaurant,
  searches,
  onPickSearch,
  onRemoveSearch,
  onClearSearches,
}: {
  hotels: Hotel[];
  restaurants: Restaurant[];
  favorites: string[];
  onToggleFavorite: (key: string) => void;
  onOpenHotel: (hotel: Hotel) => void;
  onOpenRestaurant: (rest: Restaurant, slot?: string) => void;
  searches: RecentSearch[];
  onPickSearch: (s: RecentSearch) => void;
  onRemoveSearch: (id: number) => void;
  onClearSearches: () => void;
}) {
  const savedHotels = hotels.filter((h) => favorites.includes(favKey('hotel', h.id)));
  const savedRestaurants = restaurants.filter((r) => favorites.includes(favKey('restaurant', r.id)));
  const empty = savedHotels.length + savedRestaurants.length === 0;

  return (
    <div className="flex flex-col gap-8">
      <section aria-labelledby="fav-title">
        <h2 id="fav-title" className="mb-3 text-base font-bold text-ink">Établissements enregistrés</h2>
        {empty ? (
          <p className="text-sm text-ink-secondary">
            Aucun favori pour l'instant. Touchez le cœur d'un hôtel ou d'un restaurant pour le retrouver ici et sur l'application mobile.
          </p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {savedHotels.map((hotel) => (
              <HotelCard key={`h-${hotel.id}`} hotel={hotel} isFavorite onOpen={onOpenHotel} onToggleFavorite={onToggleFavorite} />
            ))}
            {savedRestaurants.map((rest) => (
              <RestaurantCard key={`r-${rest.id}`} restaurant={rest} isFavorite onOpen={onOpenRestaurant} onToggleFavorite={onToggleFavorite} />
            ))}
          </div>
        )}
      </section>

      <section aria-labelledby="search-title">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 id="search-title" className="text-base font-bold text-ink">Recherches récentes</h2>
          {searches.length ? (
            <button type="button" className="text-sm font-semibold text-ink-secondary hover:text-ink" onClick={onClearSearches}>
              Tout effacer
            </button>
          ) : null}
        </div>
        {searches.length === 0 ? (
          <p className="text-sm text-ink-secondary">Vos recherches apparaîtront ici.</p>
        ) : (
          <ul className="divide-y divide-line rounded-xl border border-line bg-surface">
            {searches.map((s) => (
              <li key={s.id} className="flex items-center gap-2 px-4 py-2.5">
                <button type="button" className="flex flex-1 items-center gap-2 text-left text-sm text-ink hover:underline" onClick={() => onPickSearch(s)}>
                  {s.type === 'restaurant' ? <UtensilsCrossed size={15} /> : <BedDouble size={15} />}
                  <span className="font-semibold">{s.query}</span>
                  {s.searched_at ? (
                    <span className="inline-flex items-center gap-1 text-xs text-ink-secondary">
                      <Clock size={12} />
                      {new Date(s.searched_at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}
                    </span>
                  ) : null}
                </button>
                <button type="button" className="rounded p-1 text-ink-secondary hover:text-ink" aria-label={`Retirer ${s.query}`} onClick={() => onRemoveSearch(s.id)}>
                  <X size={15} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
