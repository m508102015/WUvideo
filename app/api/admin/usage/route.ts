import { NextRequest, NextResponse } from 'next/server';
import { getServerSession, isSuperAdminSession, listAccountInfo } from '@/lib/server/auth';
import { getRedisClient } from '@/lib/server/redis';
import type { UserActivityRecord } from '@/app/api/user/heartbeat/route';
import type { FavoriteItem, VideoHistoryItem } from '@/lib/types';

export const runtime = 'edge';

interface SyncPayload {
  history?: VideoHistoryItem[];
  favorites?: FavoriteItem[];
}

export async function GET(request: NextRequest) {
  const session = await getServerSession(request);
  if (!session) {
    return NextResponse.json({ error: '需要登入才能存取後台' }, { status: 401 });
  }

  if (!isSuperAdminSession(session)) {
    return NextResponse.json({ error: '需要超級管理員權限' }, { status: 403 });
  }

  const redis = getRedisClient();
  if (!redis) {
    return NextResponse.json(
      { error: '尚未設定 Upstash Redis，無法載入雲端監控資料' },
      { status: 503 }
    );
  }

  try {
    const accounts = await listAccountInfo();
    const now = Date.now();
    const oneDayAgo = now - 24 * 60 * 60 * 1000;

    const users = await Promise.all(
      accounts.map(async (account) => {
        const [syncData, activity] = await Promise.all([
          redis.get<SyncPayload>(`user:sync:${account.id}`).catch(() => null),
          redis.get<UserActivityRecord>(`user:activity:${account.id}`).catch(() => null),
        ]);

        const history = Array.isArray(syncData?.history) ? syncData.history : [];
        const favorites = Array.isArray(syncData?.favorites) ? syncData.favorites : [];
        const sortedHistory = [...history].sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
        const latestHistoryTimestamp = sortedHistory[0]?.timestamp || 0;
        const lastSeenAt = Math.max(activity?.lastSeenAt || 0, latestHistoryTimestamp);

        return {
          id: account.id,
          username: account.username,
          name: account.name,
          role: account.role,
          createdAt: account.createdAt,
          lastSeenAt,
          visitCount: activity?.visitCount || 0,
          deviceType: activity?.deviceType || '尚未記錄',
          historyCount: history.length,
          favoritesCount: favorites.length,
          recentWatched: sortedHistory.slice(0, 3).map((item) => ({
            title: item.title,
            episodeIndex: item.episodeIndex,
            source: item.source,
            timestamp: item.timestamp,
          })),
        };
      })
    );

    users.sort((a, b) => (b.lastSeenAt || 0) - (a.lastSeenAt || 0));

    const summary = {
      totalUsers: users.length,
      activeToday: users.filter((u) => u.lastSeenAt >= oneDayAgo).length,
      totalHistoryItems: users.reduce((sum, u) => sum + u.historyCount, 0),
      totalFavoritesItems: users.reduce((sum, u) => sum + u.favoritesCount, 0),
      generatedAt: now,
    };

    return NextResponse.json({ summary, users });
  } catch (error) {
    console.error('Admin usage fetch error:', error);
    return NextResponse.json({ error: '讀取使用狀況失敗' }, { status: 500 });
  }
}
