import { useCallback, useEffect, useState } from 'react';
import { clearSearches, deleteSearch, fetchSearches, recordSearch } from '../api/personal';
import type { RecentSearch, SearchInput } from '../shared/apiContract';

/** Last searches of the signed-in account (empty when signed out). */
export function useRecentSearches(isAuthenticated: boolean) {
  const [searches, setSearches] = useState<RecentSearch[]>([]);

  useEffect(() => {
    let active = true;
    if (!isAuthenticated) {
      void Promise.resolve().then(() => active && setSearches([]));
    } else {
      fetchSearches()
        .then((list) => active && setSearches(list))
        .catch(() => undefined);
    }
    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  const record = useCallback(
    (input: SearchInput) => {
      if (!isAuthenticated || input.query.trim().length < 2) return;
      recordSearch({ ...input, query: input.query.trim() })
        .then(setSearches)
        .catch(() => undefined);
    },
    [isAuthenticated]
  );

  const remove = useCallback((id: number) => {
    setSearches((prev) => prev.filter((s) => s.id !== id));
    deleteSearch(id).then(setSearches).catch(() => undefined);
  }, []);

  const clear = useCallback(() => {
    setSearches([]);
    clearSearches().catch(() => undefined);
  }, []);

  return { searches, record, remove, clear };
}
