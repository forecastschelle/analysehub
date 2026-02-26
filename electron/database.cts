import fs from 'fs';
import path from 'path';

/**
 * Dateibasierter JSON-Store für Electron.
 * Speichert Daten als .json Dateien im userData-Verzeichnis der App.
 *
 * Dateien:
 *   - mock.json   (Mock/Demo-Daten)
 *   - real.json   (echte importierte Daten)
 *   - meta.json   (Mode-Präferenz, Version)
 */
export class JsonFileStore {
  private dataDir: string;

  constructor(userDataPath: string) {
    this.dataDir = path.join(userDataPath, 'forecast-hub-data');
    if (!fs.existsSync(this.dataDir)) {
      fs.mkdirSync(this.dataDir, { recursive: true });
    }
  }

  /** Gibt den Pfad zum Datenverzeichnis zurück */
  getDataDir(): string {
    return this.dataDir;
  }

  /** Lädt die Daten für einen Modus (mock/real) */
  load(mode: string): unknown | null {
    const filePath = path.join(this.dataDir, `${mode}.json`);
    try {
      if (!fs.existsSync(filePath)) return null;
      const raw = fs.readFileSync(filePath, 'utf-8');
      return JSON.parse(raw);
    } catch (error) {
      console.error(`[JsonFileStore] Failed to load ${mode}:`, error);
      return null;
    }
  }

  /** Speichert die Daten atomar (write to temp, then rename) */
  save(mode: string, data: unknown): void {
    const filePath = path.join(this.dataDir, `${mode}.json`);
    const tempPath = `${filePath}.tmp`;
    try {
      const json = JSON.stringify(data, null, 2);
      fs.writeFileSync(tempPath, json, 'utf-8');
      fs.renameSync(tempPath, filePath);
    } catch (error) {
      console.error(`[JsonFileStore] Failed to save ${mode}:`, error);
      // Cleanup temp file if rename failed
      try { fs.unlinkSync(tempPath); } catch { /* ignore */ }
    }
  }

  /** Liest die gespeicherte Mode-Präferenz */
  getMode(): string | null {
    const metaPath = path.join(this.dataDir, 'meta.json');
    try {
      if (!fs.existsSync(metaPath)) return null;
      const raw = fs.readFileSync(metaPath, 'utf-8');
      const meta = JSON.parse(raw);
      return meta.dataMode ?? null;
    } catch {
      return null;
    }
  }

  /** Speichert die Mode-Präferenz */
  setMode(mode: string): void {
    const metaPath = path.join(this.dataDir, 'meta.json');
    try {
      const existing = fs.existsSync(metaPath)
        ? JSON.parse(fs.readFileSync(metaPath, 'utf-8'))
        : {};
      fs.writeFileSync(metaPath, JSON.stringify({ ...existing, dataMode: mode }, null, 2), 'utf-8');
    } catch (error) {
      console.error('[JsonFileStore] Failed to save mode:', error);
    }
  }
}
