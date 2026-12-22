import { useEffect } from 'react';
import { FolderOpen, Monitor, Moon, Sun, X } from 'lucide-react';
import type {
  AppSettings,
  CookiesBrowser,
  MediaKind,
  ThemeMode,
} from '../../shared/types';
import logoStackedDark from '../assets/logo-stacked-dark.png';
import logoStackedLight from '../assets/logo-stacked-light.png';

interface SettingsModalProps {
  isOpen: boolean;
  appVersion: string;
  settings: AppSettings;
  onClose: () => void;
  onThemeChange: (theme: ThemeMode) => void;
  onCookiesBrowserChange: (browser: CookiesBrowser) => void;
  onSelectFolder: (kind: MediaKind) => void;
  onOpenFolder: (folderPath: string) => void;
}

const THEME_OPTIONS: { id: ThemeMode; label: string; icon: typeof Sun }[] = [
  { id: 'light', label: 'Branco', icon: Sun },
  { id: 'dark', label: 'Preto', icon: Moon },
  { id: 'system', label: 'Sistema', icon: Monitor },
];

const COOKIES_OPTIONS: { id: CookiesBrowser; label: string }[] = [
  { id: 'none', label: 'Nenhum (somente conteúdos públicos)' },
  { id: 'chrome', label: 'Google Chrome' },
  { id: 'edge', label: 'Microsoft Edge' },
  { id: 'firefox', label: 'Mozilla Firefox' },
];

export function SettingsModal({
  isOpen,
  appVersion,
  settings,
  onClose,
  onThemeChange,
  onCookiesBrowserChange,
  onSelectFolder,
  onOpenFolder,
}: SettingsModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card">
        <div className="modal-header">
          <h2 id="settings-modal-title" className="modal-title">
            Configurações
          </h2>
          <button
            type="button"
            className="icon-button"
            onClick={onClose}
            aria-label="Fechar configurações"
          >
            <X size={16} />
          </button>
        </div>

        <div className="modal-brand">
          <img
            src={logoStackedLight}
            alt="MyDownloader"
            className="modal-brand-logo logo-light"
          />
          <img
            src={logoStackedDark}
            alt="MyDownloader"
            className="modal-brand-logo logo-dark"
          />
          {appVersion && (
            <span className="app-version-badge">Versão {appVersion}</span>
          )}
        </div>

        <div className="modal-section">
          <span className="field-label">Tema do aplicativo</span>
          <div className="segmented-control" role="radiogroup" aria-label="Tema">
            {THEME_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const isActive = settings.theme === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={isActive}
                  className={`segment-button ${isActive ? 'is-active' : ''}`}
                  onClick={() => onThemeChange(opt.id)}
                >
                  <Icon size={15} />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="modal-section">
          <span className="field-label">Pasta de destino — MP4 (Vídeo)</span>
          <div className="folder-box" title={settings.downloadDirMp4}>
            {settings.downloadDirMp4 || 'Nenhuma pasta selecionada'}
          </div>
          <span className="field-hint">
            Subpastas YouTube, Instagram e TikTok são criadas automaticamente.
          </span>
          <div className="folder-actions">
            <button
              type="button"
              className="secondary-button"
              onClick={() => onSelectFolder('mp4')}
            >
              <FolderOpen size={15} />
              <span>Alterar pasta MP4...</span>
            </button>
            <button
              type="button"
              className="secondary-button"
              onClick={() => onOpenFolder(settings.downloadDirMp4)}
            >
              <span>Abrir</span>
            </button>
          </div>
        </div>

        <div className="modal-section">
          <span className="field-label">Pasta de destino — MP3 (Áudio)</span>
          <div className="folder-box" title={settings.downloadDirMp3}>
            {settings.downloadDirMp3 || 'Nenhuma pasta selecionada'}
          </div>
          <div className="folder-actions">
            <button
              type="button"
              className="secondary-button"
              onClick={() => onSelectFolder('mp3')}
            >
              <FolderOpen size={15} />
              <span>Alterar pasta MP3...</span>
            </button>
            <button
              type="button"
              className="secondary-button"
              onClick={() => onOpenFolder(settings.downloadDirMp3)}
            >
              <span>Abrir</span>
            </button>
          </div>
        </div>

        <div className="modal-section">
          <label htmlFor="cookies-browser" className="field-label">
            Cookies do navegador (Instagram / Stories)
          </label>
          <select
            id="cookies-browser"
            className="select-input"
            value={settings.cookiesBrowser}
            onChange={(e) =>
              onCookiesBrowserChange(e.target.value as CookiesBrowser)
            }
          >
            {COOKIES_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
          <span className="field-hint">
            Opcional: use para baixar Stories ou posts do Instagram que exigirem
            login.
          </span>
        </div>
      </div>
    </div>
  );
}
