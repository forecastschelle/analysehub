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
  if (str.startsWith('=')) {
    const formulaExpr = str
      .slice(1)
      .replace(/\s+/g, '')
      .replace(/\./g, '')
      .replace(',', '.');
    if (/^[0-9+\-*/().]+$/.test(formulaExpr)) {
      try {
        // Restricted to arithmetic expressions only.
        const evaluated = Function(`"use strict"; return (${formulaExpr});`)();
        if (typeof evaluated === 'number' && Number.isFinite(evaluated)) return evaluated;
      } catch {
        return 0;
      }
    }
    return 0;
  }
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
  'umsatzerlöse', 'kunde', 'davon intercompany', 'summen ohne nb potential',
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
const getFillHex = (cell: XLSX.CellObject | undefined): string | undefined => {
  if (!cell?.s) return undefined;
  const style = cell.s as Record<string, unknown>;
  const fill = style.fill as Record<string, unknown> | undefined;
  const fgColor = fill?.fgColor as Record<string, unknown> | undefined;
  const rgb = (fgColor?.rgb as string | undefined)?.trim().toUpperCase();
  if (!rgb) return undefined;
  if (rgb.length === 8) return rgb.slice(2); // ARGB -> RGB
  if (rgb.length === 6) return rgb;
  return undefined;
};

/**
 * Detect color tag from Gesamt cell for 2025 color coding
 */
const detectColorTag = (cell: XLSX.CellObject | undefined): string | undefined => {
  const rgb = getFillHex(cell);
  if (!rgb) return undefined;

  // Exact values from workbook documentation first.
  if (rgb === '92D050') return 'green';
  if (rgb === 'FFC000') return 'orange';
  if (rgb === 'FFFF00') return 'yellow';
  if (rgb === 'FF0000') return 'red';

  const r = parseInt(rgb.substring(0, 2), 16);
  const g = parseInt(rgb.substring(2, 4), 16);
  const b = parseInt(rgb.substring(4, 6), 16);
  if (!Number.isFinite(r) || !Number.isFinite(g) || !Number.isFinite(b)) return undefined;
  if (g > 140 && r < 150 && b < 150 && g > r && g > b) return 'green';
  if (r > 180 && g > 100 && g < 200 && b < 100) return 'orange';
  if (r > 200 && g > 200 && b < 100) return 'yellow';
  if (r > 120 && r < 180 && g > 60 && g < 130 && b < 80) return 'brown';

  return undefined;
};

const CATEGORY_LABELS = new Set(['MOVE', 'LIFE', 'TECH', 'OTHERS', 'INTERCOMPANY']);

const isCategoryRow = (name: string): boolean => CATEGORY_LABELS.has(name.trim().toUpperCase());

const normalizeMonthlyPlaceholders = (values: number[]): number[] => {
  const hundredCount = values.filter((v) => v === 100).length;
  const hasMeaningfulValue = values.some((v) => Math.abs(v) >= 500);
  if (hundredCount >= 3 && hasMeaningfulValue) {
    return values.map((v) => (v === 100 ? 0 : v));
  }
  return values;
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
          const rawData = XLSX.utils.sheet_to_json(worksheet, { header: 1, raw: true }) as unknown[][];
          const range = XLSX.utils.decode_range(worksheet['!ref'] ?? 'A1:A1');

          // Expected workbook structure:
          // - Col A customer
          // - Col C..N months 1..12
          // - Col O total
          let headerRowIdx = -1;
          for (let i = 0; i < Math.min(10, rawData.length); i++) {
            const row = rawData[i] ?? [];
            const hasMonthRun = Array.from({ length: 12 }, (_, idx) => String(row[2 + idx] ?? '').trim() === String(idx + 1)).every(Boolean);
            const hasCustomer = String(row[0] ?? '').toLowerCase().includes('kunde');
            if (hasMonthRun || (hasCustomer && String(row[14] ?? '').toLowerCase().includes('gesamt'))) {
              headerRowIdx = i;
              break;
            }
          }
          const dataStartRow = headerRowIdx >= 0 ? headerRowIdx + 1 : 4;
          const monthStartCol = 2;
          const gesamtCol = 14;

          let currentCategory: string | undefined;

          for (let i = dataStartRow; i <= range.e.r; i++) {
            const row = rawData[i] ?? [];
            if (!row || row.length === 0) continue;

            const cellARef = XLSX.utils.encode_cell({ r: i, c: 0 });
            const cellAObj = worksheet[cellARef] as XLSX.CellObject | undefined;
            const cellA = cellAObj?.v ?? row[0];
            const nameStr = cellA?.toString().trim() ?? '';
            if (!nameStr) continue;

            if (isCategoryRow(nameStr)) {
              currentCategory = nameStr;
              continue;
            }

            // Skip titles, headers, legend and summary rows.
            if (isSkipRow(nameStr)) continue;

            const monthlyRaw: number[] = [];
            for (let m = 0; m < 12; m++) {
              const colIdx = monthStartCol + m;
              const ref = XLSX.utils.encode_cell({ r: i, c: colIdx });
              const cellObj = worksheet[ref] as XLSX.CellObject | undefined;
              const val = cellObj?.v ?? row[colIdx];
              monthlyRaw.push(parseGermanNumber(val));
            }
            const monthly = normalizeMonthlyPlaceholders(monthlyRaw);

            const total = monthly.reduce((sum, v) => sum + v, 0);

            // Skip pure label rows with no monthly values.
            if (total === 0 && monthly.every(v => v === 0)) continue;

            // Detect color tag from Gesamt cell (preferred), then customer cell as fallback.
            let colorTag: string | undefined;
            const gesamtRef = XLSX.utils.encode_cell({ r: i, c: gesamtCol });
            const gesamtCell = worksheet[gesamtRef] as XLSX.CellObject | undefined;
            colorTag = detectColorTag(gesamtCell) ?? detectColorTag(cellAObj);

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

        if (allRows.length === 0) {
          reject(new Error('Keine gueltigen Umsatzzeilen gefunden. Bitte Header/Monatsspalten (C-N) pruefen.'));
          return;
        }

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
