import fs from 'node:fs';
import path from 'node:path';
import {
  app,
  BrowserWindow,
  dialog,
  ipcMain,
  nativeTheme,
  shell,
} from 'electron';
import {
  detectPlatformFromUrl,
  type AppSettings,
  type DownloadProgressEvent,
  type MediaKind,
  type StartDownloadRequest,
} from '../src/shared/types';
import { loadSettings, saveSettings } from './configStore';
import { DownloadManager } from './downloader';
import { resolveDownloadDir } from './ytdlpArgs';

let mainWindow: BrowserWindow | null = null;
const downloadManager = new DownloadManager();

function applyNativeTheme(theme: AppSettings['theme']): void {
  nativeTheme.themeSource = theme;
}

function getWindowIconPath(): string | undefined {
  const candidates = app.isPackaged
    ? [path.join(process.resourcesPath, 'icons', 'icon.png')]
    : [path.resolve(app.getAppPath(), 'resources', 'icons', 'icon.png')];

  return candidates.find((p) => fs.existsSync(p));
}

function createWindow(): void {
  const settings = loadSettings();
  applyNativeTheme(settings.theme);

  mainWindow = new BrowserWindow({
    width: 560,
    height: 520,
    minWidth: 480,
    minHeight: 460,
    title: 'MyDownloader',
    icon: getWindowIconPath(),
    autoHideMenuBar: true,
    backgroundColor: nativeTheme.shouldUseDarkColors ? '#0d0f12' : '#ffffff',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  mainWindow.setMenuBarVisibility(false);

  if (!app.isPackaged) {
    void mainWindow.loadURL('http://localhost:5173');
  } else {
    void mainWindow.loadFile(
      path.join(__dirname, '..', '..', 'renderer', 'index.html'),
    );
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function registerIpcHandlers(): void {
  ipcMain.handle('app:getVersion', () => {
    return app.getVersion();
  });

  ipcMain.handle('settings:get', () => {
    return loadSettings();
  });

  ipcMain.handle('settings:update', (_event, partial: Partial<AppSettings>) => {
    const updated = saveSettings(partial);
    applyNativeTheme(updated.theme);
    return updated;
  });

  ipcMain.handle('dialog:selectFolder', async (_event, kind: MediaKind) => {
    const current = loadSettings();
    const isMp3 = kind === 'mp3';
    const dialogOptions: Electron.OpenDialogOptions = {
      title: isMp3
        ? 'Selecionar pasta de destino para MP3'
        : 'Selecionar pasta de destino para MP4',
      defaultPath: isMp3 ? current.downloadDirMp3 : current.downloadDirMp4,
      properties: ['openDirectory', 'createDirectory'],
    };
    const result = mainWindow
      ? await dialog.showOpenDialog(mainWindow, dialogOptions)
      : await dialog.showOpenDialog(dialogOptions);

    if (result.canceled || result.filePaths.length === 0) {
      return null;
    }

    const selected = result.filePaths[0];
    saveSettings(
      isMp3 ? { downloadDirMp3: selected } : { downloadDirMp4: selected },
    );
    return selected;
  });

  ipcMain.handle('shell:openFolder', async (_event, folderPath?: string) => {
    const target = folderPath || loadSettings().downloadDirMp4;
    if (target) {
      await shell.openPath(target);
    }
  });

  ipcMain.handle(
    'download:start',
    async (_event, req: StartDownloadRequest) => {
      const settings = loadSettings();
      const effectivePlatform =
        detectPlatformFromUrl(req.url) ?? req.platform ?? 'youtube';
      const targetDir = resolveDownloadDir(
        settings,
        effectivePlatform,
        req.preset,
      );

      return downloadManager.start(
        {
          url: req.url,
          platform: effectivePlatform,
          preset: req.preset,
          downloadDir: targetDir,
          cookiesBrowser: settings.cookiesBrowser,
        },
        (progressEvent: DownloadProgressEvent) => {
          if (mainWindow && !mainWindow.isDestroyed()) {
            mainWindow.webContents.send('download:progress', progressEvent);
          }
        },
      );
    },
  );

  ipcMain.handle('download:cancel', () => {
    return downloadManager.cancel();
  });
}

app.whenReady().then(() => {
  registerIpcHandlers();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('before-quit', () => {
  downloadManager.dispose();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
