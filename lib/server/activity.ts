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
