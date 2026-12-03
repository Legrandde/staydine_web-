import { api } from './client';
import { ENDPOINTS } from '../shared/apiContract';
import type { FavoriteRef, FavoriteType, RecentSearch, SavedFavorite, SearchInput } from '../shared/apiContract';

/** Favorites and recent searches of the signed-in account (shared with the mobile app). */
export async function fetchFavorites() {
  return (await api.get<{ data: SavedFavorite[] }>(ENDPOINTS.myFavorites)).data.data;
}

export async function addFavorite(ref: FavoriteRef) {
  return (await api.post<{ data: SavedFavorite[] }>(ENDPOINTS.myFavorites, ref)).data.data;
}

export async function removeFavorite(type: FavoriteType, id: number) {
  return (await api.delete<{ data: SavedFavorite[] }>(`${ENDPOINTS.myFavorites}/${type}/${id}`)).data.data;
}

/** Merges the favorites saved in this browser before sign-in. */
export async function syncFavorites(items: FavoriteRef[]) {
  return (await api.post<{ data: SavedFavorite[] }>(`${ENDPOINTS.myFavorites}/sync`, { items })).data.data;
}

export async function fetchSearches() {
  return (await api.get<{ data: RecentSearch[] }>(ENDPOINTS.mySearches)).data.data;
}

export async function recordSearch(input: SearchInput) {
  return (await api.post<{ data: RecentSearch[] }>(ENDPOINTS.mySearches, input)).data.data;
}

export async function deleteSearch(id: number) {
  return (await api.delete<{ data: RecentSearch[] }>(`${ENDPOINTS.mySearches}/${id}`)).data.data;
}

export async function clearSearches() {
  await api.delete(ENDPOINTS.mySearches);
}
