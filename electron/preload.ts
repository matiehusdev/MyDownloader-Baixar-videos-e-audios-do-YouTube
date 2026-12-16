import { contextBridge, ipcRenderer } from 'electron';
import type {
  AppSettings,
  DownloadProgressEvent,
  MediaKind,
  MyDownloaderApi,
  StartDownloadRequest,
} from '../src/shared/types';

const api: MyDownloaderApi = {
  getAppVersion: () => ipcRenderer.invoke('app:getVersion'),
  getSettings: () => ipcRenderer.invoke('settings:get'),
  updateSettings: (partial: Partial<AppSettings>) =>
    ipcRenderer.invoke('settings:update', partial),
  selectDownloadFolder: (kind: MediaKind) =>
    ipcRenderer.invoke('dialog:selectFolder', kind),
  openFolder: (folderPath?: string) =>
    ipcRenderer.invoke('shell:openFolder', folderPath),
  startDownload: (req: StartDownloadRequest) =>
    ipcRenderer.invoke('download:start', req),
  cancelDownload: () => ipcRenderer.invoke('download:cancel'),
  onDownloadProgress: (callback: (event: DownloadProgressEvent) => void) => {
    const listener = (
      _ipcEvent: Electron.IpcRendererEvent,
      payload: DownloadProgressEvent,
    ) => {
      callback(payload);
    };
    ipcRenderer.on('download:progress', listener);
    return () => {
      ipcRenderer.removeListener('download:progress', listener);
    };
  },
};

contextBridge.exposeInMainWorld('mydownloader', api);
