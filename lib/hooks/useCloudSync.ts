import { useState, useCallback } from 'react';
import { useHistoryStore, usePremiumHistoryStore } from '@/lib/store/history-store';
import { useFavoritesStore, usePremiumFavoritesStore } from '@/lib/store/favorites-store';
import { keepRenderableFavorites, keepRenderableHistory } from '@/lib/utils/sync-records';
import {
  mergeFavoriteLists,
  mergeHistoryLists,
  readGuestLocalData,
} from '@/lib/utils/local-data-migration';
import { getProfileId } from '@/lib/store/auth-store';

export function useCloudSync(isPremium = false) {
  const [isSyncing, setIsSyncing] = useState(false);

  const historyStore = isPremium ? usePremiumHistoryStore : useHistoryStore;
  const favoritesStore = isPremium ? usePremiumFavoritesStore : useFavoritesStore;

  const pushToCloud = useCallback(async (): Promise<boolean> => {
    const profileId = getProfileId();
    if (!profileId) return false;

    setIsSyncing(true);
    try {
      const currentHistory = historyStore.getState().viewingHistory;
      const currentFavorites = favoritesStore.getState().favorites;

      const response = await fetch('/api/user/sync', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          history: currentHistory,
          favorites: currentFavorites,
        }),
      });
      return response.ok;
    } catch (error) {
      console.error('Failed to push to cloud:', error);
      return false;
    } finally {
      setIsSyncing(false);
    }
  }, [historyStore, favoritesStore]);

  const pullFromCloud = useCallback(async (): Promise<boolean> => {
    const profileId = getProfileId();
    if (!profileId) return false;

    setIsSyncing(true);
    try {
      const response = await fetch('/api/user/sync');
      if (!response.ok) return false;
      const result = await response.json();

      if (result.success && result.data) {
        const cloudHistory = keepRenderableHistory(result.data.history);
        const cloudFavorites = keepRenderableFavorites(result.data.favorites);
        const localHistory = historyStore.getState().viewingHistory;
        const localFavorites = favoritesStore.getState().favorites;

        const mergedHistory = mergeHistoryLists(localHistory, cloudHistory);
        const mergedFavorites = mergeFavoriteLists(localFavorites, cloudFavorites);

        if (mergedHistory.length > 0) {
          historyStore.getState().importHistory(mergedHistory);
        }
        if (mergedFavorites.length > 0) {
          favoritesStore.getState().importFavorites(mergedFavorites);
        }

        // If cloud had fewer records than merged local records, push merged set back up.
        if (
          mergedHistory.length > cloudHistory.length ||
          mergedFavorites.length > cloudFavorites.length
        ) {
          await fetch('/api/user/sync', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              history: mergedHistory,
              favorites: mergedFavorites,
            }),
          });
        }
        return true;
      }
      return false;
    } catch (error) {
      console.error('Failed to pull from cloud:', error);
      return false;
    } finally {
      setIsSyncing(false);
    }
  }, [historyStore, favoritesStore]);

  const importGuestLocalDataToAccount = useCallback(async () => {
    const guest = readGuestLocalData();
    const mergedHistory = mergeHistoryLists(historyStore.getState().viewingHistory, guest.history);
    const mergedFavorites = mergeFavoriteLists(favoritesStore.getState().favorites, guest.favorites);

    if (mergedHistory.length > 0) {
      historyStore.getState().importHistory(mergedHistory);
    }
    if (mergedFavorites.length > 0) {
      favoritesStore.getState().importFavorites(mergedFavorites);
    }

    const synced = await pushToCloud();
    return {
      importedHistory: guest.history.length,
      importedFavorites: guest.favorites.length,
      totalHistory: mergedHistory.length,
      totalFavorites: mergedFavorites.length,
      synced,
    };
  }, [historyStore, favoritesStore, pushToCloud]);

  return { pushToCloud, pullFromCloud, importGuestLocalDataToAccount, isSyncing };
}
