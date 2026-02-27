/**
 * Universeller Storage-Adapter.
 *
 * - In Electron: Nutzt IPC → JSON-Dateien im App-Verzeichnis
 * - Im Browser:  Nutzt localStorage (wie bisher)
 *
 * Die Schnittstelle ist async, da IPC-Calls Promises zurückgeben.
 */

// Typisierung für die Electron Bridge (window.electronAPI)
interface ElectronDBAPI {
  load: (mode: string) => Promise<unknown | null>;
  save: (mode: string, data: unknown) => Promise<boolean>;
  getMode: () => Promise<string | null>;
  setMode: (mode: string) => Promise<boolean>;
  getDataDir: () => Promise<string>;
  openDataDir?: () => Promise<boolean>;
}

interface ElectronAPI {
  isElectron: boolean;
  platform: string;
  db: ElectronDBAPI;
}

declare global {
  interface Window {
    electronAPI?: ElectronAPI;
  }
}

const STORAGE_KEY = 'client_manager_db';
const DATA_MODE_KEY = 'client_manager_data_mode';

function isElectron(): boolean {
  return !!window.electronAPI?.isElectron;
}

export { isElectron };

/**
 * Lädt Daten für einen Modus (mock/real)
 */
export async function loadData<T = unknown>(mode: string): Promise<T | null> {
  if (isElectron()) {
    const result = await window.electronAPI!.db.load(mode);
    return result as T | null;
  }

  // Fallback: localStorage
  try {
    const stored = localStorage.getItem(`${STORAGE_KEY}_${mode}`);
    if (!stored) return null;
    return JSON.parse(stored) as T;
  } catch {
    return null;
  }
}

/**
 * Speichert Daten für einen Modus (mock/real)
 */
export async function saveData(mode: string, data: unknown): Promise<void> {
  if (isElectron()) {
    await window.electronAPI!.db.save(mode, data);
    return;
  }

  // Fallback: localStorage
  try {
    localStorage.setItem(`${STORAGE_KEY}_${mode}`, JSON.stringify(data));
  } catch (error) {
    console.error('Failed to save to localStorage:', error);
  }
}

/**
 * Liest die gespeicherte Mode-Präferenz
 */
export async function getDataMode(): Promise<string | null> {
  if (isElectron()) {
    return window.electronAPI!.db.getMode();
  }
  return localStorage.getItem(DATA_MODE_KEY);
}

/**
 * Speichert die Mode-Präferenz
 */
export async function setDataMode(mode: string): Promise<void> {
  if (isElectron()) {
    await window.electronAPI!.db.setMode(mode);
    return;
  }
  localStorage.setItem(DATA_MODE_KEY, mode);
}

/**
 * Lädt Legacy-Daten (für Migration von alten localStorage-Keys)
 */
export async function loadLegacyData<T = unknown>(): Promise<T | null> {
  // Legacy nur im Browser relevant
  if (isElectron()) return null;
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return null;
    return JSON.parse(stored) as T;
  } catch {
    return null;
  }
}

/**
 * Migriert localStorage-Daten zu Electron File-Storage.
 * Wird beim ersten Electron-Start aufgerufen.
 */
export async function migrateLocalStorageToFile(): Promise<boolean> {
  if (!isElectron()) return false;

  // Prüfe ob bereits Datei-Daten existieren
  const existingMock = await window.electronAPI!.db.load('mock');
  const existingReal = await window.electronAPI!.db.load('real');
  if (existingMock || existingReal) return false; // Bereits migriert

  // Versuche localStorage-Daten zu lesen (nur im Dev-Modus relevant)
  let migrated = false;
  try {
    const mockData = localStorage.getItem(`${STORAGE_KEY}_mock`);
    if (mockData) {
      await window.electronAPI!.db.save('mock', JSON.parse(mockData));
      migrated = true;
    }

    const realData = localStorage.getItem(`${STORAGE_KEY}_real`);
    if (realData) {
      await window.electronAPI!.db.save('real', JSON.parse(realData));
      migrated = true;
    }

    const mode = localStorage.getItem(DATA_MODE_KEY);
    if (mode) {
      await window.electronAPI!.db.setMode(mode);
    }

    if (migrated) {
      console.log('[Storage] Daten von localStorage zu Datei-Storage migriert');
    }
  } catch (error) {
    console.error('[Storage] Migration fehlgeschlagen:', error);
  }

  return migrated;
}
