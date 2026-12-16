/// <reference types="vite/client" />
import type { MyDownloaderApi } from '../shared/types';

declare global {
  interface Window {
    mydownloader: MyDownloaderApi;
  }
}

export {};
