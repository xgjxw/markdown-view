const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('quickViewer', {
  readClipboard: () => ipcRenderer.invoke('read-clipboard'),
  writeClipboard: (text) => ipcRenderer.invoke('write-clipboard', text),
  showWindow: () => ipcRenderer.invoke('show-window'),
  getViewMode: () => ipcRenderer.invoke('get-view-mode'),
  setViewMode: (mode) => ipcRenderer.invoke('set-view-mode', mode),
  moveFloatingWindow: (payload) => ipcRenderer.invoke('move-floating-window', payload),
  hideWindow: () => ipcRenderer.invoke('hide-window'),
  quitApp: () => ipcRenderer.invoke('quit-app'),
  onViewMode: (callback) => {
    const listener = (_event, mode) => callback(mode);
    ipcRenderer.on('viewer-mode', listener);
    return () => ipcRenderer.removeListener('viewer-mode', listener);
  },
  onClipboardPreview: (callback) => {
    const listener = (_event, text) => callback(text);
    ipcRenderer.on('clipboard-preview', listener);
    return () => ipcRenderer.removeListener('clipboard-preview', listener);
  },
});
