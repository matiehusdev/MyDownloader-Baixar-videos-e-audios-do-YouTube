import path from 'node:path';
import {
  detectPlatformFromUrl,
  getPlatformFolderName,
  getPresetMediaKind,
  isValidPlatformUrl,
  type AppSettings,
  type CookiesBrowser,
  type FormatPresetId,
  type PlatformId,
} from '../src/shared/types';

export { detectPlatformFromUrl, isValidPlatformUrl };

export function isValidYouTubeUrl(rawUrl: string): boolean {
  return isValidPlatformUrl(rawUrl, 'youtube');
}

export function resolveDownloadDir(
  settings: Pick<AppSettings, 'downloadDirMp4' | 'downloadDirMp3'>,
  platform: PlatformId,
  preset: FormatPresetId,
): string {
  const isMp3 = platform === 'youtube' && getPresetMediaKind(preset) === 'mp3';
  if (isMp3) {
    return settings.downloadDirMp3;
  }
  return path.join(settings.downloadDirMp4, getPlatformFolderName(platform));
}

export interface BuildYtDlpArgsOptions {
  url: string;
  platform: PlatformId;
  preset: FormatPresetId;
  downloadDir: string;
  ffmpegPath?: string | null;
  cookiesBrowser?: CookiesBrowser;
}

export function buildYtDlpArgs(options: BuildYtDlpArgsOptions): string[] {
  const {
    url,
    platform,
    preset,
    downloadDir,
    ffmpegPath,
    cookiesBrowser = 'none',
  } = options;

  const effectivePreset: FormatPresetId =
    platform === 'youtube' ? preset : 'mp4-best';

  const filenameTemplate =
    platform === 'youtube'
      ? '%(title).180s.%(ext)s'
      : '%(title,id).120s [%(id)s].%(ext)s';

  const outputTemplate = path.join(downloadDir, filenameTemplate);

  const args: string[] = [
    '--no-playlist',
    '--newline',
    '--progress',
    '--no-colors',
    '--no-simulate',
    '--windows-filenames',
    '--print',
    'before_dl:MYDL_TITLE:%(title)s',
    '--print',
    'after_move:MYDL_FILE:%(filepath)s',
    '-o',
    outputTemplate,
  ];

  if (ffmpegPath) {
    args.push('--ffmpeg-location', ffmpegPath);
  }

  if (cookiesBrowser && cookiesBrowser !== 'none') {
    args.push('--cookies-from-browser', cookiesBrowser);
  }

  switch (effectivePreset) {
    case 'mp4-best':
      args.push(
        '-f',
        'bv*[ext=mp4]+ba[ext=m4a]/b[ext=mp4]/bv*+ba/b',
        '--merge-output-format',
        'mp4',
      );
      break;
    case 'mp4-1080':
      args.push(
        '-f',
        'bv*[height<=1080][ext=mp4]+ba[ext=m4a]/bv*[height<=1080]+ba/b[height<=1080]/b',
        '--merge-output-format',
        'mp4',
      );
      break;
    case 'mp4-720':
      args.push(
        '-f',
        'bv*[height<=720][ext=mp4]+ba[ext=m4a]/bv*[height<=720]+ba/b[height<=720]/b',
        '--merge-output-format',
        'mp4',
      );
      break;
    case 'mp4-480':
      args.push(
        '-f',
        'bv*[height<=480][ext=mp4]+ba[ext=m4a]/bv*[height<=480]+ba/b[height<=480]/b',
        '--merge-output-format',
        'mp4',
      );
      break;
    case 'mp3-320':
      args.push(
        '-f',
        'bestaudio/best',
        '-x',
        '--audio-format',
        'mp3',
        '--audio-quality',
        '320K',
      );
      break;
    case 'mp3-192':
      args.push(
        '-f',
        'bestaudio/best',
        '-x',
        '--audio-format',
        'mp3',
        '--audio-quality',
        '192K',
      );
      break;
    case 'mp3-128':
      args.push(
        '-f',
        'bestaudio/best',
        '-x',
        '--audio-format',
        'mp3',
        '--audio-quality',
        '128K',
      );
      break;
  }

  args.push('--', url.trim());
  return args;
}

export function formatDownloadError(
  rawError: string,
  platform: PlatformId,
  cookiesBrowser: CookiesBrowser,
): string {
  const cleaned = rawError.replace(/^ERROR:\s*/i, '').trim();
  const lower = cleaned.toLowerCase();

  if (
    lower.includes('could not copy') &&
    lower.includes('cookie')
  ) {
    return 'Não foi possível ler os cookies porque o navegador está aberto. Feche o navegador selecionado (ou use Firefox) e tente novamente.';
  }

  if (lower.includes('dpapi') || lower.includes('decrypt')) {
    return 'Não foi possível descriptografar os cookies do navegador. Tente fechar o navegador ou usar Firefox nas Configurações.';
  }

  if (
    platform === 'instagram' &&
    cookiesBrowser === 'none' &&
    (lower.includes('login required') ||
      lower.includes('cookies') ||
      lower.includes('sign in') ||
      lower.includes('rate-limit') ||
      lower.includes('not available'))
  ) {
    return 'O Instagram exigiu login para este conteúdo. Ative "Cookies do navegador" nas Configurações e tente novamente.';
  }

  return cleaned || 'Não foi possível concluir o download.';
}

export type ParsedLine =
  | { type: 'title'; title: string }
  | { type: 'file'; outputPath: string }
  | { type: 'progress'; percent: number; speed?: string; eta?: string }
  | { type: 'converting' }
  | null;

const PROGRESS_REGEX =
  /^\[download\]\s+(\d+(?:\.\d+)?)%\s+of\s+(?:~\s*)?\S+(?:\s+at\s+(\S+))?(?:\s+ETA\s+(\S+))?/i;

export function parseProgressLine(rawLine: string): ParsedLine {
  const line = rawLine.trim();
  if (!line) return null;

  if (line.startsWith('MYDL_TITLE:')) {
    const title = line.slice('MYDL_TITLE:'.length).trim();
    return title ? { type: 'title', title } : null;
  }

  if (line.startsWith('MYDL_FILE:')) {
    const outputPath = line.slice('MYDL_FILE:'.length).trim();
    return outputPath ? { type: 'file', outputPath } : null;
  }

  const match = line.match(PROGRESS_REGEX);
  if (match) {
    const percent = Math.min(100, Math.max(0, Number.parseFloat(match[1])));
    const speed =
      match[2] && match[2] !== 'Unknown' && match[2] !== 'N/A'
        ? match[2]
        : undefined;
    const eta =
      match[3] && match[3] !== 'Unknown' && match[3] !== 'N/A'
        ? match[3]
        : undefined;
    return { type: 'progress', percent, speed, eta };
  }

  if (
    line.startsWith('[download]') &&
    line.toLowerCase().includes('has already been downloaded')
  ) {
    return { type: 'progress', percent: 100 };
  }

  if (
    line.startsWith('[ExtractAudio]') ||
    line.startsWith('[Merger]') ||
    line.startsWith('[VideoRemuxer]') ||
    line.startsWith('[Fixup')
  ) {
    return { type: 'converting' };
  }

  return null;
}
