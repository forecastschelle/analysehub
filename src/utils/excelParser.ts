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

// Row type in the 3-level hierarchy
type RowType = 'group' | 'hauptjob' | 'subjob' | 'gesamtsumme' | 'empty' | 'unknown';

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

const parseGermanNumber = (val: unknown): number => {
  if (typeof val === 'number') return val;
  if (!val) return 0;
  const str = val.toString().trim();
  if (str === '' || str === '-') return 0;
  const clean = str.replace(/\./g, '').replace(',', '.');
  return parseFloat(clean) || 0;
};

const parseGermanDate = (val: unknown): string => {
  if (!val) return '';
  if (val instanceof Date) {
    return val.toISOString().split('T')[0];
  }
  const str = val.toString().trim();
  if (str.match(/^\d{4}-\d{2}-\d{2}/)) {
    return str.split('T')[0];
  }
  const parts = str.split('.');
  if (parts.length === 3) {
    const [day, month, year] = parts;
    return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
  }
  return str;
};

const generateId = (): string => {
  return `${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 8)}`;
};

/**
 * Determines the row type based on jobnummer format.
 * 
 * According to the documentation:
 * - Group rows: Column A contains group name (not a jobnummer format)
 * - Main jobs (Hauptjob): Jobnummer ends with "-00"
 * - Sub-jobs: Jobnummer ends with other number (e.g., "-09", "-99")
 * - Gesamtsumme: Row contains "Gesamtsumme"
 */
const detectRowType = (jobnummer: string | undefined | null, jobname: string | undefined | null): RowType => {
  if (!jobnummer && !jobname) return 'empty';
  
  const jobnummerStr = (jobnummer ?? '').toString().trim();
  const jobnameStr = (jobname ?? '').toString().trim();
  
  // Empty jobnummer cell
  if (!jobnummerStr) return 'empty';
  
  // Check for Gesamtsumme
  if (jobnummerStr.toLowerCase().includes('gesamtsumme') || 
      jobnummerStr.toLowerCase().includes('gesamt') ||
      jobnameStr.toLowerCase().includes('gesamtsumme')) {
    return 'gesamtsumme';
  }
  
  // Check if it matches jobnummer pattern: {number}-{number}-{number}
  // Examples: "13830-1-00", "13830-1-09", "2157-3-00"
  const jobnummerPattern = /^\d+-\d+-(\d+)$/;
  const match = jobnummerStr.match(jobnummerPattern);
  
  if (match) {
    const suffix = match[1];
    if (suffix === '00') {
      return 'hauptjob';
    }
    return 'subjob';
  }
  
  // If it doesn't match jobnummer pattern, it's likely a group row
  // Group rows have text like "Ohne Ebene", "Unit OSK Life", etc.
  return 'group';
};

// Status mapping
const STATUS_MAP: Record<string, Project['status']> = {
  'sicher': 'Sicher',
  'wahrscheinlich': 'Wahrscheinlich',
  'fraglich': 'Fraglich',
  'geplantes kundenpotenzial': 'Kundenpotenzial',
  'kundenpotenzial': 'Kundenpotenzial',
  'potenzial': 'Kundenpotenzial',
};

const mapStatus = (value: unknown): Project['status'] => {
  if (value === null || value === undefined) return 'Fraglich';

  const normalized = value
    .toString()
    .toLowerCase()
    // remove common invisible characters that can break matching
    .replace(/[\uFEFF\u200B\u200C\u200D\u00A0]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!normalized) return 'Fraglich';
  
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
 * Parses the Honorar-Prognoseliste Excel file.
 * 
 * File structure (from documentation):
 * - Row 1-3: Metadata (Kundengruppe, Zeitraum, Stand)
 * - Row 4: Empty
 * - Row 5: Header row
 * - Row 6+: Data (3-level hierarchy: Group → Hauptjob → Sub-job)
 * 
 * Columns (A-K):
 * - A: Jobnummer
 * - B: Jobname
 * - C: Starttermin (DD.MM.YYYY as text)
 * - D: Endtermin (DD.MM.YYYY as text)
 * - E: Prognose (REMOVED FOR PRIVACY - empty is valid)
 * - F: Umsatzwahrscheinlichkeit
 * - G: Angebot (REMOVED FOR PRIVACY - empty is valid)
 * - H: Aufwand (REMOVED FOR PRIVACY - empty is valid)
 * - I: Ausgangsrechnungen (HAS VALUES)
 * - J: Projekt Manager 1 (removed)
 * - K: Controller 1 (removed)
 * 
 * CRITICAL: Only Sub-jobs (suffix ≠ -00) should be imported.
 * Hauptjobs (-00) and Group rows contain only SUM formulas.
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
        
        // Find "Prognose" sheet or use first sheet
        let sheetName = workbook.SheetNames.find(name => 
          name.toLowerCase().includes('prognose')
        ) || workbook.SheetNames[0];
        
        const worksheet = workbook.Sheets[sheetName];
        const rawData = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: '' }) as unknown[][];

        // 1. Extract metadata from rows 1-3
        let year = new Date().getFullYear().toString();
        let stand = '';
        let kundengruppe = '';
        
        for (let i = 0; i < Math.min(4, rawData.length); i++) {
          const row = rawData[i];
          if (!row) continue;
          
          const cellA = row[0]?.toString().trim() || '';
          const cellB = row[1]?.toString().trim() || '';
          
          if (cellA.toLowerCase().includes('kundengruppe')) {
            kundengruppe = cellB;
          }
          if (cellA.toLowerCase().includes('zeitraum')) {
            const yearMatch = cellB.match(/(\d{4})/);
            if (yearMatch) {
              year = yearMatch[1];
            }
          }
          if (cellA.toLowerCase().includes('stand')) {
            stand = cellB;
          }
        }

        // 2. Row 5 (index 4) is the header row
        const HEADER_ROW_INDEX = 4;
        const headers = rawData[HEADER_ROW_INDEX];
        
        if (!headers) {
          throw new Error('Header-Zeile (Zeile 5) nicht gefunden.');
        }

        // 3. Build column index map
        // Known fixed positions (A=0 … K=10) per the Honorar-Prognoseliste spec:
        const KNOWN_POSITIONS: Record<string, number> = {
          jobnummer:          0,  // A
          jobname:            1,  // B
          starttermin:        2,  // C
          endtermin:          3,  // D
          prognose:           4,  // E  (intentionally empty – privacy)
          status:             5,  // F  Umsatzwahrscheinlichkeit
          angebot:            6,  // G  (intentionally empty – privacy)
          aufwand:            7,  // H  (intentionally empty – privacy)
          ausgangsrechnungen: 8,  // I
          projektManager:     9,  // J  (intentionally empty – privacy)
          controller:        10,  // K  (intentionally empty – privacy)
        };

        // Start with the known positions, then try to override from actual headers
        const columnIndices: Record<string, number> = { ...KNOWN_POSITIONS };

        const headerMapping: Array<{ patterns: string[]; field: string }> = [
          { patterns: ['jobnummer'],                     field: 'jobnummer' },
          { patterns: ['jobname', 'job name'],           field: 'jobname' },
          { patterns: ['starttermin', 'start'],          field: 'starttermin' },
          { patterns: ['endtermin', 'end'],              field: 'endtermin' },
          { patterns: ['prognose'],                      field: 'prognose' },
          // Multiple spellings for "Umsatzwahrscheinlichkeit" to handle encoding issues
          { patterns: ['umsatzwahrscheinlichkeit', 'wahrscheinlichkeit', 'umsatz'],
                                                         field: 'status' },
          { patterns: ['angebot'],                       field: 'angebot' },
          { patterns: ['aufwand'],                       field: 'aufwand' },
          { patterns: ['ausgangsrechnungen', 'ausgangs'],field: 'ausgangsrechnungen' },
          { patterns: ['projekt manager', 'projektmanager', 'manager'], field: 'projektManager' },
          { patterns: ['controller'],                    field: 'controller' },
        ];

        headers.forEach((header, index) => {
          if (!header) return;
          const normalized = header.toString().toLowerCase().trim()
            // strip BOM and other invisible characters
            .replace(/^\uFEFF/, '').replace(/\u00A0/g, ' ');

          for (const { patterns, field } of headerMapping) {
            if (patterns.some(p => normalized.includes(p))) {
              columnIndices[field] = index;
              break;
            }
          }
        });

        console.log('[ExcelParser] Detected column indices:', columnIndices);

        // Validate required columns
        if (columnIndices['jobnummer'] === undefined) {
          throw new Error('Spalte "Jobnummer" nicht gefunden.');
        }
        if (columnIndices['jobname'] === undefined) {
          throw new Error('Spalte "Jobname" nicht gefunden.');
        }

        // 4. Parse data rows (starting from row 6, index 5)
        const projects: Project[] = [];
        const DATA_START_ROW = 5;
        
        let currentGroup = '';
        let skippedHauptjobs = 0;
        let skippedGroups = 0;
        let importedSubjobs = 0;

        for (let i = DATA_START_ROW; i < rawData.length; i++) {
          const row = rawData[i];
          if (!row || row.length === 0) continue;

          const jobnummerRaw = row[columnIndices['jobnummer']];
          const jobnameRaw = row[columnIndices['jobname']];
          
          const rowType = detectRowType(jobnummerRaw, jobnameRaw);

          // Track current group for context (not used for import, but useful for debugging)
          if (rowType === 'group') {
            currentGroup = jobnummerRaw?.toString().trim() || '';
            skippedGroups++;
            continue;
          }

          // Skip Gesamtsumme
          if (rowType === 'gesamtsumme') {
            continue;
          }

          // Skip empty rows
          if (rowType === 'empty') {
            continue;
          }

          // Skip Hauptjob rows (-00 suffix) - they only contain SUM formulas
          if (rowType === 'hauptjob') {
            skippedHauptjobs++;
            continue;
          }

          // Only import Sub-jobs
          if (rowType !== 'subjob') {
            continue;
          }

          const jobnummer = jobnummerRaw?.toString().trim() || '';
          const jobname = jobnameRaw?.toString().trim() || '';

          if (!jobnummer || !jobname) {
            continue;
          }

          // Extract values
          const prognoseValue = parseGermanNumber(row[columnIndices['prognose']]);
          const angebotValue = parseGermanNumber(row[columnIndices['angebot']]);
          const aufwandValue = parseGermanNumber(row[columnIndices['aufwand']]);
          const ausgangsrechnungenValue = parseGermanNumber(row[columnIndices['ausgangsrechnungen']]);

          // Debug: log status cell value for first 5 rows
          if (importedSubjobs < 5) {
            console.log(`[ExcelParser] Row ${i} status col ${columnIndices['status']} =`, row[columnIndices['status']]);
          }

          // Since Prognose might be empty, use Ausgangsrechnungen as fallback if available
          // This is business logic: if no forecast exists, use actual invoiced amount
          const effectivePrognose = prognoseValue > 0 ? prognoseValue : ausgangsrechnungenValue;

          // Build project object
          const project: Project = {
            id: generateId(),
            jobnummer: department === 'teamx' && !jobnummer.startsWith('TMX-') 
              ? `TMX-${jobnummer}` 
              : jobnummer,
            jobname,
            starttermin: parseGermanDate(row[columnIndices['starttermin']]),
            endtermin: parseGermanDate(row[columnIndices['endtermin']]),
            projektManager: row[columnIndices['projektManager']]?.toString().trim() || '',
            controller: row[columnIndices['controller']]?.toString().trim() || '',
            status: mapStatus(row[columnIndices['status']]),
            prognose: effectivePrognose,
            angebot: angebotValue,
            aufwand: aufwandValue,
            ausgangsrechnungen: ausgangsrechnungenValue,
            department,
            monthly: {
              jan: 0, feb: 0, mar: 0, apr: 0, mai: 0, jun: 0,
              jul: 0, aug: 0, sep: 0, okt: 0, nov: 0, dez: 0,
            },
          };

          projects.push(project);
          importedSubjobs++;
        }

        console.log(`[ExcelParser] Import summary for ${file.name}:`);
        console.log(`  - Skipped ${skippedGroups} group rows`);
        console.log(`  - Skipped ${skippedHauptjobs} Hauptjob rows (-00)`);
        console.log(`  - Imported ${importedSubjobs} Sub-job rows`);
        console.log(`  - Total projects: ${projects.length}`);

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

export const calculateChanges = (
  newProjects: Project[],
  existingProjects: Project[]
): ImportChange[] => {
  const changes: ImportChange[] = [];
  const existingMap = new Map(existingProjects.map((p) => [p.jobnummer, p]));

  for (const newProject of newProjects) {
    const existing = existingMap.get(newProject.jobnummer);

    if (!existing) {
      changes.push({
        id: newProject.id,
        type: 'new',
        jobnummer: newProject.jobnummer,
        jobname: newProject.jobname,
      });
    } else {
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

      if (existing.ausgangsrechnungen !== newProject.ausgangsrechnungen) {
        changes.push({
          id: newProject.id,
          type: 'updated',
          jobnummer: newProject.jobnummer,
          jobname: newProject.jobname,
          field: 'Ausgangsrechnungen',
          oldValue: existing.ausgangsrechnungen,
          newValue: newProject.ausgangsrechnungen,
        });
        changedFields.push('ausgangsrechnungen');
      }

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

  return changes.sort((a, b) => {
    const order = { new: 0, updated: 1, unchanged: 2 };
    return order[a.type] - order[b.type];
  });
};
