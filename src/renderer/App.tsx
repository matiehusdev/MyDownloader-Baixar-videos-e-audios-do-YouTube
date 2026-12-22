import { useEffect, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Download,
  Folder,
  FolderOpen,
  Settings,
  Square,
  X,
} from 'lucide-react';
import logoHorizontalDark from './assets/logo-horizontal-dark.png';
import logoHorizontalLight from './assets/logo-horizontal-light.png';
import {
  FORMAT_PRESETS,
  PLATFORMS,
  detectPlatformFromUrl,
  getPlatformFolderName,
  getPlatformInfo,
  getPresetMediaKind,
  type AppSettings,
  type CookiesBrowser,
  type DownloadProgressEvent,
  type FormatPresetId,
  type MediaKind,
  type PlatformId,
  type ThemeMode,
} from '../shared/types';
import { SettingsModal } from './components/SettingsModal';
import { useTheme } from './hooks/useTheme';

const INITIAL_PROGRESS: DownloadProgressEvent = {
  state: 'idle',
  percent: 0,
};

const MP4_PRESETS = FORMAT_PRESETS.filter((p) => p.group === 'MP4 (Vídeo)');
const MP3_PRESETS = FORMAT_PRESETS.filter((p) => p.group === 'MP3 (Áudio)');

function joinWindowsPath(baseDir: string, subFolder: string): string {
  if (!baseDir) return '';
  const trimmed = baseDir.replace(/[\\/]+$/, '');
  return `${trimmed}\\${subFolder}`;
}

export function App() {
  const [settings, setSettings] = useState<AppSettings>({
    theme: 'system',
    downloadDirMp4: '',
    downloadDirMp3: '',
    cookiesBrowser: 'none',
  });
  const [platform, setPlatform] = useState<PlatformId>('youtube');
  const [url, setUrl] = useState('');
  const [youtubePreset, setYoutubePreset] =
    useState<FormatPresetId>('mp4-1080');
  const [progress, setProgress] =
    useState<DownloadProgressEvent>(INITIAL_PROGRESS);
  const [lastDownloadDir, setLastDownloadDir] = useState<string>('');
  const [appVersion, setAppVersion] = useState<string>('');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  useTheme(settings.theme);

  useEffect(() => {
    void window.mydownloader.getSettings().then(setSettings);
    void window.mydownloader.getAppVersion().then(setAppVersion);
    const unsubscribe = window.mydownloader.onDownloadProgress((event) => {
      setProgress(event);
    });
    return unsubscribe;
  }, []);

  const platformInfo = getPlatformInfo(platform);
  const activePreset: FormatPresetId =
    platform === 'youtube' ? youtubePreset : 'mp4-best';
  const activeMediaKind = getPresetMediaKind(activePreset);
  const activeDownloadDir =
    activeMediaKind === 'mp3'
      ? settings.downloadDirMp3
      : joinWindowsPath(
          settings.downloadDirMp4,
          getPlatformFolderName(platform),
        );

  const isBusy =
    progress.state === 'fetching' ||
    progress.state === 'downloading' ||
    progress.state === 'converting';

  const handleUrlChange = (nextUrl: string) => {
    setUrl(nextUrl);
    const detected = detectPlatformFromUrl(nextUrl);
    if (detected && detected !== platform) {
      setPlatform(detected);
    }
  };

  const handleThemeChange = async (theme: ThemeMode) => {
    const updated = await window.mydownloader.updateSettings({ theme });
    setSettings(updated);
  };

  const handleCookiesBrowserChange = async (cookiesBrowser: CookiesBrowser) => {
    const updated = await window.mydownloader.updateSettings({
      cookiesBrowser,
    });
    setSettings(updated);
  };

  const handleSelectFolder = async (kind: MediaKind) => {
    const folder = await window.mydownloader.selectDownloadFolder(kind);
    if (folder) {
      setSettings((prev) =>
        kind === 'mp3'
          ? { ...prev, downloadDirMp3: folder }
          : { ...prev, downloadDirMp4: folder },
      );
    }
  };

  const handleOpenFolder = async (folderPath?: string) => {
    await window.mydownloader.openFolder(
      folderPath || progress.outputDir || lastDownloadDir || activeDownloadDir,
    );
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (isBusy) return;

    const trimmed = url.trim();
    if (!trimmed) {
      setProgress({
        state: 'error',
        percent: 0,
        errorMessage: `Cole um link do ${platformInfo.label} antes de iniciar o download.`,
      });
      return;
    }

    const detected = detectPlatformFromUrl(trimmed);
    const targetPlatform = detected ?? platform;
    if (detected && detected !== platform) {
      setPlatform(detected);
    }

    const targetPreset: FormatPresetId =
      targetPlatform === 'youtube' ? youtubePreset : 'mp4-best';
    const targetDir =
      targetPlatform === 'youtube' && getPresetMediaKind(targetPreset) === 'mp3'
        ? settings.downloadDirMp3
        : joinWindowsPath(
            settings.downloadDirMp4,
            getPlatformFolderName(targetPlatform),
          );

    setLastDownloadDir(targetDir);

    const result = await window.mydownloader.startDownload({
      url: trimmed,
      platform: targetPlatform,
      preset: targetPreset,
    });

    if (!result.ok && result.error) {
      setProgress({
        state: 'error',
        percent: 0,
        errorMessage: result.error,
      });
    }
  };

  const handleCancel = async () => {
    await window.mydownloader.cancelDownload();
  };

  const renderStatusLabel = () => {
    switch (progress.state) {
      case 'fetching':
        return 'Preparando download...';
      case 'downloading':
        return `${progress.percent.toFixed(1)}%`;
      case 'converting':
        return 'Convertendo / finalizando...';
      case 'completed':
        return 'Concluído';
      case 'cancelled':
        return 'Cancelado';
      case 'error':
        return 'Erro';
      default:
        return '';
    }
  };

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="brand">
          <img
            src={logoHorizontalLight}
            alt="MyDownloader"
            className="brand-logo logo-light"
          />
          <img
            src={logoHorizontalDark}
            alt="MyDownloader"
            className="brand-logo logo-dark"
          />
        </div>

        <button
          type="button"
          className="icon-button"
          onClick={() => setIsSettingsOpen(true)}
          title="Configurações"
          aria-label="Abrir configurações"
        >
          <Settings size={18} />
        </button>
      </header>

      <main className="main-content">
        <div
          className="platform-tabs"
          role="tablist"
          aria-label="Plataforma de download"
        >
          {PLATFORMS.map((item) => {
            const isActive = platform === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`platform-tab ${isActive ? 'is-active' : ''}`}
                onClick={() => setPlatform(item.id)}
                disabled={isBusy}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <form className="form-card" onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="video-url" className="field-label">
              Link do vídeo do {platformInfo.label}
            </label>
            <div className="input-wrapper">
              <input
                id="video-url"
                type="url"
                className="text-input"
                placeholder={platformInfo.placeholder}
                value={url}
                onChange={(e) => handleUrlChange(e.target.value)}
                disabled={isBusy}
                autoFocus
              />
              {url && !isBusy && (
                <button
                  type="button"
                  className="clear-button"
                  onClick={() => setUrl('')}
                  aria-label="Limpar link"
                >
                  <X size={15} />
                </button>
              )}
            </div>
          </div>

          <div className="field">
            <label htmlFor="format-preset" className="field-label">
              Formato para download
            </label>
            {platform === 'youtube' ? (
              <select
                id="format-preset"
                className="select-input"
                value={youtubePreset}
                onChange={(e) =>
                  setYoutubePreset(e.target.value as FormatPresetId)
                }
                disabled={isBusy}
              >
                <optgroup label="MP4 (Vídeo)">
                  {MP4_PRESETS.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.label}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="MP3 (Áudio)">
                  {MP3_PRESETS.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.label}
                    </option>
                  ))}
                </optgroup>
              </select>
            ) : (
              <select
                id="format-preset"
                className="select-input"
                value="mp4-best"
                disabled
              >
                <option value="mp4-best">
                  MP4 — Melhor qualidade (Vídeo)
                </option>
              </select>
            )}
          </div>

          {!isBusy ? (
            <button
              type="submit"
              className="primary-button"
              disabled={!url.trim()}
            >
              <Download size={16} />
              <span>Baixar</span>
            </button>
          ) : (
            <button
              type="button"
              className="danger-button"
              onClick={handleCancel}
            >
              <Square size={14} />
              <span>Cancelar download</span>
            </button>
          )}
        </form>

        {progress.state !== 'idle' && (
          <section
            className={`status-card ${
              progress.state === 'error'
                ? 'is-error'
                : progress.state === 'completed'
                  ? 'is-success'
                  : ''
            }`}
            aria-live="polite"
          >
            <div className="status-header">
              <span className="status-title">
                {progress.title ||
                  (progress.state === 'error'
                    ? 'Falha no download'
                    : progress.state === 'cancelled'
                      ? 'Download cancelado'
                      : 'Obtendo informações do vídeo...')}
              </span>
              <span className="status-badge">{renderStatusLabel()}</span>
            </div>

            {progress.state !== 'error' && progress.state !== 'cancelled' && (
              <div className="progress-track">
                <div
                  className={`progress-fill ${
                    progress.state === 'fetching' ||
                    progress.state === 'converting'
                      ? 'is-indeterminate'
                      : ''
                  }`}
                  style={
                    progress.state === 'downloading' ||
                    progress.state === 'completed'
                      ? { width: `${progress.percent}%` }
                      : undefined
                  }
                />
              </div>
            )}

            {progress.state === 'downloading' && (
              <div className="status-meta">
                <span>
                  {progress.speed ? `Velocidade: ${progress.speed}` : 'Baixando...'}
                </span>
                <span>{progress.eta ? `Restante: ${progress.eta}` : ''}</span>
              </div>
            )}

            {progress.state === 'completed' && (
              <div className="status-meta">
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <CheckCircle2 size={15} />
                  Arquivo salvo na pasta de destino.
                </span>
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() =>
                    handleOpenFolder(
                      progress.outputDir || lastDownloadDir || activeDownloadDir,
                    )
                  }
                >
                  <FolderOpen size={14} />
                  <span>Abrir pasta</span>
                </button>
              </div>
            )}

            {progress.state === 'error' && progress.errorMessage && (
              <p className="status-error-text">{progress.errorMessage}</p>
            )}
          </section>
        )}
      </main>

      <footer className="app-footer">
        <div className="footer-path" title={activeDownloadDir}>
          <Folder size={14} />
          <span>
            {activeMediaKind === 'mp3'
              ? 'MP3'
              : `MP4 (${platformInfo.label})`}
            : {activeDownloadDir || 'Carregando pasta...'}
          </span>
        </div>
        <button
          type="button"
          className="link-button"
          onClick={() => setIsSettingsOpen(true)}
        >
          Alterar
        </button>
      </footer>

      <SettingsModal
        isOpen={isSettingsOpen}
        appVersion={appVersion}
        settings={settings}
        onClose={() => setIsSettingsOpen(false)}
        onThemeChange={handleThemeChange}
        onCookiesBrowserChange={handleCookiesBrowserChange}
        onSelectFolder={handleSelectFolder}
        onOpenFolder={handleOpenFolder}
      />
    </div>
  );
}
