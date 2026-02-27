import { app, BrowserWindow, screen, ipcMain, shell } from 'electron';
import path from 'path';
import { JsonFileStore } from './database.cjs';

const isDev = !app.isPackaged;

// Datei-basierter Store initialisieren
let store: InstanceType<typeof JsonFileStore>;

function initStore() {
  store = new JsonFileStore(app.getPath('userData'));
  console.log(`[Forecast Analyse] Datenverzeichnis: ${store.getDataDir()}`);
}

// ─── IPC Handler für Datenbankoperationen ────────────────────────────────────

function registerIpcHandlers() {
  ipcMain.handle('db:load', (_event, mode: string) => {
    return store.load(mode);
  });

  ipcMain.handle('db:save', (_event, mode: string, data: unknown) => {
    store.save(mode, data);
    return true;
  });

  ipcMain.handle('db:getMode', () => {
    return store.getMode();
  });

  ipcMain.handle('db:setMode', (_event, mode: string) => {
    store.setMode(mode);
    return true;
  });

  ipcMain.handle('db:getDataDir', () => {
    return store.getDataDir();
  });

  ipcMain.handle('db:openDataDir', async () => {
    try {
      const dir = store.getDataDir();
      await shell.openPath(dir);
      return true;
    } catch (e) {
      console.error('[Forecast Analyse] Failed to open data dir:', e);
      return false;
    }
  });
}

// ─── Window ──────────────────────────────────────────────────────────────────

function createWindow() {
  const { width: screenWidth, height: screenHeight } = screen.getPrimaryDisplay().workAreaSize;

  const mainWindow = new BrowserWindow({
    width: Math.min(1280, screenWidth),
    height: Math.min(800, screenHeight),
    minWidth: 900,
    minHeight: 600,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
    show: false,
    titleBarStyle: 'default',
  });

  // Graceful show when ready
  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  // SPA routing: prevent navigation to file:// URLs that cause 404
  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (isDev) return;

    const parsedUrl = new URL(url);
    if (parsedUrl.protocol === 'file:') {
      event.preventDefault();
      const indexPath = path.join(__dirname, '../dist/index.html');
      mainWindow.loadFile(indexPath);
    }
  });

  // Fallback: if a page fails to load, redirect to index.html
  mainWindow.webContents.on('did-fail-load', (_event, _code, _desc, url) => {
    if (isDev) return;
    console.log(`[Forecast Analyse] Navigation failed: ${url}, redirecting to index.html`);
    const indexPath = path.join(__dirname, '../dist/index.html');
    mainWindow.loadFile(indexPath);
  });

  if (isDev) {
    mainWindow.loadURL('http://localhost:8080');
    mainWindow.webContents.openDevTools({ mode: 'detach' });
  } else {
    const indexPath = path.join(__dirname, '../dist/index.html');
    mainWindow.loadFile(indexPath);
  }
}

app.whenReady().then(() => {
  initStore();
  registerIpcHandlers();
  createWindow();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});
