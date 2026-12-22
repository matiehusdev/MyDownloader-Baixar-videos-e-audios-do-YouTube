import type { PlatformId } from './platform';

export type { PlatformId } from './platform';
export {
  PLATFORMS,
  detectPlatformFromUrl,
  getPlatformFolderName,
  getPlatformInfo,
  isValidPlatformUrl,
} from './platform';

export type ThemeMode = 'light' | 'dark' | 'system';

export type CookiesBrowser = 'none' | 'chrome' | 'edge' | 'firefox';

export type MediaKind = 'mp4' | 'mp3';

export type FormatPresetId =
  | 'mp4-best'
  | 'mp4-1080'
  | 'mp4-720'
  | 'mp4-480'
  | 'mp3-320'
  | 'mp3-192'
  | 'mp3-128';

export function getPresetMediaKind(preset: FormatPresetId): MediaKind {
  return preset.startsWith('mp3-') ? 'mp3' : 'mp4';
}

export interface FormatPreset {
  id: FormatPresetId;
  label: string;
  group: 'MP4 (Vídeo)' | 'MP3 (Áudio)';
}

export const FORMAT_PRESETS: FormatPreset[] = [
  { id: 'mp4-best', label: 'MP4 — Melhor qualidade', group: 'MP4 (Vídeo)' },
  { id: 'mp4-1080', label: 'MP4 — 1080p (Full HD)', group: 'MP4 (Vídeo)' },
  { id: 'mp4-720', label: 'MP4 — 720p (HD)', group: 'MP4 (Vídeo)' },
  { id: 'mp4-480', label: 'MP4 — 480p', group: 'MP4 (Vídeo)' },
  { id: 'mp3-320', label: 'MP3 — 320 kbps (Alta)', group: 'MP3 (Áudio)' },
  { id: 'mp3-192', label: 'MP3 — 192 kbps (Média)', group: 'MP3 (Áudio)' },
  { id: 'mp3-128', label: 'MP3 — 128 kbps (Compacta)', group: 'MP3 (Áudio)' },
];

export interface AppSettings {
  theme: ThemeMode;
  downloadDirMp4: string;
  downloadDirMp3: string;
  cookiesBrowser: CookiesBrowser;
}

export type DownloadState =
  | 'idle'
  | 'fetching'
  | 'downloading'
  | 'converting'
  | 'completed'
  | 'cancelled'
  | 'error';

export interface DownloadProgressEvent {
  state: DownloadState;
  percent: number;
  speed?: string;
  eta?: string;
  title?: string;
  outputPath?: string;
  outputDir?: string;
  errorMessage?: string;
}

export interface StartDownloadRequest {
  url: string;
  platform: PlatformId;
  preset: FormatPresetId;
}

export interface ActionResult {
  ok: boolean;
  error?: string;
}

export interface MyDownloaderApi {
  getAppVersion: () => Promise<string>;
  getSettings: () => Promise<AppSettings>;
  updateSettings: (partial: Partial<AppSettings>) => Promise<AppSettings>;
  selectDownloadFolder: (kind: MediaKind) => Promise<string | null>;
  openFolder: (folderPath?: string) => Promise<void>;
  startDownload: (req: StartDownloadRequest) => Promise<ActionResult>;
  cancelDownload: () => Promise<ActionResult>;
  onDownloadProgress: (
    callback: (event: DownloadProgressEvent) => void,
  ) => () => void;
}
