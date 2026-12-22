import fs from 'node:fs';
import { spawn, type ChildProcess } from 'node:child_process';
import {
  getPlatformInfo,
  type ActionResult,
  type CookiesBrowser,
  type DownloadProgressEvent,
  type FormatPresetId,
  type PlatformId,
} from '../src/shared/types';
import { ensureYtDlpBinary, getFfmpegPath } from './binaries';
import {
  buildYtDlpArgs,
  formatDownloadError,
  isValidPlatformUrl,
  parseProgressLine,
} from './ytdlpArgs';

type ProgressListener = (event: DownloadProgressEvent) => void;

export interface StartDownloadParams {
  url: string;
  platform: PlatformId;
  preset: FormatPresetId;
  downloadDir: string;
  cookiesBrowser: CookiesBrowser;
}

export class DownloadManager {
  private activeProcess: ChildProcess | null = null;
  private isCancelling = false;
  private currentTitle: string | undefined;
  private currentOutputPath: string | undefined;
  private currentPercent = 0;

  public isRunning(): boolean {
    return this.activeProcess !== null;
  }

  public async start(
    params: StartDownloadParams,
    emit: ProgressListener,
  ): Promise<ActionResult> {
    const { url, platform, preset, downloadDir, cookiesBrowser } = params;

    if (this.activeProcess) {
      return {
        ok: false,
        error: 'Já existe um download em andamento. Aguarde ou cancele o atual.',
      };
    }

    if (!isValidPlatformUrl(url, platform)) {
      const label = getPlatformInfo(platform).label;
      return {
        ok: false,
        error: `Informe um link válido de vídeo do ${label}.`,
      };
    }

    try {
      fs.mkdirSync(downloadDir, { recursive: true });
    } catch {
      return {
        ok: false,
        error:
          'Não foi possível acessar a pasta de destino configurada. Escolha outra pasta nas Configurações.',
      };
    }

    this.isCancelling = false;
    this.currentTitle = undefined;
    this.currentOutputPath = undefined;
    this.currentPercent = 0;

    emit({
      state: 'fetching',
      percent: 0,
      outputDir: downloadDir,
    });

    let ytdlpPath: string;
    try {
      ytdlpPath = await ensureYtDlpBinary();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Erro ao preparar o yt-dlp.';
      emit({
        state: 'error',
        percent: 0,
        errorMessage: message,
      });
      return { ok: false, error: message };
    }

    const ffmpegPath = getFfmpegPath();
    const args = buildYtDlpArgs({
      url,
      platform,
      preset,
      downloadDir,
      ffmpegPath,
      cookiesBrowser,
    });

    const child = spawn(ytdlpPath, args, {
      windowsHide: true,
      shell: false,
    });

    this.activeProcess = child;

    let stdoutBuffer = '';
    const stderrLines: string[] = [];

    const handleLine = (line: string) => {
      const parsed = parseProgressLine(line);
      if (!parsed) return;

      if (parsed.type === 'title') {
        this.currentTitle = parsed.title;
        emit({
          state: 'downloading',
          percent: this.currentPercent,
          title: this.currentTitle,
          outputDir: downloadDir,
        });
      } else if (parsed.type === 'file') {
        this.currentOutputPath = parsed.outputPath;
      } else if (parsed.type === 'progress') {
        this.currentPercent = parsed.percent;
        emit({
          state: 'downloading',
          percent: parsed.percent,
          speed: parsed.speed,
          eta: parsed.eta,
          title: this.currentTitle,
          outputDir: downloadDir,
        });
      } else if (parsed.type === 'converting') {
        this.currentPercent = 100;
        emit({
          state: 'converting',
          percent: 100,
          title: this.currentTitle,
          outputDir: downloadDir,
        });
      }
    };

    child.stdout.on('data', (chunk: Buffer) => {
      stdoutBuffer += chunk.toString('utf-8');
      const lines = stdoutBuffer.split(/\r?\n|\r/);
      stdoutBuffer = lines.pop() ?? '';
      for (const line of lines) {
        handleLine(line);
      }
    });

    child.stderr.on('data', (chunk: Buffer) => {
      const text = chunk.toString('utf-8');
      for (const line of text.split(/\r?\n/)) {
        const trimmed = line.trim();
        if (trimmed) {
          stderrLines.push(trimmed);
        }
      }
    });

    child.on('error', (err) => {
      this.activeProcess = null;
      emit({
        state: 'error',
        percent: this.currentPercent,
        title: this.currentTitle,
        errorMessage: `Erro ao iniciar o download: ${err.message}`,
      });
    });

    child.on('close', (code) => {
      if (stdoutBuffer.trim()) {
        handleLine(stdoutBuffer);
      }

      this.activeProcess = null;

      if (this.isCancelling) {
        this.isCancelling = false;
        emit({
          state: 'cancelled',
          percent: 0,
          title: this.currentTitle,
        });
        return;
      }

      if (code === 0) {
        emit({
          state: 'completed',
          percent: 100,
          title: this.currentTitle,
          outputPath: this.currentOutputPath,
          outputDir: downloadDir,
        });
      } else {
        const rawError =
          stderrLines.filter((l) => l.startsWith('ERROR:')).pop() ??
          stderrLines.pop() ??
          'Não foi possível concluir o download.';
        emit({
          state: 'error',
          percent: this.currentPercent,
          title: this.currentTitle,
          errorMessage: formatDownloadError(rawError, platform, cookiesBrowser),
        });
      }
    });

    return { ok: true };
  }

  public cancel(): ActionResult {
    if (!this.activeProcess || !this.activeProcess.pid) {
      return { ok: false, error: 'Nenhum download ativo para cancelar.' };
    }

    this.isCancelling = true;
    const pid = this.activeProcess.pid;

    if (process.platform === 'win32') {
      spawn('taskkill', ['/pid', String(pid), '/t', '/f'], {
        windowsHide: true,
        shell: false,
      });
    } else {
      this.activeProcess.kill('SIGTERM');
    }

    return { ok: true };
  }

  public dispose(): void {
    if (this.activeProcess) {
      this.cancel();
    }
  }
}
