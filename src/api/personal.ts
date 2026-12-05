import { api } from './client';
import { ENDPOINTS } from '../shared/apiContract';
import type {
  ContactInput,
  ConversationDetail,
  ConversationSummary,
  FavoriteRef,
  FavoriteType,
  RecentSearch,
  SavedFavorite,
  SearchInput,
} from '../shared/apiContract';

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

// --- Direct contact with a venue -------------------------------------------

export type ConversationSpace = 'guest' | 'host';
const CONVERSATION_BASE: Record<ConversationSpace, string> = {
  guest: ENDPOINTS.myConversations,
  host: ENDPOINTS.hostConversations,
};

export async function fetchConversations(space: ConversationSpace) {
  return (await api.get<{ data: ConversationSummary[] }>(CONVERSATION_BASE[space])).data.data;
}

/** Opens the thread and marks it read for this side. */
export async function fetchConversation(space: ConversationSpace, id: number) {
  return (await api.get<{ data: ConversationDetail }>(`${CONVERSATION_BASE[space]}/${id}`)).data.data;
}

export async function replyToConversation(space: ConversationSpace, id: number, body: string) {
  return (await api.post<{ data: ConversationDetail }>(`${CONVERSATION_BASE[space]}/${id}/messages`, { body })).data.data;
}

/** First message to a venue (or a new message in the existing thread with it). */
export async function contactVenue(input: ContactInput) {
  return (await api.post<{ data: ConversationDetail }>(ENDPOINTS.myConversations, input)).data.data;
}
