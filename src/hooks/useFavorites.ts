import { useCallback, useEffect, useRef, useState } from 'react';
import { addFavorite, fetchFavorites, removeFavorite, syncFavorites } from '../api/personal';
import { readStorage, writeStorage } from '../lib/utils';
import type { FavoriteRef, FavoriteType, SavedFavorite } from '../shared/apiContract';

// v2: keys are typed ("hotel:12") because hotel and restaurant ids overlap.
const KEY = 'staydine_web_favs_v2';

/** Favorite key of a venue; hotel and restaurant ids overlap, so the type is part of the key. */
export const favKey = (type: FavoriteType, id: string) => `${type}:${id}`;

const toKeys = (list: SavedFavorite[]) => list.map((f) => favKey(f.type, String(f.id)));

/** Keys pointing to real catalog ids (demo venues of the offline catalog are not numeric). */
function toRefs(keys: string[]): FavoriteRef[] {
  return keys.flatMap((key) => {
    const [type, id] = key.split(':');
    return (type === 'hotel' || type === 'restaurant') && /^\d+$/.test(id) ? [{ type, id: Number(id) }] : [];
  });
}

/**
 * Saved venues. Signed out: kept in this browser. Signed in: merged once into the account,
 * then every change goes to GuestHub so the mobile app shows the same list.
 */
export function useFavorites(isAuthenticated: boolean) {
  const [favorites, setFavorites] = useState<string[]>(() => readStorage<string[]>(KEY, []));
  const synced = useRef(false);

  useEffect(() => {
    writeStorage(KEY, favorites);
  }, [favorites]);

  useEffect(() => {
    if (!isAuthenticated) {
      synced.current = false;
      return;
    }
    if (synced.current) return;
    synced.current = true;
    let active = true;
    const local = toRefs(readStorage<string[]>(KEY, []));
    (local.length ? syncFavorites(local) : fetchFavorites())
      .then((list) => active && setFavorites(toKeys(list)))
      .catch(() => {
        // GuestHub unreachable: keep the local list, the next sign-in will merge it.
        synced.current = false;
      });
    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  const toggleFavorite = useCallback(
    (key: string) => {
      const saved = favorites.includes(key);
      setFavorites((prev) => (saved ? prev.filter((k) => k !== key) : [key, ...prev]));
      const [ref] = toRefs([key]);
      if (!isAuthenticated || !ref) return;
      (saved ? removeFavorite(ref.type, ref.id) : addFavorite(ref))
        .then((list) => setFavorites(toKeys(list)))
        // Server refused (venue no longer published…): restore the previous state.
        .catch(() => setFavorites((prev) => (saved ? [key, ...prev] : prev.filter((k) => k !== key))));
    },
    [favorites, isAuthenticated]
  );

  /** Forgets the previous account's favorites in this browser (logout). */
  const resetFavorites = useCallback(() => setFavorites([]), []);

  return { favorites, toggleFavorite, resetFavorites };
}
