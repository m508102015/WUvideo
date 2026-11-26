'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Cloud, Download, RefreshCw, ShieldAlert, Upload } from 'lucide-react';
import { getSession } from '@/lib/store/auth-store';
import { useHistoryStore } from '@/lib/store/history-store';
import { useFavoritesStore } from '@/lib/store/favorites-store';
import { useCloudSync } from '@/lib/hooks/useCloudSync';
import { readGuestLocalData } from '@/lib/utils/local-data-migration';

export function CloudSyncCard() {
  const [session, setSession] = useState<ReturnType<typeof getSession>>(null);
  const [guestCounts, setGuestCounts] = useState({ history: 0, favorites: 0 });
  const [statusMessage, setStatusMessage] = useState('');
  const viewingHistory = useHistoryStore((state) => state.viewingHistory);
  const favorites = useFavoritesStore((state) => state.favorites);
  const { pushToCloud, pullFromCloud, importGuestLocalDataToAccount, isSyncing } = useCloudSync();

  useEffect(() => {
    setSession(getSession());
    const guest = readGuestLocalData();
    setGuestCounts({
      history: guest.history.length,
      favorites: guest.favorites.length,
    });
  }, []);

  if (!session) return null;

  const hasGuestData = guestCounts.history > 0 || guestCounts.favorites > 0;

  return (
    <div className="bg-[var(--glass-bg)] border border-[var(--glass-border)] rounded-[var(--radius-2xl)] shadow-[var(--shadow-sm)] p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Cloud size={22} className="text-[var(--accent-color)]" />
          <div>
            <h2 className="text-xl font-semibold text-[var(--text-color)]">雲端帳號同步與舊紀錄匯入</h2>
            <p className="text-sm text-[var(--text-color-secondary)]">
              目前帳號：{session.name}（觀看紀錄 {viewingHistory.length} 筆・我的最愛 {favorites.length} 筆）
            </p>
          </div>
        </div>

        {session.role === 'super_admin' && (
          <Link
            href="/admin"
            data-focusable
            className="inline-flex items-center gap-2 px-4 py-2 rounded-[var(--radius-xl)] bg-[var(--accent-color)] text-white text-sm font-semibold hover:brightness-110 transition-all"
          >
            <ShieldAlert size={16} />
            <span>開啟使用者監控後台</span>
          </Link>
        )}
      </div>

      {hasGuestData && (
        <div className="p-4 rounded-[var(--radius-xl)] bg-[var(--accent-color)]/10 border border-[var(--accent-color)]/30 space-y-3">
          <p className="text-sm text-[var(--text-color)]">
            偵測到此裝置在登入前有本機紀錄（<strong>{guestCounts.history} 筆觀看紀錄</strong>、<strong>{guestCounts.favorites} 筆我的最愛</strong>），點擊下方按鈕即可合併匯入目前帳號並同步到雲端：
          </p>
          <button
            type="button"
            data-focusable
            disabled={isSyncing}
            onClick={async () => {
              setStatusMessage('');
              const result = await importGuestLocalDataToAccount();
              setStatusMessage(
                result.synced
                  ? `已成功匯入並上傳雲端！目前帳號共有 ${result.totalHistory} 筆觀看紀錄、${result.totalFavorites} 筆我的最愛。`
                  : `已匯入本機帳號（${result.totalHistory} 筆觀看紀錄、${result.totalFavorites} 筆收藏），但雲端上傳失敗，請確認 Upstash Redis 設定。`
              );
            }}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-[var(--radius-xl)] bg-[var(--accent-color)] text-white font-semibold hover:brightness-110 disabled:opacity-50 cursor-pointer"
          >
            <Upload size={16} />
            <span>{isSyncing ? '匯入同步中...' : '一鍵匯入本機舊紀錄並同步雲端'}</span>
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button
          type="button"
          data-focusable
          disabled={isSyncing}
          onClick={async () => {
            setStatusMessage('');
            const ok = await pullFromCloud();
            setStatusMessage(ok ? '已從雲端拉取並合併最新紀錄。' : '拉取失敗，請確認網路或雲端同步設定。');
          }}
          className="px-4 py-3 rounded-[var(--radius-xl)] bg-[var(--glass-bg)] border border-[var(--glass-border)] text-[var(--text-color)] font-medium hover:border-[var(--accent-color)] flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
        >
          <Download size={16} />
          <span>從雲端同步到本機</span>
        </button>

        <button
          type="button"
          data-focusable
          disabled={isSyncing}
          onClick={async () => {
            setStatusMessage('');
            const ok = await pushToCloud();
            setStatusMessage(ok ? '已將本機觀看紀錄與我的最愛備份到雲端。' : '上傳失敗，請確認 Upstash Redis 設定。');
          }}
          className="px-4 py-3 rounded-[var(--radius-xl)] bg-[var(--glass-bg)] border border-[var(--glass-border)] text-[var(--text-color)] font-medium hover:border-[var(--accent-color)] flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
        >
          <RefreshCw size={16} />
          <span>立即上傳本機紀錄到雲端</span>
        </button>
      </div>

      {statusMessage && (
        <p className="text-sm text-[var(--accent-color)] font-medium">{statusMessage}</p>
      )}
    </div>
  );
}
