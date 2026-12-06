import { ArrowRight, BedDouble, Calendar, Clock, Search, Users, UtensilsCrossed } from 'lucide-react';
import { favKey } from '../hooks/useFavorites';
import type { RecentSearch } from '../shared/apiContract';
import { RecentSearches } from './RecentSearches';
import { useState, type ReactNode } from 'react';
import { cx, todayISO } from '../lib/utils';
import type { Hotel, Restaurant } from '../types';
import { MemberBanner, PartnerSection } from './PartnerSection';
import { Button, CardGrid, Container, SectionHeader } from './ui';
import { buttonClass } from './buttonStyles';
import { HotelCard, RestaurantCard } from './VenueCards';

import type { TableSearch } from '../features/search/tableSearch';

export type SearchMode = 'hotels' | 'restaurants';

interface Props {
  hotels: Hotel[];
  restaurants: Restaurant[];
  favorites: string[];
  isLoggedIn: boolean;
  onToggleFavorite: (id: string) => void;
  onSelectHotel: (hotel: Hotel) => void;
  onSelectRestaurant: (rest: Restaurant, slot?: string) => void;
  /** `table`: restaurants only, the date, time and party chosen in the hero search. */
  onSearchSubmit: (params: { mode: SearchMode; destination: string; table?: TableSearch }) => void;
  onOpenAuth: () => void;
  onAddEstablishment: () => void;
  recentSearches?: RecentSearch[];
  onRemoveSearch?: (id: number) => void;
  onClearSearches?: () => void;
}

const REGIONS_SENEGAL = [
  { name: 'Dakar', query: 'Dakar', image: '/images/hero-hotel.jpg', large: true },
  { name: 'Thiès, Saly Portudal', query: 'Saly', image: '/images/H2.jpg', large: true },
  { name: 'Saint-Louis', query: 'Saint-Louis', image: '/images/region-saint-louis.jpg', large: false },
  { name: 'Ziguinchor, Casamance', query: 'Casamance', image: '/images/region-casamance.jpg', large: false },
  { name: 'Fatick, Sine-Saloum', query: 'Saloum', image: '/images/region-saloum.jpg', large: false },
];

function SenegalFlagBadge() {
  return (
    <svg
      width="20"
      height="14"
      viewBox="0 0 18 12"
      className="shrink-0 rounded shadow-xs"
      aria-label="Sénégal"
    >
      <rect width="6" height="12" fill="#00853F" />
      <rect x="6" width="6" height="12" fill="#FDEF42" />
      <rect x="12" width="6" height="12" fill="#E31B23" />
      <polygon
        points="9,3.6 9.55,5.25 11.3,5.25 9.9,6.25 10.42,7.9 9,6.9 7.58,7.9 8.1,6.25 6.7,5.25 8.45,5.25"
        fill="#00853F"
      />
    </svg>
  );
}

const OFFERS: { mode: SearchMode; title: string; text: string; cta: string; image: string; linen?: boolean }[] = [
  {
    mode: 'hotels',
    title: 'Économisez 15 % sur tous les hôtels',
    text: 'Remise membre appliquée automatiquement, annulation gratuite et Pass QR immédiat.',
    cta: 'Voir les hôtels',
    image: '/images/hero-hotel.jpg',
  },
  {
    mode: 'restaurants',
    title: 'Réservez et pré-commandez votre table',
    text: 'Choisissez votre créneau et vos plats à l’avance dans les meilleures tables de Dakar.',
    cta: 'Voir les restaurants',
    image: '/images/restaut2.jpg',
    linen: true,
  },
];

const searchInput = 'w-full border-none bg-transparent text-sm font-medium text-ink outline-none';

function SearchCell({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <label className="flex min-h-12 items-center gap-2.5 rounded bg-canvas px-3 py-2 text-ink-secondary">
      {icon}
      {children}
    </label>
  );
}

function HeroSearch({ onSearchSubmit }: Pick<Props, 'onSearchSubmit'>) {
  const [mode, setMode] = useState<SearchMode>('hotels');
  const [destination, setDestination] = useState('');
  const [checkIn, setCheckIn] = useState(todayISO);
  const [nightsOrTime, setNightsOrTime] = useState('2');
  const [guests, setGuests] = useState('2');
  const isHotels = mode === 'hotels';

  const tab = (value: SearchMode, icon: ReactNode, label: string, preset: string) => (
    <button
      type="button"
      role="tab"
      aria-selected={mode === value}
      className={cx(
        'inline-flex items-center gap-[7px] px-5 py-2.5 text-[13px] font-semibold transition-colors',
        mode === value ? 'bg-surface text-ink' : 'text-white/90'
      )}
      onClick={() => {
        setMode(value);
        setNightsOrTime(preset);
      }}
    >
      {icon} {label}
    </button>
  );

  return (
    <div className="mt-[30px] w-full text-left">
      <div className="inline-flex overflow-hidden rounded-t bg-espresso/75" role="tablist">
        {tab('hotels', <BedDouble size={15} />, 'Hôtels', '2')}
        {tab('restaurants', <UtensilsCrossed size={15} />, 'Restaurants', '20:00')}
      </div>

      <form
        className="grid grid-cols-1 gap-1.5 rounded rounded-tl-none bg-surface p-2 shadow-bar sm:grid-cols-2 lg:grid-cols-[1.45fr_1fr_0.95fr_0.85fr_auto]"
        onSubmit={(e) => {
          e.preventDefault();
          onSearchSubmit({
            mode,
            destination: destination.trim(),
            table: isHotels ? undefined : { date: checkIn, time: nightsOrTime, guests: Number(guests) },
          });
        }}
      >
        <SearchCell icon={isHotels ? <BedDouble size={17} /> : <UtensilsCrossed size={17} />}>
          <input
            className={searchInput}
            placeholder={isHotels ? 'Où allez-vous ? (Dakar, Almadies, Saly...)' : 'Quel quartier ou restaurant ?'}
            value={destination}
            onChange={(e) => setDestination(e.target.value)}
          />
        </SearchCell>
        <SearchCell icon={<Calendar size={17} />}>
          <input type="date" className={searchInput} value={checkIn} onChange={(e) => setCheckIn(e.target.value)} />
        </SearchCell>
        <SearchCell icon={isHotels ? <Calendar size={17} /> : <Clock size={17} />}>
          <select className={searchInput} value={nightsOrTime} onChange={(e) => setNightsOrTime(e.target.value)}>
            {isHotels ? (
              <>
                <option value="1">1 nuit</option>
                <option value="2">2 nuits</option>
                <option value="3">3 nuits</option>
                <option value="5">5 nuits</option>
              </>
            ) : (
              <>
                <option value="13:00">13:00, Déjeuner</option>
                <option value="19:30">19:30, Dîner</option>
                <option value="20:00">20:00, Dîner</option>
                <option value="21:00">21:00, Dîner</option>
              </>
            )}
          </select>
        </SearchCell>
        <SearchCell icon={<Users size={17} />}>
          <select className={searchInput} value={guests} onChange={(e) => setGuests(e.target.value)}>
            <option value="1">1 personne</option>
            <option value="2">2 personnes</option>
            <option value="4">4 personnes</option>
            <option value="6">6 personnes</option>
          </select>
        </SearchCell>
        <button
          type="submit"
          className={buttonClass('primary', false, 'self-stretch sm:col-span-2 lg:col-span-1')}
        >
          <Search size={16} /> Rechercher
        </button>
      </form>
    </div>
  );
}

export function LandingView(props: Props) {
  const { hotels, restaurants, favorites, onToggleFavorite, onSearchSubmit } = props;
  const seeAll = (mode: SearchMode, label: string) => (
    <Button variant="linen" onClick={() => onSearchSubmit({ mode, destination: '' })}>
      {label} <ArrowRight size={14} />
    </Button>
  );

  return (
    <>
      <section className="relative flex min-h-[500px] w-full flex-col justify-center overflow-hidden px-5 pt-14 pb-12 sm:min-h-[560px] sm:px-8 lg:min-h-[620px]">
        <img src="/images/hero-hotel.jpg" alt="Staydine Sénégal" className="absolute inset-0 size-full object-cover motion-safe:animate-hero-zoom" />
        <div className="absolute inset-0 bg-linear-to-b from-scrim/48 via-scrim/42 to-scrim/72" />
        <div className="relative z-2 mx-auto flex w-full max-w-[900px] flex-col items-center text-center text-white">
          <h1 className="max-w-[740px] text-[clamp(30px,4.4vw,48px)] leading-[1.1] font-extrabold tracking-[-0.03em] motion-safe:animate-fade-up">
            Trouvez votre prochain séjour ou votre prochaine table
          </h1>
          <p className="mt-3 max-w-[600px] text-base text-white/90 motion-safe:animate-fade-up motion-safe:[animation-delay:120ms]">
            Comparez les meilleurs hôtels et restaurants du Sénégal, avec remise membre -15 % et Pass QR
            instantané.
          </p>
          <div className="w-full motion-safe:animate-fade-up motion-safe:[animation-delay:240ms]">
            <HeroSearch onSearchSubmit={onSearchSubmit} />
          </div>
          {props.recentSearches?.length ? (
            <div className="w-full motion-safe:animate-fade-up motion-safe:[animation-delay:360ms]">
              <RecentSearches
                items={props.recentSearches}
                onPick={(s) => onSearchSubmit({ mode: s.type === 'restaurant' ? 'restaurants' : 'hotels', destination: s.query })}
                onRemove={props.onRemoveSearch}
                onClear={props.onClearSearches}
              />
            </div>
          ) : null}
        </div>
      </section>

      <Container>
        <section className="mt-10">
        <SectionHeader title="Offres" sub="Avantages immédiats pour vos réservations sur Staydine" />
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {OFFERS.map((offer) => (
            <div
              key={offer.mode}
              className={cx(
                'flex items-center justify-between gap-4 rounded border border-line px-5 py-[18px]',
                offer.linen ? 'bg-linen' : 'bg-surface'
              )}
            >
              <div>
                <h3 className="text-[17px] font-bold">{offer.title}</h3>
                <p className="mt-1 text-[13px] text-ink-secondary">{offer.text}</p>
                <Button variant="secondary" className="mt-3.5" onClick={() => onSearchSubmit({ mode: offer.mode, destination: '' })}>
                  {offer.cta}
                </Button>
              </div>
              <img src={offer.image} alt={offer.title} className="size-[108px] shrink-0 rounded object-cover" />
            </div>
          ))}
        </div>
      </section>

      <section className="mt-10">
        <SectionHeader
          title="Explorer par régions du Sénégal"
          sub="Les destinations les plus prisées pour vos séjours et vos tables"
        />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-6">
          {REGIONS_SENEGAL.map((region) => (
            <button
              key={region.name}
              type="button"
              onClick={() => onSearchSubmit({ mode: 'hotels', destination: region.query })}
              className={cx(
                'group relative overflow-hidden rounded bg-espresso text-left',
                region.large ? 'h-[230px] sm:h-[260px] lg:col-span-3' : 'h-[210px] sm:h-[225px] lg:col-span-2'
              )}
            >
              <img
                src={region.image}
                alt={region.name}
                className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-b from-scrim/65 via-scrim/10 to-transparent" />
              <div className="absolute top-4 left-4 flex items-center gap-2 text-lg font-extrabold tracking-[-0.02em] text-white sm:text-xl">
                <span>{region.name}</span>
                <SenegalFlagBadge />
              </div>
            </button>
          ))}
        </div>
      </section>

      <section className="mt-10">
        <SectionHeader
          title="Hôtels appréciés des voyageurs"
          sub="Tarifs membre -15 % inclus et confirmation instantanée"
          action={seeAll('hotels', 'Tous les hôtels')}
        />
        <CardGrid>
          {hotels.map((hotel) => (
            <HotelCard
              key={hotel.id}
              hotel={hotel}
              showPerks
              cta="Voir"
              isFavorite={favorites.includes(favKey('hotel', hotel.id))}
              onOpen={props.onSelectHotel}
              onToggleFavorite={onToggleFavorite}
            />
          ))}
        </CardGrid>
      </section>

      <section className="mt-10">
        <SectionHeader
          title="Restaurants disponibles ce soir"
          sub="Réservez un créneau et pré-commandez vos plats"
          action={seeAll('restaurants', 'Tous les restaurants')}
        />
        <CardGrid>
          {restaurants.map((rest) => (
            <RestaurantCard
              key={rest.id}
              restaurant={rest}
              isFavorite={favorites.includes(favKey('restaurant', rest.id))}
              onOpen={props.onSelectRestaurant}
              onToggleFavorite={onToggleFavorite}
            />
          ))}
        </CardGrid>
      </section>

        {!props.isLoggedIn ? <MemberBanner onOpenAuth={props.onOpenAuth} /> : null}
        <PartnerSection onAddEstablishment={props.onAddEstablishment} />
      </Container>
    </>
  );
}
