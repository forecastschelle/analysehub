import * as XLSX from 'xlsx';
import type { Project } from '@/data/mockData';

// ============================================================================
// TYPES
// ============================================================================

export interface ImportChange {
  id: string;
  type: 'new' | 'updated' | 'unchanged';
  jobnummer: string;
  jobname: string;
  field?: string;
  oldValue?: string | number;
  newValue?: string | number;
}

export interface ParseResult {
  projects: Project[];
  metadata: {
    year: string;
    stand: string;
    fileName: string;
    rowCount: number;
  };
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Parst deutsche Zahlenformate (1.000,00 -> 1000.00)
 */
const parseGermanNumber = (val: unknown): number => {
  if (typeof val === 'number') return val;
  if (!val) return 0;
  const str = val.toString().trim();
  // Entferne Tausender-Punkte, ersetze Dezimal-Komma
  const clean = str.replace(/\./g, '').replace(',', '.');
  return parseFloat(clean) || 0;
};

/**
 * Parst deutsche Datumsformate (15.01.2026 -> 2026-01-15)
 */
const parseGermanDate = (val: unknown): string => {
  if (!val) return '';
  
  // Falls es bereits ein Date-Objekt ist (xlsx mit cellDates: true)
  if (val instanceof Date) {
    return val.toISOString().split('T')[0];
  }
  
  const str = val.toString().trim();
  
  // Falls bereits ISO-Format
  if (str.match(/^\d{4}-\d{2}-\d{2}/)) {
    return str.split('T')[0];
  }
  
  // Deutsches Format: DD.MM.YYYY
  const parts = str.split('.');
  if (parts.length === 3) {
    const [day, month, year] = parts;
    return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
  }
  
  return str;
};

/**
 * Bereinigt Header-Namen für konsistentes Mapping
 */
const cleanHeader = (header: unknown): string => {
  if (!header) return '';
  return header
    .toString()
    .toLowerCase()
    .replace(/[\r\n\s\-_]/g, '')
    .trim();
};

/**
 * Generiert eine eindeutige ID
 */
const generateId = (): string => {
  return `${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 8)}`;
};

// ============================================================================
// COLUMN MAPPING
// ============================================================================

// Mapping von deutschen Excel-Headern zu unseren Projekt-Feldern
const HEADER_MAP: Record<string, keyof Project | 'monthly'> = {
  'jobnummer': 'jobnummer',
  'jobname': 'jobname',
  'starttermin': 'starttermin',
  'endtermin': 'endtermin',
  'prognose': 'prognose',
  'umsatzwahrscheinlichkeit': 'status',
  'angebot': 'angebot',
  'aufwand': 'aufwand',
  'ausgangsrechnungen': 'ausgangsrechnungen',
  'projektmanager1': 'projektManager',
  'projektmanager': 'projektManager',
  'controller1': 'controller',
  'controller': 'controller',
};

// Deutsche Monatsnamen zu Monatsnummern
const MONTH_MAP: Record<string, keyof Project['monthly']> = {
  'jan': 'jan',
  'januar': 'jan',
  'feb': 'feb',
  'februar': 'feb',
  'mär': 'mar',
  'mrz': 'mar',
  'märz': 'mar',
  'mar': 'mar',
  'apr': 'apr',
  'april': 'apr',
  'mai': 'mai',
  'may': 'mai',
  'jun': 'jun',
  'juni': 'jun',
  'jul': 'jul',
  'juli': 'jul',
  'aug': 'aug',
  'august': 'aug',
  'sep': 'sep',
  'september': 'sep',
  'okt': 'okt',
  'oct': 'okt',
  'oktober': 'okt',
  'nov': 'nov',
  'november': 'nov',
  'dez': 'dez',
  'dec': 'dez',
  'dezember': 'dez',
};

// Status-Mapping von Umsatzwahrscheinlichkeit
const STATUS_MAP: Record<string, Project['status']> = {
  'sicher': 'Sicher',
  '100%': 'Sicher',
  '100': 'Sicher',
  'beauftragt': 'Sicher',
  'wahrscheinlich': 'Wahrscheinlich',
  'angeboten': 'Wahrscheinlich',
  '70%': 'Wahrscheinlich',
  '75%': 'Wahrscheinlich',
  'fraglich': 'Fraglich',
  'unwahrscheinlich': 'Fraglich',
  '30%': 'Fraglich',
  'potenzial': 'Kundenpotenzial',
  'kundenpotenzial': 'Kundenpotenzial',
  'geplant': 'Kundenpotenzial',
  '10%': 'Kundenpotenzial',
};

/**
 * Mappt Umsatzwahrscheinlichkeit auf Status
 */
const mapStatus = (value: unknown): Project['status'] => {
  if (!value) return 'Fraglich';
  const normalized = value.toString().toLowerCase().trim();
  
  for (const [key, status] of Object.entries(STATUS_MAP)) {
    if (normalized.includes(key)) {
      return status;
    }
  }
  
  return 'Fraglich';
};

// ============================================================================
// MAIN PARSER
// ============================================================================

/**
 * Parst eine Excel-Datei und gibt die Projekte zurück
 */
export const parseExcelFile = async (
  file: File,
  department: 'client-hub' | 'teamx'
): Promise<ParseResult> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array', cellDates: true });
        
        // Erstes Worksheet
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        
        // Als Array von Arrays lesen für manuelle Header-Suche
        const rawData = XLSX.utils.sheet_to_json(worksheet, { header: 1 }) as unknown[][];

        // 1. Metadata extrahieren (erste 5 Zeilen)
        let year = new Date().getFullYear().toString();
        let stand = '';
        
        for (let i = 0; i < Math.min(5, rawData.length); i++) {
          const rowStr = rawData[i]?.join(' ') || '';
          
          // Jahr aus "Zeitraum: 01.01.2026 - 31.12.2026"
          const yearMatch = rowStr.match(/Zeitraum.*?(\d{4})/);
          if (yearMatch) {
            year = yearMatch[1];
          }
          
          // Stand aus "Stand: 15.01.2026 15:58"
          const standMatch = rowStr.match(/Stand:\s*(.+)/);
          if (standMatch) {
            stand = standMatch[1].trim();
          }
        }

        // 2. Header-Zeile finden (suche nach "Jobnummer")
        let headerRowIndex = -1;
        for (let i = 0; i < Math.min(10, rawData.length); i++) {
          const row = rawData[i];
          if (row?.some((cell) => cell?.toString().toLowerCase().includes('jobnummer'))) {
            headerRowIndex = i;
            break;
          }
        }

        if (headerRowIndex === -1) {
          throw new Error('Header-Zeile mit "Jobnummer" nicht gefunden. Bitte prüfe das Excel-Format.');
        }

        // 3. Header analysieren und Spalten-Indizes speichern
        const headers = rawData[headerRowIndex];
        const columnMap: Record<string, number> = {};
        const monthColumns: { index: number; month: keyof Project['monthly'] }[] = [];

        headers.forEach((header, index) => {
          const cleaned = cleanHeader(header);
          
          // Prüfe auf bekannte Spalten
          if (HEADER_MAP[cleaned]) {
            columnMap[HEADER_MAP[cleaned] as string] = index;
          }
          
          // Prüfe auf Monats-Spalten
          for (const [monthKey, monthValue] of Object.entries(MONTH_MAP)) {
            if (cleaned.startsWith(monthKey)) {
              monthColumns.push({ index, month: monthValue });
              break;
            }
          }
        });

        // 4. Datenzeilen parsen
        const projects: Project[] = [];
        const idPrefix = department === 'teamx' ? 'TMX-' : '';

        // Begriffe die auf Summen-/Metazeilen hindeuten (case-insensitive)
        const SKIP_PATTERNS = [
          'gesamtsumme', 'gesamt', 'summe', 'total', 'zwischensumme',
          'zusammenfassung', 'sum', 'subtotal', '---', '***',
          'legende', 'hinweis', 'anmerkung', 'note', 'footer',
          'seite', 'page', 'ende', 'end'
        ];
        
        // Regex für ungültige Jobnummern (nur Zahlen/Sonderzeichen ohne Struktur)
        const INVALID_JOBNUMMER_PATTERNS = [
          /^[\s\-\_\.\,\;\:]+$/,  // Nur Sonderzeichen
          /^\d{1,2}$/,            // Nur 1-2 Ziffern (wahrscheinlich Zeilennummer)
          /^[a-z]$/i,             // Nur ein Buchstabe
        ];

        for (let i = headerRowIndex + 1; i < rawData.length; i++) {
          const row = rawData[i];
          
          // Komplett leere Zeile überspringen
          if (!row || row.length === 0) continue;
          
          // Prüfe ob die Zeile überhaupt Daten hat (nicht nur leere Zellen)
          const hasAnyData = row.some(cell => 
            cell !== undefined && cell !== null && cell.toString().trim() !== ''
          );
          if (!hasAnyData) continue;

          // Jobnummer auslesen (kann bei merged cells leer sein)
          let jobnummerRaw = row[columnMap['jobnummer']];
          
          // Bei merged cells: xlsx gibt nur in der ersten Zeile einen Wert
          // Wenn leer, könnte es eine Fortsetzung sein - aber wir brauchen eine eindeutige ID
          if (!jobnummerRaw || jobnummerRaw.toString().trim() === '') {
            // Ohne Jobnummer können wir das Projekt nicht eindeutig identifizieren
            // Überspringe diese Zeile
            continue;
          }

          let jobnummer = jobnummerRaw.toString().trim();
          
          // Prüfe ob es eine Summenzeile ist
          const jobnummerLower = jobnummer.toLowerCase();
          const isSkipRow = SKIP_PATTERNS.some(pattern => 
            jobnummerLower.includes(pattern)
          );
          if (isSkipRow) continue;

          // Jobname auslesen und validieren
          const jobnameRaw = row[columnMap['jobname']];
          const jobname = jobnameRaw?.toString().trim() || '';
          
          // Prüfe ob Jobname eine Summenzeile ist
          const jobnameLower = jobname.toLowerCase();
          const isJobnameSkip = SKIP_PATTERNS.some(pattern => 
            jobnameLower.includes(pattern)
          );
          if (isJobnameSkip) continue;
          
          // Leere Jobnamen überspringen - das sind keine echten Projekte
          if (!jobname || jobname === '') {
            continue;
          }

          // Prüfe ob Jobnummer wie eine echte Projektnummer aussieht
          // Typische Formate: "14-04-0012", "TMX-001", "13814-1-20", etc.
          // Muss mindestens 3 Zeichen haben und darf nicht nur aus Sonderzeichen bestehen
          const isInvalidJobnummer = 
            jobnummer.length < 3 ||
            INVALID_JOBNUMMER_PATTERNS.some(pattern => pattern.test(jobnummer));
          
          if (isInvalidJobnummer) {
            // Könnte eine Beschreibung oder Summenzeile sein
            continue;
          }
          
          // Team x ID-Prefix hinzufügen falls nicht vorhanden
          if (department === 'teamx' && !jobnummer.startsWith('TMX-')) {
            jobnummer = idPrefix + jobnummer;
          }

          // Monatliche Verteilung extrahieren
          const monthly: Project['monthly'] = {
            jan: 0, feb: 0, mar: 0, apr: 0, mai: 0, jun: 0,
            jul: 0, aug: 0, sep: 0, okt: 0, nov: 0, dez: 0,
          };

          monthColumns.forEach(({ index, month }) => {
            const value = row[index];
            if (value !== undefined && value !== null) {
              monthly[month] = parseGermanNumber(value);
            }
          });

          // Projekt-Objekt erstellen
          const project: Project = {
            id: generateId(),
            jobnummer,
            jobname,
            starttermin: parseGermanDate(row[columnMap['starttermin']]),
            endtermin: parseGermanDate(row[columnMap['endtermin']]),
            projektManager: row[columnMap['projektManager']]?.toString().trim() || '',
            controller: row[columnMap['controller']]?.toString().trim() || '',
            status: mapStatus(row[columnMap['status']]),
            prognose: parseGermanNumber(row[columnMap['prognose']]),
            angebot: parseGermanNumber(row[columnMap['angebot']]),
            aufwand: parseGermanNumber(row[columnMap['aufwand']]),
            ausgangsrechnungen: parseGermanNumber(row[columnMap['ausgangsrechnungen']]),
            department,
            monthly,
          };

          projects.push(project);
        }

        resolve({
          projects,
          metadata: {
            year,
            stand,
            fileName: file.name,
            rowCount: projects.length,
          },
        });
      } catch (error) {
        reject(error);
      }
    };

    reader.onerror = () => {
      reject(new Error('Fehler beim Lesen der Datei'));
    };

    reader.readAsArrayBuffer(file);
  });
};

// ============================================================================
// DIFF/CHANGE DETECTION
// ============================================================================

/**
 * Vergleicht importierte Projekte mit existierenden und erstellt Change-Log
 */
export const calculateChanges = (
  newProjects: Project[],
  existingProjects: Project[]
): ImportChange[] => {
  const changes: ImportChange[] = [];
  const existingMap = new Map(existingProjects.map((p) => [p.jobnummer, p]));

  for (const newProject of newProjects) {
    const existing = existingMap.get(newProject.jobnummer);

    if (!existing) {
      // Neues Projekt
      changes.push({
        id: newProject.id,
        type: 'new',
        jobnummer: newProject.jobnummer,
        jobname: newProject.jobname,
      });
    } else {
      // Prüfe auf Änderungen
      const changedFields: string[] = [];

      if (existing.prognose !== newProject.prognose) {
        changes.push({
          id: newProject.id,
          type: 'updated',
          jobnummer: newProject.jobnummer,
          jobname: newProject.jobname,
          field: 'Prognose',
          oldValue: existing.prognose,
          newValue: newProject.prognose,
        });
        changedFields.push('prognose');
      }

      if (existing.status !== newProject.status) {
        changes.push({
          id: newProject.id,
          type: 'updated',
          jobnummer: newProject.jobnummer,
          jobname: newProject.jobname,
          field: 'Status',
          oldValue: existing.status,
          newValue: newProject.status,
        });
        changedFields.push('status');
      }

      if (existing.aufwand !== newProject.aufwand) {
        changes.push({
          id: newProject.id,
          type: 'updated',
          jobnummer: newProject.jobnummer,
          jobname: newProject.jobname,
          field: 'Aufwand',
          oldValue: existing.aufwand,
          newValue: newProject.aufwand,
        });
        changedFields.push('aufwand');
      }

      if (existing.angebot !== newProject.angebot) {
        changes.push({
          id: newProject.id,
          type: 'updated',
          jobnummer: newProject.jobnummer,
          jobname: newProject.jobname,
          field: 'Angebot',
          oldValue: existing.angebot,
          newValue: newProject.angebot,
        });
        changedFields.push('angebot');
      }

      // Falls keine Änderungen gefunden
      if (changedFields.length === 0) {
        changes.push({
          id: newProject.id,
          type: 'unchanged',
          jobnummer: newProject.jobnummer,
          jobname: newProject.jobname,
        });
      }
    }
  }

  // Sortiere: Neue zuerst, dann Updates, dann Unchanged
  return changes.sort((a, b) => {
    const order = { new: 0, updated: 1, unchanged: 2 };
    return order[a.type] - order[b.type];
  });
};