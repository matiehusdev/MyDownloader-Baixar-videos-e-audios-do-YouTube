import path from 'node:path';
import type { FormatPresetId } from '../src/shared/types';

const ALLOWED_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'music.youtube.com',
  'youtu.be',
  'www.youtu.be',
]);

export function isValidYouTubeUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return false;
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return false;
  }

  const host = parsed.hostname.toLowerCase();
  if (!ALLOWED_HOSTS.has(host)) {
    return false;
  }

  if (host === 'youtu.be' || host === 'www.youtu.be') {
    const id = parsed.pathname.replace(/^\/+/, '').split('/')[0];
    return Boolean(id && id.length >= 6);
  }

  if (parsed.pathname === '/watch') {
    const v = parsed.searchParams.get('v');
    return Boolean(v && v.trim().length >= 6);
  }

  if (
    parsed.pathname.startsWith('/shorts/') ||
    parsed.pathname.startsWith('/live/') ||
    parsed.pathname.startsWith('/embed/')
  ) {
    const segments = parsed.pathname.split('/').filter(Boolean);
    return Boolean(segments[1] && segments[1].length >= 6);
  }

  return false;
}

export function buildYtDlpArgs(
  url: string,
  preset: FormatPresetId,
  downloadDir: string,
  ffmpegPath?: string | null,
): string[] {
  const outputTemplate = path.join(downloadDir, '%(title).180s.%(ext)s');

  const args: string[] = [
    '--no-playlist',
    '--newline',
    '--progress',
    '--no-colors',
    '--no-simulate',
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

  switch (preset) {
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
