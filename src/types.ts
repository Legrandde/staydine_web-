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
}

/** A restaurant table as GuestHub describes it (number and capacity only). */
export interface TableOption {
  id: string;
  serverId: number;
  name: string;
  capacity: number;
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
  preOrderItems?: PreOrderItem[];
  /** Server id of the created reservation (GuestHub). */
  serverId?: number;
  /** Non-blocking warning (e.g. payment or pre-order not recorded). */
  notice?: string;
  paymentMethod?: PaymentMethod;
  payment?: ReservationPayment;
  specialRequests?: string;
  status: ReservationStatus;
  createdAt: string;
}

export interface RestaurantTable {
  id: number;
  table_number: number;
  capacity: number;
}

export type ReviewDraft = Omit<ReviewItem, 'id' | 'date'>;
