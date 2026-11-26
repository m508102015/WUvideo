'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Activity, ArrowLeft, Clock, Film, Heart, MonitorSmartphone, RefreshCw, Users } from 'lucide-react';

interface RecentWatchItem {
  title: string;
  episodeIndex: number;
  source: string;
  timestamp: number;
}

interface UsageUserRow {
  id: string;
  username: string;
  name: string;
  role: string;
  createdAt: number;
  lastSeenAt: number;
  visitCount: number;
  deviceType: string;
  historyCount: number;
  favoritesCount: number;
  recentWatched: RecentWatchItem[];
}

interface UsageResponse {
  summary: {
    totalUsers: number;
    activeToday: number;
    totalHistoryItems: number;
    totalFavoritesItems: number;
    generatedAt: number;
  };
  users: UsageUserRow[];
}

function formatTimeAgo(timestamp: number): string {
  if (!timestamp) return '尚未上線';
  const diffSec = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (diffSec < 60) return '剛剛';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)} 分鐘前`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)} 小時前`;
  return new Date(timestamp).toLocaleString('zh-TW', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function isOnlineRecently(timestamp: number): boolean {
  return !!timestamp && Date.now() - timestamp <= 15 * 60 * 1000;
}

export default function AdminUsagePage() {
  const [data, setData] = useState<UsageResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadUsage = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch('/api/admin/usage');
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload.error || '無法載入後台監控資料');
      }
      setData(payload);
    } catch (err) {
      setError(err instanceof Error ? err.message : '無法載入後台監控資料');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsage();
  }, [loadUsage]);

  return (
    <div className="min-h-screen bg-[var(--bg-color)] bg-[image:var(--bg-image)] bg-fixed text-[var(--text-color)]">
      <div className="container mx-auto px-4 py-8 max-w-6xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              href="/settings"
              data-focusable
              className="p-2.5 rounded-[var(--radius-xl)] bg-[var(--glass-bg)] border border-[var(--glass-border)] hover:border-[var(--accent-color)]"
              aria-label="返回設定"
            >
              <ArrowLeft size={20} />
            </Link>
            <div>
              <h1 className="text-2xl font-bold">WUvideo 使用者監控後台</h1>
              <p className="text-sm text-[var(--text-color-secondary)]">
                即時檢視每位註冊用戶的上線時間、裝置類型、觀看紀錄與收藏數量
              </p>
            </div>
          </div>

          <button
            type="button"
            data-focusable
            onClick={loadUsage}
            disabled={loading}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[var(--radius-xl)] bg-[var(--accent-color)] text-white font-semibold hover:brightness-110 disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
            <span>{loading ? '更新中...' : '重新整理'}</span>
          </button>
        </div>

        {error && (
          <div className="p-5 rounded-[var(--radius-2xl)] bg-red-500/10 border border-red-500/30 text-red-400">
            {error}
          </div>
        )}

        {data && (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-5 rounded-[var(--radius-2xl)] bg-[var(--glass-bg)] border border-[var(--glass-border)]">
                <div className="flex items-center gap-2 text-sm text-[var(--text-color-secondary)]">
                  <Users size={16} />
                  <span>總註冊帳號</span>
                </div>
                <div className="text-3xl font-bold mt-2">{data.summary.totalUsers}</div>
              </div>

              <div className="p-5 rounded-[var(--radius-2xl)] bg-[var(--glass-bg)] border border-[var(--glass-border)]">
                <div className="flex items-center gap-2 text-sm text-[var(--text-color-secondary)]">
                  <Activity size={16} />
                  <span>24 小時活躍人數</span>
                </div>
                <div className="text-3xl font-bold mt-2 text-emerald-400">{data.summary.activeToday}</div>
              </div>

              <div className="p-5 rounded-[var(--radius-2xl)] bg-[var(--glass-bg)] border border-[var(--glass-border)]">
                <div className="flex items-center gap-2 text-sm text-[var(--text-color-secondary)]">
                  <Film size={16} />
                  <span>累積觀看紀錄</span>
                </div>
                <div className="text-3xl font-bold mt-2">{data.summary.totalHistoryItems}</div>
              </div>

              <div className="p-5 rounded-[var(--radius-2xl)] bg-[var(--glass-bg)] border border-[var(--glass-border)]">
                <div className="flex items-center gap-2 text-sm text-[var(--text-color-secondary)]">
                  <Heart size={16} />
                  <span>累積收藏影片</span>
                </div>
                <div className="text-3xl font-bold mt-2">{data.summary.totalFavoritesItems}</div>
              </div>
            </div>

            <div className="space-y-4">
              {data.users.map((user) => {
                const online = isOnlineRecently(user.lastSeenAt);
                return (
                  <div
                    key={user.id}
                    className="p-5 rounded-[var(--radius-2xl)] bg-[var(--glass-bg)] border border-[var(--glass-border)] space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span
                          className={`w-2.5 h-2.5 rounded-full ${
                            online ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]' : 'bg-gray-500'
                          }`}
                        />
                        <div>
                          <div className="font-bold text-lg flex items-center gap-2">
                            <span>{user.name}</span>
                            <span className="text-xs px-2 py-0.5 rounded-full bg-white/10 text-[var(--text-color-secondary)]">
                              @{user.username}
                            </span>
                            <span className="text-xs px-2 py-0.5 rounded-full bg-[var(--accent-color)]/15 text-[var(--accent-color)]">
                              {user.role === 'super_admin' ? '管理員' : '一般用戶'}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--text-color-secondary)] mt-1">
                            <span className="inline-flex items-center gap-1">
                              <Clock size={13} />
                              最後活動：{formatTimeAgo(user.lastSeenAt)}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <MonitorSmartphone size={13} />
                              裝置：{user.deviceType}（造訪 {user.visitCount} 次）
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 text-sm">
                        <span className="px-3 py-1 rounded-[var(--radius-xl)] bg-white/5 border border-[var(--glass-border)]">
                          觀看 {user.historyCount} 筆
                        </span>
                        <span className="px-3 py-1 rounded-[var(--radius-xl)] bg-white/5 border border-[var(--glass-border)]">
                          收藏 {user.favoritesCount} 筆
                        </span>
                      </div>
                    </div>

                    {user.recentWatched.length > 0 ? (
                      <div className="pt-2 border-t border-[var(--glass-border)] space-y-1.5">
                        <div className="text-xs text-[var(--text-color-secondary)]">最近觀看影片</div>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                          {user.recentWatched.map((item, idx) => (
                            <div
                              key={`${user.id}-${idx}`}
                              className="px-3 py-2 rounded-[var(--radius-xl)] bg-black/20 border border-[var(--glass-border)] text-sm flex items-center justify-between gap-2"
                            >
                              <span className="truncate font-medium">
                                {item.title}（第 {item.episodeIndex + 1} 集）
                              </span>
                              <span className="text-xs text-[var(--text-color-secondary)] shrink-0">
                                {formatTimeAgo(item.timestamp)}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="text-xs text-[var(--text-color-secondary)] pt-1">尚無觀看紀錄</div>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
