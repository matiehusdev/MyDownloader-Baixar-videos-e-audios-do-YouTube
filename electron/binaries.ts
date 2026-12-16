import fs from 'node:fs';
import path from 'node:path';
import { app } from 'electron';
import ffmpegStatic from 'ffmpeg-static';

const YTDLP_DOWNLOAD_URL =
  'https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp.exe';

export function getFfmpegPath(): string | null {
  if (!ffmpegStatic) return null;
  const resolved = app.isPackaged
    ? ffmpegStatic.replace('app.asar', 'app.asar.unpacked')
    : ffmpegStatic;
  return fs.existsSync(resolved) ? resolved : null;
}

function getCandidateYtDlpPaths(): string[] {
  const candidates: string[] = [];

  if (app.isPackaged) {
    candidates.push(path.join(process.resourcesPath, 'bin', 'yt-dlp.exe'));
  } else {
    candidates.push(path.resolve(app.getAppPath(), 'resources', 'bin', 'yt-dlp.exe'));
  }

  candidates.push(path.join(app.getPath('userData'), 'bin', 'yt-dlp.exe'));
  return candidates;
}

export function findExistingYtDlpPath(): string | null {
  for (const candidate of getCandidateYtDlpPaths()) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).size > 1_000_000) {
      return candidate;
    }
  }
  return null;
}

export async function ensureYtDlpBinary(): Promise<string> {
  const existing = findExistingYtDlpPath();
  if (existing) {
    return existing;
  }

  const targetDir = path.join(app.getPath('userData'), 'bin');
  const targetFile = path.join(targetDir, 'yt-dlp.exe');
  fs.mkdirSync(targetDir, { recursive: true });

  const response = await fetch(YTDLP_DOWNLOAD_URL, { redirect: 'follow' });
  if (!response.ok) {
    throw new Error(
      `Não foi possível baixar o yt-dlp.exe (HTTP ${response.status}). Verifique sua conexão com a internet.`,
    );
  }

  const buffer = Buffer.from(await response.arrayBuffer());
  if (buffer.length < 1_000_000) {
    throw new Error('O binário yt-dlp.exe baixado parece estar incompleto.');
  }

  const tempFile = `${targetFile}.tmp`;
  fs.writeFileSync(tempFile, buffer);
  fs.renameSync(tempFile, targetFile);
  return targetFile;
}
