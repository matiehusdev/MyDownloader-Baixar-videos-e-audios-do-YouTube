import { describe, expect, it } from 'vitest';
import { getPresetMediaKind } from '../src/shared/types';
import {
  buildYtDlpArgs,
  isValidYouTubeUrl,
  parseProgressLine,
} from './ytdlpArgs';

describe('isValidYouTubeUrl', () => {
  it('aceita links padrão do YouTube', () => {
    expect(
      isValidYouTubeUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ'),
    ).toBe(true);
    expect(isValidYouTubeUrl('https://youtu.be/dQw4w9WgXcQ')).toBe(true);
    expect(
      isValidYouTubeUrl('https://www.youtube.com/shorts/abcdefghijk'),
    ).toBe(true);
    expect(
      isValidYouTubeUrl('https://music.youtube.com/watch?v=dQw4w9WgXcQ&list=1'),
    ).toBe(true);
  });

  it('rejeita links inválidos ou de outros domínios', () => {
    expect(isValidYouTubeUrl('')).toBe(false);
    expect(isValidYouTubeUrl('nao-e-url')).toBe(false);
    expect(isValidYouTubeUrl('https://vimeo.com/123456')).toBe(false);
    expect(isValidYouTubeUrl('https://www.youtube.com/watch')).toBe(false);
    expect(isValidYouTubeUrl('javascript:alert(1)')).toBe(false);
  });
});

describe('buildYtDlpArgs', () => {
  const url = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';
  const dir = 'C:\\Downloads';

  it('monta argumentos para MP4 1080p com merge mp4 e ffmpeg', () => {
    const args = buildYtDlpArgs(url, 'mp4-1080', dir, 'C:\\bin\\ffmpeg.exe');
    expect(args).toContain('--no-playlist');
    expect(args).toContain('--no-simulate');
    expect(args).toContain('--ffmpeg-location');
    expect(args).toContain('C:\\bin\\ffmpeg.exe');
    expect(args).toContain('--merge-output-format');
    expect(args).toContain('mp4');
    expect(args).toContain(
      'bv*[height<=1080][ext=mp4]+ba[ext=m4a]/bv*[height<=1080]+ba/b[height<=1080]/b',
    );
    expect(args.slice(-2)).toEqual(['--', url]);
  });

  it('monta argumentos para MP3 320 kbps', () => {
    const args = buildYtDlpArgs(url, 'mp3-320', dir, null);
    expect(args).toContain('-x');
    expect(args).toContain('--audio-format');
    expect(args).toContain('mp3');
    expect(args).toContain('--audio-quality');
    expect(args).toContain('320K');
    expect(args).not.toContain('--ffmpeg-location');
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
