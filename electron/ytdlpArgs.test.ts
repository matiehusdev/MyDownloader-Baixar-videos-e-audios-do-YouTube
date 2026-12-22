import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { getPresetMediaKind } from '../src/shared/types';
import {
  buildYtDlpArgs,
  detectPlatformFromUrl,
  formatDownloadError,
  isValidYouTubeUrl,
  parseProgressLine,
  resolveDownloadDir,
} from './ytdlpArgs';

describe('detectPlatformFromUrl & isValidYouTubeUrl', () => {
  it('detecta links do YouTube', () => {
    expect(
      isValidYouTubeUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ'),
    ).toBe(true);
    expect(detectPlatformFromUrl('https://youtu.be/dQw4w9WgXcQ')).toBe(
      'youtube',
    );
    expect(
      detectPlatformFromUrl('https://www.youtube.com/shorts/abcdefghijk'),
    ).toBe('youtube');
    expect(
      detectPlatformFromUrl(
        'https://music.youtube.com/watch?v=dQw4w9WgXcQ&list=1',
      ),
    ).toBe('youtube');
  });

  it('detecta links do Instagram (Reels, Posts, TV e Stories)', () => {
    expect(
      detectPlatformFromUrl('https://www.instagram.com/reel/CxYz12345Ab/'),
    ).toBe('instagram');
    expect(
      detectPlatformFromUrl('https://instagram.com/reels/CxYz12345Ab/'),
    ).toBe('instagram');
    expect(
      detectPlatformFromUrl('https://www.instagram.com/p/CxYz12345Ab/'),
    ).toBe('instagram');
    expect(
      detectPlatformFromUrl('https://www.instagram.com/tv/CxYz12345Ab/'),
    ).toBe('instagram');
    expect(
      detectPlatformFromUrl(
        'https://www.instagram.com/stories/usuario/1234567890/',
      ),
    ).toBe('instagram');
    expect(
      detectPlatformFromUrl(
        'https://www.instagram.com/usuario/reel/CxYz12345Ab/',
      ),
    ).toBe('instagram');
  });

  it('detecta links do TikTok (padrão e curtos)', () => {
    expect(
      detectPlatformFromUrl(
        'https://www.tiktok.com/@usuario/video/7123456789012345678',
      ),
    ).toBe('tiktok');
    expect(detectPlatformFromUrl('https://vm.tiktok.com/ZM8abc123/')).toBe(
      'tiktok',
    );
    expect(detectPlatformFromUrl('https://vt.tiktok.com/ZS8abc123/')).toBe(
      'tiktok',
    );
    expect(
      detectPlatformFromUrl('https://www.tiktok.com/t/ZTRabc123/'),
    ).toBe('tiktok');
  });

  it('rejeita links inválidos ou de outros domínios', () => {
    expect(detectPlatformFromUrl('')).toBeNull();
    expect(detectPlatformFromUrl('nao-e-url')).toBeNull();
    expect(detectPlatformFromUrl('https://vimeo.com/123456')).toBeNull();
    expect(detectPlatformFromUrl('https://www.youtube.com/watch')).toBeNull();
    expect(detectPlatformFromUrl('https://www.instagram.com/')).toBeNull();
    expect(detectPlatformFromUrl('https://www.tiktok.com/')).toBeNull();
    expect(detectPlatformFromUrl('javascript:alert(1)')).toBeNull();
  });
});

describe('resolveDownloadDir', () => {
  const settings = {
    downloadDirMp4: 'C:\\Videos',
    downloadDirMp3: 'C:\\Musicas',
  };

  it('cria subpastas por plataforma para MP4', () => {
    expect(resolveDownloadDir(settings, 'youtube', 'mp4-1080')).toBe(
      path.join('C:\\Videos', 'YouTube'),
    );
    expect(resolveDownloadDir(settings, 'instagram', 'mp4-best')).toBe(
      path.join('C:\\Videos', 'Instagram'),
    );
    expect(resolveDownloadDir(settings, 'tiktok', 'mp4-best')).toBe(
      path.join('C:\\Videos', 'TikTok'),
    );
  });

  it('usa pasta MP3 diretamente para áudios do YouTube', () => {
    expect(resolveDownloadDir(settings, 'youtube', 'mp3-320')).toBe(
      'C:\\Musicas',
    );
  });

  it('força pasta MP4/plataforma mesmo se preset MP3 vier em Instagram/TikTok', () => {
    expect(resolveDownloadDir(settings, 'instagram', 'mp3-320')).toBe(
      path.join('C:\\Videos', 'Instagram'),
    );
    expect(resolveDownloadDir(settings, 'tiktok', 'mp3-128')).toBe(
      path.join('C:\\Videos', 'TikTok'),
    );
  });
});

describe('buildYtDlpArgs', () => {
  const ytUrl = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';
  const igUrl = 'https://www.instagram.com/reel/CxYz12345Ab/';
  const dir = 'C:\\Downloads';

  it('monta argumentos para YouTube MP4 1080p com merge mp4 e ffmpeg', () => {
    const args = buildYtDlpArgs({
      url: ytUrl,
      platform: 'youtube',
      preset: 'mp4-1080',
      downloadDir: dir,
      ffmpegPath: 'C:\\bin\\ffmpeg.exe',
    });
    expect(args).toContain('--no-playlist');
    expect(args).toContain('--no-simulate');
    expect(args).toContain('--windows-filenames');
    expect(args).toContain('--ffmpeg-location');
    expect(args).toContain('C:\\bin\\ffmpeg.exe');
    expect(args).toContain('--merge-output-format');
    expect(args).toContain('mp4');
    expect(args).toContain(
      'bv*[height<=1080][ext=mp4]+ba[ext=m4a]/bv*[height<=1080]+ba/b[height<=1080]/b',
    );
    expect(args.slice(-2)).toEqual(['--', ytUrl]);
  });

  it('monta argumentos para YouTube MP3 320 kbps', () => {
    const args = buildYtDlpArgs({
      url: ytUrl,
      platform: 'youtube',
      preset: 'mp3-320',
      downloadDir: dir,
      ffmpegPath: null,
    });
    expect(args).toContain('-x');
    expect(args).toContain('--audio-format');
    expect(args).toContain('mp3');
    expect(args).toContain('--audio-quality');
    expect(args).toContain('320K');
    expect(args).not.toContain('--ffmpeg-location');
    expect(args).not.toContain('--cookies-from-browser');
  });

  it('força MP4 melhor qualidade e inclui cookies para Instagram quando habilitado', () => {
    const args = buildYtDlpArgs({
      url: igUrl,
      platform: 'instagram',
      preset: 'mp3-320',
      downloadDir: dir,
      ffmpegPath: 'C:\\bin\\ffmpeg.exe',
      cookiesBrowser: 'firefox',
    });
    expect(args).toContain('--cookies-from-browser');
    expect(args).toContain('firefox');
    expect(args).toContain('--merge-output-format');
    expect(args).toContain('mp4');
    expect(args).not.toContain('-x');
    expect(args.slice(-2)).toEqual(['--', igUrl]);
  });
});

describe('formatDownloadError', () => {
  it('traduz erro de login do Instagram quando cookies estão desativados', () => {
    const msg = formatDownloadError(
      'ERROR: [Instagram] Login required to view this content',
      'instagram',
      'none',
    );
    expect(msg).toContain('Cookies do navegador');
  });

  it('traduz erro de banco de cookies bloqueado pelo navegador aberto', () => {
    const msg = formatDownloadError(
      'ERROR: Could not copy Chrome cookie database',
      'instagram',
      'chrome',
    );
    expect(msg).toContain('navegador está aberto');
  });
});

describe('parseProgressLine', () => {
  it('extrai porcentagem, velocidade e ETA de linha de download', () => {
    const parsed = parseProgressLine(
      '[download]  45.2% of ~12.34MiB at  2.50MiB/s ETA 00:04',
    );
    expect(parsed).toEqual({
      type: 'progress',
      percent: 45.2,
      speed: '2.50MiB/s',
      eta: '00:04',
    });
  });

  it('extrai título e arquivo final pelos marcadores', () => {
    expect(parseProgressLine('MYDL_TITLE:Meu Vídeo Incrível')).toEqual({
      type: 'title',
      title: 'Meu Vídeo Incrível',
    });
    expect(parseProgressLine('MYDL_FILE:C:\\Downloads\\video.mp4')).toEqual({
      type: 'file',
      outputPath: 'C:\\Downloads\\video.mp4',
    });
  });

  it('identifica etapa de conversão/mesclagem', () => {
    expect(
      parseProgressLine('[ExtractAudio] Destination: C:\\Downloads\\audio.mp3'),
    ).toEqual({ type: 'converting' });
    expect(
      parseProgressLine('[Merger] Merging formats into "video.mp4"'),
    ).toEqual({ type: 'converting' });
  });
});

describe('getPresetMediaKind', () => {
  it('classifica presets MP4 e MP3 corretamente', () => {
    expect(getPresetMediaKind('mp4-best')).toBe('mp4');
    expect(getPresetMediaKind('mp4-1080')).toBe('mp4');
    expect(getPresetMediaKind('mp4-720')).toBe('mp4');
    expect(getPresetMediaKind('mp4-480')).toBe('mp4');
    expect(getPresetMediaKind('mp3-320')).toBe('mp3');
    expect(getPresetMediaKind('mp3-192')).toBe('mp3');
    expect(getPresetMediaKind('mp3-128')).toBe('mp3');
  });
});
