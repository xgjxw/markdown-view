const path = require('node:path');
const { execFile } = require('node:child_process');
const { app, BrowserWindow, Menu, Tray, clipboard, globalShortcut, ipcMain, nativeImage, screen, shell } = require('electron');

let mainWindow = null;
let windowMode = 'bubble';
let lastBubbleBounds = null;
let tray = null;
let previewInFlight = false;

const BUBBLE_WIDTH = 324;
const BUBBLE_HEIGHT = 66;

const gotSingleInstanceLock = app.requestSingleInstanceLock();

if (!gotSingleInstanceLock) {
  app.quit();
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(value, max));
}

function getPointForCurrentWindow() {
  if (!mainWindow) {
    return screen.getCursorScreenPoint();
  }

  const bounds = mainWindow.getBounds();
  return {
    x: bounds.x + Math.round(bounds.width / 2),
    y: bounds.y + Math.round(bounds.height / 2),
  };
}

function getWorkAreaNear(point) {
  return screen.getDisplayNearestPoint(point).workArea;
}

function getScreenBoundsNear(point) {
  return screen.getDisplayNearestPoint(point).bounds;
}

function clampWindowBounds(bounds, workArea) {
  const width = Math.min(bounds.width, workArea.width);
  const height = Math.min(bounds.height, workArea.height);

  return {
    width,
    height,
    x: clamp(bounds.x, workArea.x, workArea.x + workArea.width - width),
    y: clamp(bounds.y, workArea.y, workArea.y + workArea.height - height),
  };
}

function isBubbleSized(bounds) {
  return bounds.width <= BUBBLE_WIDTH + 8 && bounds.height <= BUBBLE_HEIGHT + 8;
}

function rememberBubbleBounds(bounds) {
  if (!bounds || !isBubbleSized(bounds)) {
    return;
  }

  lastBubbleBounds = {
    x: bounds.x,
    y: bounds.y,
    width: BUBBLE_WIDTH,
    height: BUBBLE_HEIGHT,
  };
}

function notifyRendererMode() {
  if (!mainWindow || mainWindow.isDestroyed() || mainWindow.webContents.isLoading()) {
    return;
  }

  mainWindow.webContents.send('viewer-mode', windowMode);
}

function createTrayIcon() {
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">
      <rect width="64" height="64" rx="18" fill="#0f1718"/>
      <path d="M18 20v24M18 20l14 14 14-14M46 20v24" fill="none" stroke="#bffff5" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="50" cy="50" r="7" fill="#35c8bd"/>
    </svg>
  `;
  return nativeImage
    .createFromDataURL(`data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`)
    .resize({ width: 16, height: 16 });
}

function ensureTray() {
  if (tray) {
    return tray;
  }

  tray = new Tray(createTrayIcon());
  tray.setToolTip('Markdown Mermaid Quick Viewer');
  tray.setContextMenu(
    Menu.buildFromTemplate([
      {
        label: '显示悬浮窗',
        click: () => {
          if (!mainWindow || mainWindow.isDestroyed()) {
            createWindow();
          }
          setWindowMode('bubble');
          mainWindow?.show();
        },
      },
      {
        label: '预览剪贴板',
        click: () => {
          void showClipboardPreview();
        },
      },
      { type: 'separator' },
      {
        label: '退出',
        click: () => {
          app.isQuitting = true;
          app.quit();
        },
      },
    ]),
  );
  tray.on('click', () => {
    if (!mainWindow || mainWindow.isDestroyed()) {
      createWindow();
    }
    setWindowMode('bubble');
    mainWindow?.show();
  });
  tray.on('double-click', () => {
    void showClipboardPreview();
  });
  return tray;
}

function setWindowMode(mode, options = {}) {
  if (!mainWindow || mainWindow.isDestroyed()) {
    return windowMode;
  }

  windowMode = mode === 'panel' ? 'panel' : 'bubble';
  const current = mainWindow.getBounds();
  const isBubbleBounds = isBubbleSized(current);

  if (isBubbleBounds) {
    rememberBubbleBounds(current);
  }

  if (windowMode === 'bubble') {
    const point = lastBubbleBounds
      ? {
          x: lastBubbleBounds.x + Math.round(lastBubbleBounds.width / 2),
          y: lastBubbleBounds.y + Math.round(lastBubbleBounds.height / 2),
        }
      : options.nearCursor
        ? screen.getCursorScreenPoint()
        : getPointForCurrentWindow();
    const workArea = getWorkAreaNear(point);
    const target = isBubbleBounds
      ? current
      : lastBubbleBounds || {
          x: workArea.x + workArea.width - BUBBLE_WIDTH - 24,
          y: workArea.y + 24,
          width: BUBBLE_WIDTH,
          height: BUBBLE_HEIGHT,
        };
    const nextBounds = clampWindowBounds({ ...target, width: BUBBLE_WIDTH, height: BUBBLE_HEIGHT }, workArea);

    mainWindow.setMinimumSize(BUBBLE_WIDTH, BUBBLE_HEIGHT);
    mainWindow.setResizable(false);
    mainWindow.setMaximizable(false);
    mainWindow.setSkipTaskbar(true);
    mainWindow.setAlwaysOnTop(true, 'floating');
    mainWindow.setBounds(nextBounds, true);
    lastBubbleBounds = nextBounds;
    mainWindow.show();
    notifyRendererMode();
    return windowMode;
  }

  const point = options.nearCursor ? screen.getCursorScreenPoint() : getPointForCurrentWindow();
  const bounds = getScreenBoundsNear(point);

  mainWindow.setResizable(false);
  mainWindow.setMaximizable(false);
  mainWindow.setSkipTaskbar(false);
  mainWindow.setBounds(bounds, true);
  mainWindow.setMinimumSize(320, 240);
  mainWindow.setAlwaysOnTop(true, 'floating');
  mainWindow.show();
  mainWindow.focus();
  notifyRendererMode();
  return windowMode;
}

function sendClipboardPreview(text) {
  if (!mainWindow || mainWindow.isDestroyed()) {
    return;
  }

  const send = () => mainWindow.webContents.send('clipboard-preview', text);
  if (mainWindow.webContents.isLoading()) {
    mainWindow.webContents.once('did-finish-load', send);
  } else {
    send();
  }
}

function readClipboardSnapshot() {
  return {
    text: clipboard.readText(),
    html: clipboard.readHTML(),
    rtf: clipboard.readRTF(),
    image: clipboard.readImage(),
  };
}

function restoreClipboardSnapshot(snapshot) {
  clipboard.clear();
  const formats = {};

  if (snapshot.text) {
    formats.text = snapshot.text;
  }
  if (snapshot.html) {
    formats.html = snapshot.html;
  }
  if (snapshot.rtf) {
    formats.rtf = snapshot.rtf;
  }
  if (snapshot.image && !snapshot.image.isEmpty()) {
    formats.image = snapshot.image;
  }

  if (Object.keys(formats).length) {
    clipboard.write(formats);
  }
}

function pressCtrlC() {
  return new Promise((resolve) => {
    if (process.platform !== 'win32') {
      resolve(false);
      return;
    }

    const script = `
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public static class Keyboard {
  [DllImport("user32.dll")]
  public static extern void keybd_event(byte bVk, byte bScan, uint dwFlags, UIntPtr dwExtraInfo);
}
"@
[Keyboard]::keybd_event(0x11, 0, 0, [UIntPtr]::Zero)
[Keyboard]::keybd_event(0x43, 0, 0, [UIntPtr]::Zero)
[Keyboard]::keybd_event(0x43, 0, 2, [UIntPtr]::Zero)
[Keyboard]::keybd_event(0x11, 0, 2, [UIntPtr]::Zero)
`;

    execFile(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-WindowStyle', 'Hidden', '-Command', script],
      { windowsHide: true, timeout: 1000 },
      (error) => resolve(!error),
    );
  });
}

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function readSelectedTextOrClipboard() {
  const original = readClipboardSnapshot();
  const originalText = original.text;

  clipboard.clear();
  await pressCtrlC();

  let selectedText = '';
  for (let i = 0; i < 12; i++) {
    await delay(30);
    selectedText = clipboard.readText();
    if (selectedText && selectedText !== originalText) {
      break;
    }
  }

  restoreClipboardSnapshot(original);
  return selectedText && selectedText.trim() ? selectedText : originalText;
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: BUBBLE_WIDTH,
    height: BUBBLE_HEIGHT,
    minWidth: BUBBLE_WIDTH,
    minHeight: BUBBLE_HEIGHT,
    show: false,
    frame: false,
    transparent: true,
    resizable: false,
    maximizable: false,
    fullscreenable: false,
    hasShadow: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    title: 'Markdown Mermaid Quick Viewer',
    backgroundColor: '#00000000',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      backgroundThrottling: false,
    },
  });

  mainWindow.removeMenu();
  mainWindow.setAlwaysOnTop(true, 'floating');
  mainWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });

  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) {
    mainWindow.loadURL(devUrl);
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }

  mainWindow.once('ready-to-show', () => {
    setWindowMode('bubble');
    mainWindow.show();
  });

  mainWindow.webContents.on('did-finish-load', notifyRendererMode);

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });

  mainWindow.on('close', (event) => {
    if (!app.isQuitting) {
      event.preventDefault();
      setWindowMode('bubble');
    }
  });
}

async function showClipboardPreview() {
  if (previewInFlight) {
    return;
  }

  previewInFlight = true;

  if (!mainWindow) {
    createWindow();
  }

  try {
    const text = await readSelectedTextOrClipboard();
    setWindowMode('panel', { nearCursor: true });
    sendClipboardPreview(text);
  } finally {
    previewInFlight = false;
  }
}

if (gotSingleInstanceLock) {
app.whenReady().then(() => {
  createWindow();
  ensureTray();

  globalShortcut.register('Control+Shift+M', showClipboardPreview);
  globalShortcut.register('CommandOrControl+Shift+M', showClipboardPreview);

  ipcMain.handle('read-clipboard', () => clipboard.readText());
  ipcMain.handle('write-clipboard', (_event, text) => {
    clipboard.writeText(String(text || ''));
    return true;
  });
  ipcMain.handle('show-window', () => {
    if (mainWindow) {
      setWindowMode('panel');
      mainWindow.show();
      mainWindow.focus();
    }
    return true;
  });
  ipcMain.handle('get-view-mode', () => windowMode);
  ipcMain.handle('set-view-mode', (_event, mode) => setWindowMode(mode));
  ipcMain.handle('move-floating-window', (_event, payload) => {
    if (!mainWindow || mainWindow.isDestroyed()) {
      return false;
    }

    const screenX = Number(payload?.screenX);
    const screenY = Number(payload?.screenY);
    const offsetX = Number(payload?.offsetX);
    const offsetY = Number(payload?.offsetY);
    if (![screenX, screenY, offsetX, offsetY].every(Number.isFinite)) {
      return false;
    }

    const bounds = mainWindow.getBounds();
    const workArea = getWorkAreaNear({ x: screenX, y: screenY });
    const next = clampWindowBounds(
      {
        x: Math.round(screenX - offsetX),
        y: Math.round(screenY - offsetY),
        width: bounds.width,
        height: bounds.height,
      },
      workArea,
    );
    mainWindow.setPosition(next.x, next.y, false);
    lastBubbleBounds = {
      x: next.x,
      y: next.y,
      width: BUBBLE_WIDTH,
      height: BUBBLE_HEIGHT,
    };
    return true;
  });
  ipcMain.handle('hide-window', () => {
    if (mainWindow) {
      const bounds = mainWindow.getBounds();
      if (isBubbleSized(bounds)) {
        rememberBubbleBounds(bounds);
      } else {
        setWindowMode('bubble');
      }
      ensureTray();
      mainWindow.hide();
    }
    return true;
  });
  ipcMain.handle('quit-app', () => {
    app.quit();
    return true;
  });

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    } else if (mainWindow) {
      setWindowMode('panel');
    }
  });

  app.on('second-instance', () => {
    if (!mainWindow || mainWindow.isDestroyed()) {
      createWindow();
    }
    setWindowMode('bubble');
    mainWindow?.show();
    mainWindow?.focus();
  });
});
}

app.on('before-quit', () => {
  app.isQuitting = true;
  if (tray) {
    tray.destroy();
    tray = null;
  }
});

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
