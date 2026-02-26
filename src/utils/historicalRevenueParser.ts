import * as XLSX from 'xlsx';
import type { HistoricalRevenueRow } from '@/types';

// ============================================================================
// TYPES
// ============================================================================

export interface HistoricalParseResult {
  rows: HistoricalRevenueRow[];
  years: number[];
  customerCount: number;
}

// ============================================================================
// HELPERS
// ============================================================================

/**
 * Parse German number formats (54.012,50 → 54012.50)
 */
const parseGermanNumber = (val: unknown): number => {
  if (typeof val === 'number') return val;
  if (!val) return 0;
  const str = val.toString().trim();
  if (str === '' || str === '-') return 0;
  // Remove thousand separators (dots), replace decimal comma
  const clean = str.replace(/\s+/g, '').replace(/€/g, '').replace(/\./g, '').replace(',', '.');
  const parsed = parseFloat(clean);
  return Number.isFinite(parsed) ? parsed : 0;
};

/**
 * Check if a sheet name looks like a year (e.g. "2024", "2025")
 */
const isYearSheet = (name: string): number | null => {
  const trimmed = name.trim();
  if (/^\d{4}$/.test(trimmed)) {
    const year = parseInt(trimmed, 10);
    if (year >= 2000 && year <= 2099) return year;
  }
  return null;
};

/**
 * Check if a row should be skipped (summary rows, empty, etc.)
 */
const SKIP_PATTERNS = [
  'gesamt', 'summe', 'total', 'zwischensumme', 'zusammenfassung',
  'subtotal', '---', '***', 'legende', 'hinweis',
];

const isSkipRow = (name: string): boolean => {
  if (!name || name.trim() === '') return true;
  const lower = name.toLowerCase().trim();
  return SKIP_PATTERNS.some(p => lower === p || lower.startsWith(p + ' '));
};

/**
 * Detect if a cell has a black/very dark background (category header).
 * XLSX stores fill info in the cell's style.
 */
const isCellBlack = (cell: XLSX.CellObject | undefined): boolean => {
  if (!cell?.s) return false;
  const s = cell.s as Record<string, unknown>;
  const fill = s.fill as Record<string, unknown> | undefined;
  if (!fill) return false;
  const fgColor = fill.fgColor as Record<string, unknown> | undefined;
  if (!fgColor) return false;
  // Check RGB value
  const rgb = (fgColor.rgb as string) ?? '';
  if (rgb) {
    // Parse hex — black is 000000 or very dark
    const r = parseInt(rgb.substring(0, 2), 16);
    const g = parseInt(rgb.substring(2, 4), 16);
    const b = parseInt(rgb.substring(4, 6), 16);
    if (r <= 30 && g <= 30 && b <= 30) return true;
  }
  // Check indexed color (index 0 is often black in default palette)
  const indexed = fgColor.indexed as number | undefined;
  if (indexed === 0 || indexed === 64) return true;
  // Check theme color (theme 1 is often dark)
  const theme = fgColor.theme as number | undefined;
  if (theme === 1) return true;
  return false;
};

/**
 * Detect color tag from Gesamt cell for 2025 color coding
 */
const detectColorTag = (cell: XLSX.CellObject | undefined): string | undefined => {
  if (!cell?.s) return undefined;
  const s = cell.s as Record<string, unknown>;
  const fill = s.fill as Record<string, unknown> | undefined;
  if (!fill) return undefined;
  const fgColor = fill.fgColor as Record<string, unknown> | undefined;
  if (!fgColor) return undefined;

  const rgb = (fgColor.rgb as string) ?? '';
  if (!rgb || rgb.length < 6) return undefined;

  const r = parseInt(rgb.substring(0, 2), 16);
  const g = parseInt(rgb.substring(2, 4), 16);
  const b = parseInt(rgb.substring(4, 6), 16);

  // Green: high green, low red/blue
  if (g > 140 && r < 150 && b < 150 && g > r && g > b) return 'green';
  // Orange: high red, medium green, low blue
  if (r > 180 && g > 100 && g < 200 && b < 100) return 'orange';
  // Yellow: high red+green, low blue
  if (r > 200 && g > 200 && b < 100) return 'yellow';
  // Brown: medium values
  if (r > 120 && r < 180 && g > 60 && g < 130 && b < 80) return 'brown';

  return undefined;
};

// ============================================================================
// MAIN PARSER
// ============================================================================

export const parseHistoricalRevenueFile = async (
  file: File,
): Promise<HistoricalParseResult> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array', cellStyles: true });

        const allRows: HistoricalRevenueRow[] = [];
        const years: number[] = [];

        for (const sheetName of workbook.SheetNames) {
          const year = isYearSheet(sheetName);
          if (year === null) continue;
          years.push(year);

          const worksheet = workbook.Sheets[sheetName];
          const rawData = XLSX.utils.sheet_to_json(worksheet, { header: 1 }) as unknown[][];

          // Find the first data row — look for month headers or just start from row 0
          // Column A = customer, columns B-M = months 1-12, column N (or last number col) = Gesamt
          // We need to detect the header row or just assume row 0 has headers and data starts at row 1

          // Detect header row: look for a row that contains month names or numbers 1-12
          let headerRowIdx = -1;
          let monthStartCol = 1; // default: B
          let gesamtCol = -1;

          for (let i = 0; i < Math.min(5, rawData.length); i++) {
            const row = rawData[i];
            if (!row) continue;
            const rowStr = row.map(c => String(c ?? '').toLowerCase().trim()).join('|');
            // Check for month indicators
            if (
              rowStr.includes('januar') || rowStr.includes('jan') ||
              rowStr.includes('monat') || /\b1\b.*\b2\b.*\b3\b/.test(rowStr) ||
              rowStr.includes('kunde')
            ) {
              headerRowIdx = i;
              // Find the Gesamt column
              for (let j = 0; j < row.length; j++) {
                const cellStr = String(row[j] ?? '').toLowerCase().trim();
                if (cellStr === 'gesamt' || cellStr === 'total' || cellStr === 'summe') {
                  gesamtCol = j;
                }
                // Detect where months start (first numeric-looking header after col A)
                if (j >= 1 && (cellStr === 'jan' || cellStr === 'januar' || cellStr === '1')) {
                  monthStartCol = j;
                }
              }
              break;
            }
          }

          // If no header found, assume data starts at row 0 or row 1
          const dataStartRow = headerRowIdx >= 0 ? headerRowIdx + 1 : (rawData.length > 1 ? 1 : 0);

          let currentCategory: string | undefined;

          for (let i = dataStartRow; i < rawData.length; i++) {
            const row = rawData[i];
            if (!row || row.length === 0) continue;

            const cellA = row[0];
            const nameStr = cellA?.toString().trim() ?? '';
            if (!nameStr) continue;

            // Check if this is a black category header row
            // Try to get the cell object for color detection
            const cellRef = XLSX.utils.encode_cell({ r: i, c: 0 });
            const cellObj = worksheet[cellRef] as XLSX.CellObject | undefined;

            if (isCellBlack(cellObj)) {
              currentCategory = nameStr;
              continue;
            }

            // Skip summary rows
            if (isSkipRow(nameStr)) continue;

            // This should be a data row — extract monthly values
            const monthly: number[] = [];
            for (let m = 0; m < 12; m++) {
              const colIdx = monthStartCol + m;
              const val = colIdx < row.length ? row[colIdx] : 0;
              monthly.push(parseGermanNumber(val));
            }

            const total = monthly.reduce((sum, v) => sum + v, 0);

            // Skip rows with all zeros (no data)
            if (total === 0 && monthly.every(v => v === 0)) continue;

            // Detect color tag from Gesamt column
            let colorTag: string | undefined;
            if (gesamtCol >= 0) {
              const gesamtRef = XLSX.utils.encode_cell({ r: i, c: gesamtCol });
              const gesamtCell = worksheet[gesamtRef] as XLSX.CellObject | undefined;
              colorTag = detectColorTag(gesamtCell);
            }

            allRows.push({
              customerName: nameStr,
              year,
              monthly,
              total,
              category: currentCategory,
              colorTag,
            });
          }
        }

        const uniqueCustomers = new Set(allRows.map(r => r.customerName));

        resolve({
          rows: allRows,
          years: years.sort(),
          customerCount: uniqueCustomers.size,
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
