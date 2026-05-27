/// <reference types="vite/client" />

type QuickViewerMode = 'bubble' | 'panel';

interface MoveFloatingWindowPayload {
  screenX: number;
  screenY: number;
  offsetX: number;
  offsetY: number;
}

interface QuickViewerApi {
  readClipboard: () => Promise<string>;
  writeClipboard: (text: string) => Promise<boolean>;
  showWindow: () => Promise<boolean>;
  getViewMode: () => Promise<QuickViewerMode>;
  setViewMode: (mode: QuickViewerMode) => Promise<QuickViewerMode>;
  moveFloatingWindow: (payload: MoveFloatingWindowPayload) => Promise<boolean>;
  hideWindow: () => Promise<boolean>;
  quitApp: () => Promise<boolean>;
  onViewMode: (callback: (mode: QuickViewerMode) => void) => () => void;
  onClipboardPreview: (callback: (text: string) => void) => () => void;
}

interface Window {
  quickViewer?: QuickViewerApi;
}
