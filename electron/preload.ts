import { contextBridge } from 'electron';

// Expose a safe API to the renderer process.
// Extend this bridge when native features (fs access, native dialogs, etc.) are needed.
contextBridge.exposeInMainWorld('electronAPI', {
  platform: process.platform,
  isElectron: true,
});
