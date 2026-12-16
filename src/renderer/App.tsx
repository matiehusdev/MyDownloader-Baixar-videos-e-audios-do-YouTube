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
  getPresetMediaKind,
  type AppSettings,
  type DownloadProgressEvent,
  type FormatPresetId,
  type MediaKind,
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

export function App() {
  const [settings, setSettings] = useState<AppSettings>({
    theme: 'system',
    downloadDirMp4: '',
    downloadDirMp3: '',
  });
  const [url, setUrl] = useState('');
  const [preset, setPreset] = useState<FormatPresetId>('mp4-1080');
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

  const activeMediaKind = getPresetMediaKind(preset);
  const activeDownloadDir =
    activeMediaKind === 'mp3'
      ? settings.downloadDirMp3
      : settings.downloadDirMp4;

  const isBusy =
    progress.state === 'fetching' ||
    progress.state === 'downloading' ||
    progress.state === 'converting';

  const handleThemeChange = async (theme: ThemeMode) => {
    const updated = await window.mydownloader.updateSettings({ theme });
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
      folderPath || lastDownloadDir || activeDownloadDir,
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
        errorMessage: 'Cole um link do YouTube antes de iniciar o download.',
      });
      return;
    }

    setLastDownloadDir(activeDownloadDir);

    const result = await window.mydownloader.startDownload({
      url: trimmed,
      preset,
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
        <form className="form-card" onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="youtube-url" className="field-label">
              Link do vídeo do YouTube
            </label>
            <div className="input-wrapper">
              <input
                id="youtube-url"
                type="url"
                className="text-input"
                placeholder="https://www.youtube.com/watch?v=..."
                value={url}
                onChange={(e) => setUrl(e.target.value)}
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
            <select
              id="format-preset"
              className="select-input"
              value={preset}
              onChange={(e) => setPreset(e.target.value as FormatPresetId)}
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
                  onClick={() => handleOpenFolder(lastDownloadDir || activeDownloadDir)}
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
            {activeMediaKind.toUpperCase()}:{' '}
            {activeDownloadDir || 'Carregando pasta...'}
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
        onSelectFolder={handleSelectFolder}
        onOpenFolder={handleOpenFolder}
      />
    </div>
  );
}
