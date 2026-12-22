export type PlatformId = 'youtube' | 'instagram' | 'tiktok';

export interface PlatformInfo {
  id: PlatformId;
  label: string;
  folderName: 'YouTube' | 'Instagram' | 'TikTok';
  placeholder: string;
  supportsMp3: boolean;
}

export const PLATFORMS: PlatformInfo[] = [
  {
    id: 'youtube',
    label: 'YouTube',
    folderName: 'YouTube',
    placeholder: 'https://www.youtube.com/watch?v=...',
    supportsMp3: true,
  },
  {
    id: 'instagram',
    label: 'Instagram',
    folderName: 'Instagram',
    placeholder: 'https://www.instagram.com/reel/...',
    supportsMp3: false,
  },
  {
    id: 'tiktok',
    label: 'TikTok',
    folderName: 'TikTok',
    placeholder: 'https://www.tiktok.com/@usuario/video/...',
    supportsMp3: false,
  },
];

export function getPlatformInfo(platform: PlatformId): PlatformInfo {
  return PLATFORMS.find((p) => p.id === platform) ?? PLATFORMS[0];
}

export function getPlatformFolderName(
  platform: PlatformId,
): 'YouTube' | 'Instagram' | 'TikTok' {
  return getPlatformInfo(platform).folderName;
}

const YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'music.youtube.com',
  'youtu.be',
  'www.youtu.be',
]);

const INSTAGRAM_HOSTS = new Set([
  'instagram.com',
  'www.instagram.com',
  'm.instagram.com',
  'instagr.am',
  'www.instagr.am',
]);

const TIKTOK_HOSTS = new Set([
  'tiktok.com',
  'www.tiktok.com',
  'm.tiktok.com',
  'vm.tiktok.com',
  'vt.tiktok.com',
]);

export function detectPlatformFromUrl(rawUrl: string): PlatformId | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return null;
  }

  const host = parsed.hostname.toLowerCase();
  const segments = parsed.pathname.split('/').filter(Boolean);

  if (YOUTUBE_HOSTS.has(host)) {
    if (host === 'youtu.be' || host === 'www.youtu.be') {
      return segments[0] && segments[0].length >= 6 ? 'youtube' : null;
    }
    if (parsed.pathname === '/watch') {
      const v = parsed.searchParams.get('v');
      return v && v.trim().length >= 6 ? 'youtube' : null;
    }
    if (
      segments[0] === 'shorts' ||
      segments[0] === 'live' ||
      segments[0] === 'embed'
    ) {
      return segments[1] && segments[1].length >= 6 ? 'youtube' : null;
    }
    return null;
  }

  if (INSTAGRAM_HOSTS.has(host)) {
    if (
      segments[0] === 'reel' ||
      segments[0] === 'reels' ||
      segments[0] === 'p' ||
      segments[0] === 'tv'
    ) {
      return segments[1] && segments[1].length >= 5 ? 'instagram' : null;
    }
    if (segments[0] === 'stories') {
      return segments[1] && segments[1].length >= 1 ? 'instagram' : null;
    }
    if (
      segments[1] === 'reel' ||
      segments[1] === 'reels' ||
      segments[1] === 'p'
    ) {
      return segments[2] && segments[2].length >= 5 ? 'instagram' : null;
    }
    return null;
  }

  if (TIKTOK_HOSTS.has(host)) {
    if (host === 'vm.tiktok.com' || host === 'vt.tiktok.com') {
      return segments[0] && segments[0].length >= 5 ? 'tiktok' : null;
    }
    if (segments[0] === 't' && segments[1] && segments[1].length >= 5) {
      return 'tiktok';
    }
    if (segments[0] === 'v' && segments[1] && segments[1].length >= 5) {
      return 'tiktok';
    }
    if (
      segments[0]?.startsWith('@') &&
      (segments[1] === 'video' || segments[1] === 'photo') &&
      segments[2] &&
      segments[2].length >= 5
    ) {
      return 'tiktok';
    }
    return null;
  }

  return null;
}

export function isValidPlatformUrl(
  rawUrl: string,
  platform: PlatformId,
): boolean {
  return detectPlatformFromUrl(rawUrl) === platform;
}
