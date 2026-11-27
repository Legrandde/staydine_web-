import type { Hotel, Reservation, Restaurant } from '../types';

export function formatFCFA(amount: number): string {
  return `${amount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} FCFA`;
}

export function generateBookingCode(prefix: 'HTL' | 'RST'): string {
  return `SD-${prefix}-${Math.floor(1000 + Math.random() * 9000)}`;
}

export const HOTELS_CATALOG: Hotel[] = [
  {
    id: 'hotel-1',
    name: 'Hôtel Terrou-Bi',
    subtitle: 'Vue océan et plage privée sur la Corniche',
    description:
      'Établissement emblématique face à l’Atlantique, offrant des chambres lumineuses, une piscine à débordement chauffée et un accès direct à une plage privée calme.',
    address: 'Boulevard Martin Luther King, Corniche Ouest',
    neighborhood: 'Corniche Ouest',
    city: 'Dakar',
    pricePerNight: 125000,
    rating: 4.8,
    reviewCount: 342,
    category: 'Bord de mer',
    image: '/images/hero-hotel.jpg',
    amenities: ['Piscine à débordement', 'Plage privée', 'Wi-Fi haut débit', 'Spa', 'Petit-déjeuner'],
    rooms: [
      { id: 'tb-deluxe', name: 'Chambre Deluxe Jardin', bedding: '1 lit King Size', maxGuests: 2, sizeSqm: 36, pricePerNight: 125000, breakfastIncluded: true },
      { id: 'tb-ocean', name: 'Suite Junior Vue Océan', bedding: '1 lit King + salon privé', maxGuests: 3, sizeSqm: 54, pricePerNight: 185000, breakfastIncluded: true },
      { id: 'tb-presidential', name: 'Suite Terrasses de la Corniche', bedding: '2 lits King + terrasse', maxGuests: 4, sizeSqm: 88, pricePerNight: 290000, breakfastIncluded: true },
    ],
    reviews: [
      { id: 'hr-1', author: 'Aminata D.', date: 'Il y a 4 jours', rating: 5, comment: 'Accueil impeccable, chambre face à la mer très silencieuse et petit-déjeuner exceptionnel.' },
      { id: 'hr-2', author: 'Mamadou S.', date: 'Il y a 2 semaines', rating: 4.7, comment: 'Très bel emplacement pour un séjour professionnel ou un week-end détente à Dakar.' },
    ],
  },
  {
    id: 'hotel-2',
    name: 'Jamma Diengui Lodge',
    subtitle: 'Adresse intimiste au cœur des Almadies',
    description:
      'Boutique-hôtel contemporain pensé pour les voyageurs exigeants : patio arboré, architecture minérale, literie haut de gamme et table bistronomique.',
    address: 'Route des Almadies, Zone 12',
    neighborhood: 'Almadies',
    city: 'Dakar',
    pricePerNight: 68000,
    rating: 4.6,
    reviewCount: 189,
    category: 'Boutique',
    image: '/images/H1.jpg',
    amenities: ['Piscine patio', 'Wi-Fi fibre', 'Salle de sport', 'Parking sécurisé'],
    rooms: [
      { id: 'jd-classic', name: 'Chambre Supérieure Patio', bedding: '1 lit Queen Size', maxGuests: 2, sizeSqm: 28, pricePerNight: 68000, breakfastIncluded: false },
      { id: 'jd-suite', name: 'Suite Almadies Balcon', bedding: '1 lit King Size', maxGuests: 2, sizeSqm: 44, pricePerNight: 98000, breakfastIncluded: true },
    ],
    reviews: [
      { id: 'hr-3', author: 'Claire M.', date: 'Il y a 1 semaine', rating: 4.6, comment: 'Décoration très soignée, calme absolu malgré la proximité des restaurants.' },
    ],
  },
  {
    id: 'hotel-3',
    name: 'Azurus Resort & Villas',
    subtitle: 'Évasion balnéaire et lagune à Saly',
    description:
      'Resort lumineux entouré de jardins tropicaux à deux pas du littoral de Saly. Villas privatives, grande piscine lagon et service conciergerie dédié.',
    address: 'Avenue de la Plage, Saly Portudal',
    neighborhood: 'Saly Portudal',
    city: 'Saly',
    pricePerNight: 95000,
    rating: 4.9,
    reviewCount: 276,
    category: 'Resort',
    image: '/images/H2.jpg',
    amenities: ['Plage aménagée', 'Grande piscine', 'Restaurant grill', 'Spa', 'Wi-Fi'],
    rooms: [
      { id: 'az-bungalow', name: 'Bungalow Jardin Tropical', bedding: '1 lit King Size', maxGuests: 2, sizeSqm: 42, pricePerNight: 95000, breakfastIncluded: true },
      { id: 'az-villa', name: 'Villa Piscine Privée', bedding: '2 chambres · 2 lits King', maxGuests: 4, sizeSqm: 96, pricePerNight: 215000, breakfastIncluded: true },
    ],
    reviews: [
      { id: 'hr-4', author: 'Ousmane K.', date: 'Il y a 5 jours', rating: 5, comment: 'Idéal en famille ou en couple. Cadre magnifique au coucher du soleil.' },
    ],
  },
];

export const RESTAURANTS_CATALOG: Restaurant[] = [
  {
    id: 'rest-1',
    name: 'Le Ngor',
    description:
      'Cuisine sénégalaise contemporaine et poissons grillés du jour, servis sur une terrasse ouverte face à l’île de Ngor.',
    address: 'Corniche de Ngor, face à l’embarcadère',
    neighborhood: 'Ngor',
    city: 'Dakar',
    phone: '+221 33 820 45 12',
    rating: 4.8,
    reviewCount: 214,
    cuisineType: 'Sénégalaise & Fruits de mer',
    averagePrice: 16500,
    openTime: '12:00',
    closeTime: '23:30',
    image: '/images/restaut.jpg',
    availableSlots: ['12:30', '13:30', '19:30', '20:00', '20:30', '21:15'],
    menu: [
      { id: 'm-1', category: 'Entrées', name: 'Carpaccio de thiof aux agrumes', description: 'Thiof de ligne tranché fin, huile de sésame grillé et mangue verte.', price: 8500, image: '/images/R1.jpg', signature: true },
      { id: 'm-2', category: 'Plats signatures', name: 'Thieboudienne royal revisité', description: 'Riz brisé parfumé, mérou braisé, légumes fondants et sauce tamarin.', price: 14500, image: '/images/restaut.jpg', signature: true },
      { id: 'm-3', category: 'Plats signatures', name: 'Langouste grillée au feu de bois', description: 'Beurre maître d’hôtel au citron vert et patate douce rôtie.', price: 26000, image: '/images/restaut2.jpg' },
    ],
    reviews: [
      { id: 'rr-1', author: 'Fatou B.', date: 'Il y a 3 jours', rating: 5, comment: 'Le carpaccio de thiof est incroyable et le service en terrasse est rapide.' },
    ],
  },
  {
    id: 'rest-2',
    name: 'Ha Hâra Table',
    description:
      'Bistrot gastronomique mêlant produits locaux de saison, grillades maturées et carte des vins sélectionnée.',
    address: 'Rue des Écrivains, Almadies',
    neighborhood: 'Almadies',
    city: 'Dakar',
    phone: '+221 33 820 88 40',
    rating: 4.7,
    reviewCount: 168,
    cuisineType: 'Bistronomique',
    averagePrice: 22000,
    openTime: '12:00',
    closeTime: '23:00',
    image: '/images/R1.jpg',
    availableSlots: ['12:30', '19:00', '19:30', '20:30', '21:00'],
    menu: [
      { id: 'm-5', category: 'Entrées', name: 'Burrata crémeuse & tomates anciennes', description: 'Huile d’olive infusée au basilic et pistaches torréfiées.', price: 11000, image: '/images/R1.jpg' },
      { id: 'm-6', category: 'Plats signatures', name: 'Yassa de volaille fermière confite', description: 'Oignons caramélisés au citron vert et riz parfumé.', price: 15500, image: '/images/R2.jpg', signature: true },
    ],
    reviews: [
      { id: 'rr-3', author: 'Ibrahima N.', date: 'Il y a 6 jours', rating: 4.8, comment: 'Ambiance feutrée, parfait pour un dîner à deux ou un repas d’affaires.' },
    ],
  },
  {
    id: 'rest-3',
    name: 'Food Yésa',
    description:
      'Cuisine généreuse et conviviale au Plateau : grillades parfumées, bols frais et jus locaux pressés minute.',
    address: 'Avenue Léopold Sédar Senghor, Plateau',
    neighborhood: 'Plateau',
    city: 'Dakar',
    phone: '+221 33 821 19 04',
    rating: 4.5,
    reviewCount: 129,
    cuisineType: 'Cuisine africaine moderne',
    averagePrice: 9500,
    openTime: '11:30',
    closeTime: '22:30',
    image: '/images/R2.jpg',
    availableSlots: ['12:00', '13:00', '19:00', '20:00', '20:30'],
    menu: [
      { id: 'm-8', category: 'Entrées', name: 'Pastels maison au poisson frais', description: 'Servis chauds avec une sauce tomate relevée aux herbes.', price: 4500, image: '/images/R2.jpg', signature: true },
      { id: 'm-9', category: 'Plats signatures', name: 'Dibiterie d’agneau braisé', description: 'Agneau mariné à la moutarde, alloco doré et oignons croquants.', price: 11500, image: '/images/restaut.jpg', signature: true },
    ],
    reviews: [
      { id: 'rr-4', author: 'Khady T.', date: 'Il y a 2 semaines', rating: 4.5, comment: 'Excellent rapport qualité-prix au Plateau, service très efficace.' },
    ],
  },
];

export const INITIAL_RESERVATIONS: Reservation[] = [
  {
    id: 'res-seed-1',
    code: 'SD-RST-4821',
    kind: 'restaurant',
    venueId: 'rest-1',
    venueName: 'Le Ngor',
    venueCity: 'Ngor, Dakar',
    venueImage: '/images/restaut.jpg',
    dateLabel: 'Demain',
    timeOrNights: '20:00',
    guests: 2,
    specialRequests: 'Table en terrasse si possible',
    status: 'upcoming',
    createdAt: new Date().toISOString(),
  },
];
