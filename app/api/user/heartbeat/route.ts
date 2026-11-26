import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from '@/lib/server/auth';
import { getRedisClient } from '@/lib/server/redis';

export const runtime = 'edge';

export interface UserActivityRecord {
  lastSeenAt: number;
  firstSeenAt: number;
  visitCount: number;
  deviceType: string;
  userAgent: string;
}

export function detectDeviceType(userAgent: string): string {
  const ua = userAgent.toLowerCase();
  if (/wuvideo-tv|kvideo-tv|mitv|xiaomi|mibox|patchwall|android tv|smarttv|googletv|tizen|webos/.test(ua)) {
    return '電視 (TV)';
  }
  if (/iphone|ipad|ipod/.test(ua)) {
    return 'iOS 行動裝置';
  }
  if (/android/.test(ua)) {
    return 'Android 手機';
  }
  if (/windows|macintosh|linux/.test(ua)) {
    return '電腦瀏覽器';
  }
  return '其他裝置';
}

export async function POST(request: NextRequest) {
  const session = await getServerSession(request);
  if (!session?.profileId) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }

  const redis = getRedisClient();
  if (!redis) {
    return NextResponse.json({ ok: false }, { status: 503 });
  }

  try {
    const key = `user:activity:${session.profileId}`;
    const existing = (await redis.get<UserActivityRecord>(key)) || null;
    const now = Date.now();
    const userAgent = request.headers.get('user-agent') || '';
    const record: UserActivityRecord = {
      firstSeenAt: existing?.firstSeenAt || now,
      lastSeenAt: now,
      visitCount: (existing?.visitCount || 0) + 1,
      deviceType: detectDeviceType(userAgent),
      userAgent: userAgent.slice(0, 200),
    };
    await redis.set(key, record);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Activity heartbeat error:', error);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
