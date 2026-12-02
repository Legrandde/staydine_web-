import { ArrowRight, BedDouble, Calendar, Clock, Search, Users, UtensilsCrossed } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { cx, todayISO } from '../lib/utils';
import type { Hotel, Restaurant } from '../types';
import { MemberBanner, PartnerSection } from './PartnerSection';
import { Button, CardGrid, SectionHeader } from './ui';
import { HotelCard, RestaurantCard } from './VenueCards';

export type SearchMode = 'hotels' | 'restaurants';

interface Props {
  hotels: Hotel[];
  restaurants: Restaurant[];
  favorites: string[];
  isLoggedIn: boolean;
  onToggleFavorite: (id: string) => void;
  onSelectHotel: (hotel: Hotel) => void;
  onSelectRestaurant: (rest: Restaurant, slot?: string) => void;
  onSearchSubmit: (params: { mode: SearchMode; destination: string }) => void;
  onOpenAuth: () => void;
  onAddEstablishment: () => void;
}

const DESTINATIONS = [
  { name: 'Almadies', city: 'Dakar', count: '14 hôtels & tables', image: '/images/H1.jpg' },
  { name: 'Corniche Ouest', city: 'Dakar', count: '11 hôtels & tables', image: '/images/hero-hotel.jpg' },
  { name: 'Plateau', city: 'Dakar', count: '9 hôtels & tables', image: '/images/restaut.jpg' },
  { name: 'Saly', city: 'Petite Côte', count: '14 hôtels & tables', image: '/images/H2.jpg' },
];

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
    <label className="flex min-h-12 items-center gap-2.5 rounded-lg bg-canvas px-3 py-2 text-ink-secondary">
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
      <div className="inline-flex overflow-hidden rounded-t-lg bg-espresso/75" role="tablist">
        {tab('hotels', <BedDouble size={15} />, 'Hôtels', '2')}
        {tab('restaurants', <UtensilsCrossed size={15} />, 'Restaurants', '20:00')}
      </div>

      <form
        className="grid grid-cols-1 gap-1.5 rounded-xl rounded-tl-none bg-surface p-2 shadow-bar sm:grid-cols-2 lg:grid-cols-[1.45fr_1fr_0.95fr_0.85fr_auto]"
        onSubmit={(e) => {
          e.preventDefault();
          onSearchSubmit({ mode, destination: destination.trim() });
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
          className="inline-flex min-h-12 items-center justify-center gap-1.5 rounded-lg bg-accent px-6 text-sm font-bold text-ink transition-colors hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:col-span-2 lg:col-span-1"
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
      <section className="relative mt-[18px] flex min-h-[440px] flex-col justify-center overflow-hidden rounded-[20px] px-8 pt-[52px] pb-11">
        <img src="/images/hero-hotel.jpg" alt="Staydine Sénégal" className="absolute inset-0 size-full object-cover" />
        <div className="absolute inset-0 bg-linear-to-b from-scrim/48 via-scrim/42 to-scrim/72" />
        <div className="relative z-2 mx-auto flex w-full max-w-[900px] flex-col items-center text-center text-white">
          <h1 className="max-w-[740px] text-[clamp(30px,4.4vw,48px)] leading-[1.1] font-extrabold tracking-[-0.03em]">
            Trouvez votre prochain séjour ou votre prochaine table
          </h1>
          <p className="mt-3 max-w-[600px] text-base text-white/90">
            Comparez les meilleurs hôtels et restaurants du Sénégal, avec remise membre -15 % et Pass QR
            instantané.
          </p>
          <HeroSearch onSearchSubmit={onSearchSubmit} />
        </div>
      </section>

      <section className="mt-10">
        <SectionHeader title="Offres" sub="Avantages immédiats pour vos réservations sur Staydine" />
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {OFFERS.map((offer) => (
            <div
              key={offer.mode}
              className={cx(
                'flex items-center justify-between gap-4 rounded-xl border border-line px-5 py-[18px]',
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
              <img src={offer.image} alt={offer.title} className="size-[108px] shrink-0 rounded-lg object-cover" />
            </div>
          ))}
        </div>
      </section>

      <section className="mt-10">
        <SectionHeader title="Explorer le Sénégal" sub="Les quartiers et destinations les plus demandés" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {DESTINATIONS.map((dest) => (
            <button
              key={dest.name}
              type="button"
              className="overflow-hidden rounded-xl border border-line bg-surface text-left transition-colors hover:border-line-strong"
              onClick={() => onSearchSubmit({ mode: 'hotels', destination: dest.name })}
            >
              <img src={dest.image} alt={dest.name} className="h-[150px] w-full object-cover" />
              <div className="px-3.5 py-3">
                <div className="text-[15px] font-bold text-ink">{dest.name}</div>
                <div className="mt-0.5 text-xs text-ink-secondary">
                  {dest.city}, {dest.count}
                </div>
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
              isFavorite={favorites.includes(hotel.id)}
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
              isFavorite={favorites.includes(rest.id)}
              onOpen={props.onSelectRestaurant}
              onToggleFavorite={onToggleFavorite}
            />
          ))}
        </CardGrid>
      </section>

      {!props.isLoggedIn ? <MemberBanner onOpenAuth={props.onOpenAuth} /> : null}
      <PartnerSection onAddEstablishment={props.onAddEstablishment} />
    </>
  );
}
