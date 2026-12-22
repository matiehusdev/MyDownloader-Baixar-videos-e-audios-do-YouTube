import fs from 'node:fs';
import path from 'node:path';
import { app } from 'electron';
import type {
  AppSettings,
  CookiesBrowser,
  ThemeMode,
} from '../src/shared/types';

const VALID_THEMES = new Set<ThemeMode>(['light', 'dark', 'system']);
const VALID_COOKIES_BROWSERS = new Set<CookiesBrowser>([
  'none',
  'chrome',
  'edge',
  'firefox',
]);

interface LegacyAppSettings extends Partial<AppSettings> {
  downloadDir?: string;
}

function getConfigPath(): string {
  return path.join(app.getPath('userData'), 'config.json');
}

function normalizeDir(value: unknown, fallback: string): string {
  return typeof value === 'string' && value.trim().length > 0
    ? value.trim()
    : fallback;
}

export function getDefaultSettings(): AppSettings {
  const defaultDownloads = app.getPath('downloads');
  return {
    theme: 'system',
    downloadDirMp4: defaultDownloads,
    downloadDirMp3: defaultDownloads,
    cookiesBrowser: 'none',
  };
}

export function loadSettings(): AppSettings {
  const defaults = getDefaultSettings();
  const configPath = getConfigPath();

  try {
    if (!fs.existsSync(configPath)) {
      return defaults;
    }

    const raw = fs.readFileSync(configPath, 'utf-8');
    const parsed = JSON.parse(raw) as LegacyAppSettings;

    const theme: ThemeMode =
      parsed.theme && VALID_THEMES.has(parsed.theme)
        ? parsed.theme
        : defaults.theme;

    const cookiesBrowser: CookiesBrowser =
      parsed.cookiesBrowser && VALID_COOKIES_BROWSERS.has(parsed.cookiesBrowser)
        ? parsed.cookiesBrowser
        : defaults.cookiesBrowser;

    const legacyFallback = normalizeDir(
      parsed.downloadDir,
      defaults.downloadDirMp4,
    );

    return {
      theme,
      downloadDirMp4: normalizeDir(parsed.downloadDirMp4, legacyFallback),
      downloadDirMp3: normalizeDir(parsed.downloadDirMp3, legacyFallback),
      cookiesBrowser,
    };
  } catch {
    return defaults;
  }
}

export function saveSettings(partial: Partial<AppSettings>): AppSettings {
  const current = loadSettings();
  const next: AppSettings = {
    theme:
      partial.theme && VALID_THEMES.has(partial.theme)
        ? partial.theme
        : current.theme,
    downloadDirMp4: normalizeDir(partial.downloadDirMp4, current.downloadDirMp4),
    downloadDirMp3: normalizeDir(partial.downloadDirMp3, current.downloadDirMp3),
    cookiesBrowser:
      partial.cookiesBrowser &&
      VALID_COOKIES_BROWSERS.has(partial.cookiesBrowser)
        ? partial.cookiesBrowser
        : current.cookiesBrowser,
  };

  const configPath = getConfigPath();
  fs.mkdirSync(path.dirname(configPath), { recursive: true });
  fs.writeFileSync(configPath, JSON.stringify(next, null, 2), 'utf-8');
  return next;
}
