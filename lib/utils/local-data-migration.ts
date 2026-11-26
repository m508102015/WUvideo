import type { FavoriteItem, VideoHistoryItem } from '@/lib/types';
import { keepRenderableFavorites, keepRenderableHistory } from '@/lib/utils/sync-records';

const GUEST_HISTORY_KEY = 'kvideo-history-store';
const GUEST_FAVORITES_KEY = 'kvideo-favorites-store';

export interface GuestLocalData {
  history: VideoHistoryItem[];
  favorites: FavoriteItem[];
}

function parsePersistedState<T>(raw: string | null): T | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    return (parsed?.state ?? parsed) as T;
  } catch {
    return null;
  }
}

export function readGuestLocalData(): GuestLocalData {
  if (typeof window === 'undefined') {
    return { history: [], favorites: [] };
  }

  const historyState = parsePersistedState<{ viewingHistory?: unknown }>(
    localStorage.getItem(GUEST_HISTORY_KEY)
  );
  const favoritesState = parsePersistedState<{ favorites?: unknown }>(
    localStorage.getItem(GUEST_FAVORITES_KEY)
  );

  return {
    history: keepRenderableHistory(historyState?.viewingHistory),
    favorites: keepRenderableFavorites(favoritesState?.favorites),
  };
}

export function mergeHistoryLists(
  current: VideoHistoryItem[],
  incoming: VideoHistoryItem[]
): VideoHistoryItem[] {
  const byId = new Map<string, VideoHistoryItem>();

  for (const item of [...current, ...incoming]) {
    const key = item.showIdentifier || `title:${item.title.toLowerCase().trim()}`;
    const existing = byId.get(key);
    if (!existing || (item.timestamp || 0) >= (existing.timestamp || 0)) {
      byId.set(key, item);
    }
  }

  return Array.from(byId.values())
    .sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0))
    .slice(0, 50);
}

export function mergeFavoriteLists(
  current: FavoriteItem[],
  incoming: FavoriteItem[]
): FavoriteItem[] {
  const byKey = new Map<string, FavoriteItem>();

  for (const item of [...current, ...incoming]) {
    const key = `${item.source}:${String(item.videoId)}`;
    const existing = byKey.get(key);
    if (!existing || (item.addedAt || 0) >= (existing.addedAt || 0)) {
      byKey.set(key, item);
    }
  }

  return Array.from(byKey.values()).sort((a, b) => (b.addedAt || 0) - (a.addedAt || 0));
}
