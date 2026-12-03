import { useCallback, useEffect, useState } from 'react';
import { cancelBooking, fetchMyReservations } from '../api/bookings';
import {
  extractError,
  fetchHotels,
  fetchRestaurants,
  isUnauthorized,
  logoutApi,
  setAuthToken,
  setUnauthorizedHandler,
} from '../api/client';
import { fetchMe } from '../api/spaces';
import { HOTELS_CATALOG, INITIAL_RESERVATIONS, RESTAURANTS_CATALOG } from '../data/catalog';
import { readStorage, writeStorage } from '../lib/utils';
import type { AuthUser, Hotel, Reservation, Restaurant } from '../types';

const KEYS = {
  token: 'staydine_web_token',
  user: 'staydine_web_user',
  favs: 'staydine_web_favs',
  reservations: 'staydine_web_reservations',
  reviews: 'staydine_web_reviews',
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

  const updateUser = useCallback((nextUser: AuthUser) => {
    writeStorage(KEYS.user, nextUser);
    setUser(nextUser);
  }, []);

  /** Drops the local session only (token already revoked or expired server-side). */
  const clearSession = useCallback(() => {
    setAuthToken(null);
    writeStorage(KEYS.token, null);
    writeStorage(KEYS.user, null);
    setUser(null);
  }, []);

  const logout = async () => {
    await logoutApi();
    clearSession();
  };

  // Revalidate a restored session once: fresh role / verification state, or sign out on 401.
  useEffect(() => {
    if (!readToken()) return;
    let active = true;
    fetchMe()
      .then(({ user: fresh }) => active && updateUser(fresh))
      .catch((err: unknown) => active && isUnauthorized(err) && clearSession());
    return () => {
      active = false;
    };
  }, [updateUser, clearSession]);

  // Any 401 on an authenticated call (expired, revoked or logged-out-everywhere token) ends the session.
  useEffect(() => {
    setUnauthorizedHandler(clearSession);
    return () => setUnauthorizedHandler(null);
  }, [clearSession]);

  return { user, login, updateUser, logout, clearSession };
}

// Reviews are server-verified now (GET hotels/{id}/reviews): drop the old browser-only ones.
writeStorage(KEYS.reviews, null);

/** Catalog (API with local fallback), persisted favorites and server-synced reservations. */
export function useAppData(isAuthenticated: boolean) {
  const [hotels, setHotels] = useState<Hotel[]>(HOTELS_CATALOG);
  const [restaurants, setRestaurants] = useState<Restaurant[]>(RESTAURANTS_CATALOG);
  const [isOfflineDemo, setIsOfflineDemo] = useState(false);
  const [favorites, setFavorites] = useState<string[]>(() =>
    readStorage(KEYS.favs, ['hotel-1', 'rest-1'])
  );
  const [reservations, setReservations] = useState<Reservation[]>(() =>
    readStorage(KEYS.reservations, INITIAL_RESERVATIONS)
  );
  const [syncingBookings, setSyncingBookings] = useState(false);

  useEffect(() => {
    writeStorage(KEYS.reservations, reservations);
  }, [reservations]);

  useEffect(() => {
    let active = true;
    Promise.all([fetchHotels(), fetchRestaurants()]).then(([hRes, rRes]) => {
      if (!active) return;
      setHotels(hRes.items);
      setRestaurants(rRes.items);
      setIsOfflineDemo(hRes.offline && rRes.offline);
    });
    return () => {
      active = false;
    };
  }, []);

  // Automatically sync authenticated user's real bookings from GuestHub
  useEffect(() => {
    if (!isAuthenticated || isOfflineDemo) return;
    let active = true;
    const sync = async () => {
      await Promise.resolve();
      if (!active) return;
      setSyncingBookings(true);
      try {
        const serverList = await fetchMyReservations(hotels, restaurants);
        if (!active) return;
        setReservations((prev) => {
          const serverCodes = new Set(serverList.map((r) => r.code.toUpperCase()));
          const localOnly = prev.filter(
            (r) => !r.serverId && !r.id.startsWith('demo-') && !serverCodes.has(r.code.toUpperCase())
          );
          return [...serverList, ...localOnly];
        });
      } catch {
        // Keep cached reservations if GuestHub is temporarily unreachable
      } finally {
        if (active) setSyncingBookings(false);
      }
    };
    void sync();
    return () => {
      active = false;
    };
  }, [isAuthenticated, isOfflineDemo, hotels, restaurants]);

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
    isOfflineDemo,
    syncingBookings,
    favorites,
    reservations,
    toggleFavorite,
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
