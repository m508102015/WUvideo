import { NextRequest, NextResponse } from 'next/server';
import {
  createLoginResponse,
  ManagedAuthStorageError,
  registerManagedAccount,
} from '@/lib/server/auth';

export const runtime = 'edge';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const session = await registerManagedAccount(body);
    return createLoginResponse(session, request);
  } catch (error) {
    if (error instanceof ManagedAuthStorageError) {
      return NextResponse.json(
        { valid: false, message: '雲端帳號儲存尚未啟用，請在 Cloudflare Pages 設定 UPSTASH_REDIS_REST_URL、UPSTASH_REDIS_REST_TOKEN 與 AUTH_SECRET' },
        { status: 503 },
      );
    }

    return NextResponse.json(
      { valid: false, message: error instanceof Error ? error.message : '註冊失敗，請稍後再試' },
      { status: 400 },
    );
  }
}
