import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from '@/lib/server/auth';
import { getRedisClient } from '@/lib/server/redis';
import { detectDeviceType, type UserActivityRecord } from '@/lib/server/activity';

export const runtime = 'edge';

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
