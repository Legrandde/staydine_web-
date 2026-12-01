import { useCallback, useEffect, useState } from 'react';
import { cancelBooking } from '../api/bookings';
import { extractError, fetchHotels, fetchRestaurants, logoutApi, setAuthToken } from '../api/client';
import { HOTELS_CATALOG, INITIAL_RESERVATIONS, RESTAURANTS_CATALOG } from '../data/catalog';
import { readStorage, writeStorage } from '../lib/utils';
import type { AuthUser, Hotel, Reservation, Restaurant, ReviewDraft, ReviewItem } from '../types';

const KEYS = {
  token: 'staydine_web_token',
  user: 'staydine_web_user',
  favs: 'staydine_web_favs',
  reservations: 'staydine_web_reservations',
};

function readToken(): string | null {
  try {
    return localStorage.getItem(KEYS.token);
  } catch {
    return null;
  }
}

// Restore the Bearer token before the first request is sent.
setAuthToken(readToken());

/** Logged-in user + Sanctum token persistence. */
export function useSession() {
  const [user, setUser] = useState<AuthUser | null>(() =>
    readToken() ? readStorage<AuthUser | null>(KEYS.user, null) : null
  );

  const login = (token: string, nextUser: AuthUser) => {
    setAuthToken(token);
    writeStorage(KEYS.token, token);
    writeStorage(KEYS.user, nextUser);
    setUser(nextUser);
  };

  const updateUser = (nextUser: AuthUser) => {
    writeStorage(KEYS.user, nextUser);
    setUser(nextUser);
  };

  const logout = async () => {
    await logoutApi();
    writeStorage(KEYS.token, null);
    writeStorage(KEYS.user, null);
    setUser(null);
  };

  return { user, login, updateUser, logout };
}

function withReview<T extends { id: string; rating: number; reviewCount: number; reviews: ReviewItem[] }>(
  list: T[],
  venueId: string,
  draft: ReviewDraft
): T[] {
  const entry: ReviewItem = { ...draft, id: `rv-${Date.now()}`, date: 'À l’instant' };
  return list.map((v) => {
    if (v.id !== venueId) return v;
    const reviewCount = v.reviewCount + 1;
    const rating = Math.round(((v.rating * v.reviewCount + draft.rating) / reviewCount) * 10) / 10;
    return { ...v, rating, reviewCount, reviews: [entry, ...v.reviews] };
  });
}

/** Catalog (API with local fallback), favorites, reviews and the user's reservations. */
export function useAppData() {
  const [hotels, setHotels] = useState<Hotel[]>(HOTELS_CATALOG);
  const [restaurants, setRestaurants] = useState<Restaurant[]>(RESTAURANTS_CATALOG);
  const [favorites, setFavorites] = useState<string[]>(() =>
    readStorage(KEYS.favs, ['hotel-1', 'rest-1'])
  );
  // Persisted so a payment return redirect (or a reload) can find the matching booking.
  const [reservations, setReservations] = useState<Reservation[]>(() =>
    readStorage(KEYS.reservations, INITIAL_RESERVATIONS)
  );

  useEffect(() => {
    writeStorage(KEYS.reservations, reservations);
  }, [reservations]);

  useEffect(() => {
    let active = true;
    fetchHotels().then((data) => active && setHotels(data));
    fetchRestaurants().then((data) => active && setRestaurants(data));
    return () => {
      active = false;
    };
  }, []);

  const toggleFavorite = (id: string) => {
    setFavorites((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      writeStorage(KEYS.favs, next);
      return next;
    });
  };

  /** Functional update of every matching reservation (safe from async callbacks). */
  const patchReservations = useCallback(
    (match: (r: Reservation) => boolean, patch: (r: Reservation) => Reservation) =>
      setReservations((prev) => prev.map((r) => (match(r) ? patch(r) : r))),
    []
  );

  const setReservationStatus = (match: (r: Reservation) => boolean, status: Reservation['status']) =>
    patchReservations(match, (r) => ({ ...r, status }));

  return {
    hotels,
    restaurants,
    favorites,
    reservations,
    toggleFavorite,
    addHotelReview: (id: string, draft: ReviewDraft) => setHotels((prev) => withReview(prev, id, draft)),
    addRestaurantReview: (id: string, draft: ReviewDraft) =>
      setRestaurants((prev) => withReview(prev, id, draft)),
    addReservation: (res: Reservation) => setReservations((prev) => [res, ...prev]),
    patchReservations,
    /** Drops the previous account's bookings from this browser (logout). */
    resetReservations: () => setReservations(INITIAL_RESERVATIONS),
    /** Cancels on GuestHub first (when synced); throws a BookingError if the server refuses. */
    cancelReservation: async (id: string) => {
      const target = reservations.find((r) => r.id === id);
      if (target?.serverId) await cancelBooking(target.kind, target.serverId);
      setReservationStatus((r) => r.id === id, 'cancelled');
    },
    markCheckedIn: (code: string) =>
      setReservationStatus((r) => r.code.toUpperCase() === code.toUpperCase(), 'completed'),
  };
}

/** Loading/error state for API calls, with Laravel-aware error messages. */
export function useAsyncAction() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const run = async (action: () => Promise<void>, fallback: string) => {
    setError('');
    setLoading(true);
    try {
      await action();
    } catch (err) {
      setError(extractError(err, fallback));
    } finally {
      setLoading(false);
    }
  };

  return { loading, error, setError, run };
}
