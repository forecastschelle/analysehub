import { contextBridge, ipcRenderer } from 'electron';

// Sichere Bridge zwischen Electron Main und Renderer Process.
// Alle Datenbankoperationen laufen über IPC zum Main Process.
contextBridge.exposeInMainWorld('electronAPI', {
  platform: process.platform,
  isElectron: true,

  db: {
    load: (mode: string) => ipcRenderer.invoke('db:load', mode),
    save: (mode: string, data: unknown) => ipcRenderer.invoke('db:save', mode, data),
    getMode: () => ipcRenderer.invoke('db:getMode'),
    setMode: (mode: string) => ipcRenderer.invoke('db:setMode', mode),
    getDataDir: () => ipcRenderer.invoke('db:getDataDir'),
    openDataDir: () => ipcRenderer.invoke('db:openDataDir'),
  },
});
