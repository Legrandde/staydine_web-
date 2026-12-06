import type { PaymentMethod, PaymentStatus, ReservationStatus } from './shared/apiContract';

/*
 * API shapes come from the shared contract (generated from GuestHub, identical on mobile).
 * Names are kept so existing imports from '../types' keep working.
 */
export type {
  ApiUser as AuthUser,
  HostVenue,
  HostVenues,
  MeResponse,
  PaymentMethod,
  PaymentStatus,
  ReservationStatus,
  Space,
  UserRole,
} from './shared/apiContract';

export type VenueKind = 'hotel' | 'restaurant';

/*
 * Payment / guarantee rules (GuestHub, not yet in the shared contract: typed here).
 */

/** Detailed booking status sent by GuestHub (`ReservationStatus` above is the simplified guest view). */
export type BookingState =
  | 'pending'
  /** Availability checked: the venue still has to confirm. */
  | 'availability_checked'
  /** The guest must pay online before `payment_deadline`, otherwise the booking is auto-cancelled. */
  | 'payment_pending'
  | 'confirmed'
  | 'cancelled'
  | 'completed'
  | 'no_show';

/** How an offer (room, table, dining area) is paid: on site, fully online, deposit online, or guest's choice. */
export type PaymentPolicy = 'on_site' | 'prepay' | 'deposit' | 'choice';

/** Payment rule of an offer. Rooms use `depositPercent` (10–90), tables `depositPerGuest` (FCFA ≥ 500). */
export interface OfferPaymentRule {
  policy: PaymentPolicy;
  depositPercent?: number | null;
  depositPerGuest?: number | null;
}

/** Amounts computed by GuestHub for a booking (FCFA). */
export interface BookingAmounts {
  total?: number;
  dueOnline?: number;
  dueOnSite?: number;
  paidOnline?: number;
}

/** One entry of GET host/reservations/{bookingCode}/events. */
export interface ReservationEvent {
  from_status: BookingState | null;
  to_status: BookingState;
  actor: string | null;
  reason: string | null;
  created_at: string;
}

export interface ReservationPayment {
  /** GuestHub payment id (absent when the payment could not be created). */
  id?: number;
  method: PaymentMethod;
  status: PaymentStatus;
  error?: string;
  /** Provider checkout page, kept while pending so the payer can reopen it. */
  checkoutUrl?: string;
}

export interface RoomType {
  id: string;
  name: string;
  bedding: string;
  maxGuests: number;
  sizeSqm: number;
  pricePerNight: number;
  breakfastIncluded: boolean;
  image?: string;
  gallery?: string[];
  description?: string;
  amenities?: string[];
  virtualTourUrl?: string;
  /** Undefined when GuestHub does not send it (older API): every method is offered. */
  paymentPolicy?: PaymentPolicy;
  depositPercent?: number | null;
}

/** Dining area of a restaurant (main room, VIP room, private room). */
export type DiningAreaKind = 'main' | 'vip' | 'private';

/** One area as summarised by GuestHub (`areas` of GET restaurants/{id}), ordered main → vip → private. */
export interface DiningArea {
  area: DiningAreaKind;
  /** Always set: the server defaults it ("Salle principale", "Salle VIP", "Salle privée"). */
  label: string;
  description: string | null;
  /** Largest table of the area. */
  maxCapacity: number;
  minGuests: number | null;
  /** FCFA, paid on site. */
  supplement: number | null;
  paymentPolicy?: PaymentPolicy;
  /** FCFA per guest, paid online (deposit / prepay). */
  depositPerGuest?: number | null;
}

/** A bookable restaurant table, in the area it belongs to. */
export interface TableOption {
  id: string;
  serverId: number;
  name: string;
  capacity: number;
  area: DiningAreaKind;
  minGuests: number | null;
}

/** WGS84 position of a venue (GuestHub `latitude` / `longitude`). */
export interface GeoPoint {
  latitude: number;
  longitude: number;
}

/** One match of GET host/geocode. */
export interface GeocodeResult extends GeoPoint {
  label: string;
}

export interface ReviewItem {
  id: string;
  author: string;
  avatar?: string;
  date: string;
  rating: number;
  comment: string;
}

export interface Hotel {
  id: string;
  name: string;
  subtitle: string;
  description: string;
  address: string;
  neighborhood: string;
  city: string;
  pricePerNight: number;
  rating: number;
  reviewCount: number;
  category: string;
  image: string;
  amenities: string[];
  rooms: RoomType[];
  reviews: ReviewItem[];
  /** Null until the host places the venue on the map. */
  position?: GeoPoint | null;
}

export interface MenuItem {
  id: string;
  category: string;
  name: string;
  description: string;
  price: number;
  image: string;
  signature?: boolean;
}

export interface Restaurant {
  id: string;
  name: string;
  description: string;
  address: string;
  neighborhood: string;
  city: string;
  phone: string;
  rating: number;
  reviewCount: number;
  cuisineType: string;
  averagePrice: number;
  openTime: string;
  closeTime: string;
  image: string;
  /** Empty until the opening hours are known: the page then offers a free time field. */
  availableSlots: string[];
  menu: MenuItem[];
  reviews: ReviewItem[];
  /** Null until the host places the venue on the map. */
  position?: GeoPoint | null;
}

export interface PreOrderItem {
  id: string;
  name: string;
  quantity: number;
  price: number;
}

export interface Reservation {
  id: string;
  code: string;
  kind: VenueKind;
  venueId: string;
  venueName: string;
  venueCity: string;
  venueImage: string;
  dateLabel: string;
  timeOrNights: string;
  guests: number;
  totalPrice?: number;
  roomName?: string;
  tableName?: string;
  /** Name of the dining area, only when it is not the main room. */
  areaLabel?: string;
  /** Area supplement in FCFA (paid on site). */
  supplement?: number;
  preOrderItems?: PreOrderItem[];
  /** Server id of the created reservation (GuestHub). */
  serverId?: number;
  /** Non-blocking warning (e.g. payment or pre-order not recorded). */
  notice?: string;
  paymentMethod?: PaymentMethod;
  payment?: ReservationPayment;
  specialRequests?: string;
  status: ReservationStatus;
  /** Detailed GuestHub status (absent on bookings cached before it existed). */
  state?: BookingState;
  paymentPolicy?: PaymentPolicy;
  amounts?: BookingAmounts;
  /** ISO time before which a `payment_pending` booking must be paid. */
  paymentDeadline?: string | null;
  /** Reason of the last status change (e.g. cancellation), when GuestHub sends it. */
  statusReason?: string;
  createdAt: string;
}

export interface RestaurantTable {
  id: number;
  table_number: number | string;
  capacity: number;
  area: DiningAreaKind;
  label: string | null;
  description: string | null;
  min_guests: number | null;
  supplement: number | null;
  payment_policy?: PaymentPolicy;
  deposit_per_guest?: number | null;
}

/** A table as the host manages it (host/restaurants/{id}/tables). */
export interface HostTable extends RestaurantTable {
  restaurant_id?: number;
}

/** Body of POST host/restaurants/{id}/tables and PATCH host/tables/{id}. */
export interface HostTableInput {
  table_number: string;
  capacity: number;
  area: DiningAreaKind;
  label: string | null;
  description: string | null;
  min_guests: number | null;
  supplement: number | null;
  payment_policy?: PaymentPolicy;
  deposit_per_guest?: number | null;
}

export type ReviewDraft = Omit<ReviewItem, 'id' | 'date'>;
