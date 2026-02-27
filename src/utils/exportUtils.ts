import * as XLSX from 'xlsx';
import type { Project } from '@/data/mockData';

// ============================================================================
// TYPES
// ============================================================================

export type ExportFormat = 'json' | 'csv' | 'xlsx' | 'pdf';

export interface ExportOptions {
  projects: Project[];
  format: ExportFormat;
  fileName?: string;
}

// ============================================================================
// FORMATTERS
// ============================================================================

const formatDate = (iso: string): string => {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('de-DE');
};

const formatEuro = (val: number): string =>
  new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(val);

const departmentLabel = (dep: Project['department']): string =>
  dep === 'client-hub' ? 'Client Hub' : 'team x';

const buildTimestamp = (): string => new Date().toISOString().slice(0, 10);

// ============================================================================
// COLUMN DEFINITIONS
// ============================================================================

const COLUMNS: { label: string; key: keyof Project | '_department' | '_monthly_total' }[] = [
  { label: 'Jobnummer',          key: 'jobnummer' },
  { label: 'Jobname',            key: 'jobname' },
  { label: 'Starttermin',        key: 'starttermin' },
  { label: 'Endtermin',          key: 'endtermin' },
  { label: 'Status',             key: 'status' },
  { label: 'Prognose',           key: 'prognose' },
  { label: 'Angebot',            key: 'angebot' },
  { label: 'Aufwand',            key: 'aufwand' },
  { label: 'Ausgangsrechnungen', key: 'ausgangsrechnungen' },
  { label: 'Projekt Manager',    key: 'projektManager' },
  { label: 'Controller',         key: 'controller' },
  { label: 'Department',         key: '_department' },
];

const getProjectRow = (p: Project): (string | number)[] =>
  COLUMNS.map(({ key }) => {
    if (key === '_department') return departmentLabel(p.department);
    if (key === '_monthly_total') {
      return Object.values(p.monthly).reduce((s, v) => s + v, 0);
    }
    const val = p[key as keyof Project];
    if (key === 'starttermin' || key === 'endtermin') return formatDate(val as string);
    if (typeof val === 'number') return val;
    return val?.toString() ?? '';
  });

// ============================================================================
// JSON EXPORT
// ============================================================================

export const exportAsJson = (projects: Project[], fileName?: string): void => {
  const payload = {
    exportDate: new Date().toISOString(),
    projectCount: projects.length,
    projects,
  };
  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  triggerDownload(blob, `${fileName ?? `forecast-export-${buildTimestamp()}`}.json`);
};

// ============================================================================
// CSV EXPORT
// ============================================================================

export const exportAsCsv = (projects: Project[], fileName?: string): void => {
  const header = COLUMNS.map(c => `"${c.label}"`).join(';');
  const rows = projects.map(p =>
    getProjectRow(p)
      .map(v => (typeof v === 'string' ? `"${v.replace(/"/g, '""')}"` : v))
      .join(';')
  );
  const csv = [header, ...rows].join('\r\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, `${fileName ?? `forecast-export-${buildTimestamp()}`}.csv`);
};

// ============================================================================
// XLSX EXPORT
// ============================================================================

export const exportAsXlsx = (projects: Project[], fileName?: string): void => {
  const headerRow = COLUMNS.map(c => c.label);
  const dataRows = projects.map(getProjectRow);

  const wsData = [headerRow, ...dataRows];
  const ws = XLSX.utils.aoa_to_sheet(wsData);

  // Column widths
  ws['!cols'] = [
    { wch: 16 }, // Jobnummer
    { wch: 45 }, // Jobname
    { wch: 14 }, // Starttermin
    { wch: 14 }, // Endtermin
    { wch: 16 }, // Status
    { wch: 14 }, // Prognose
    { wch: 14 }, // Angebot
    { wch: 14 }, // Aufwand
    { wch: 22 }, // Ausgangsrechnungen
    { wch: 20 }, // PM
    { wch: 20 }, // Controller
    { wch: 14 }, // Department
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Projekte');

  const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  const blob = new Blob([wbout], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  triggerDownload(blob, `${fileName ?? `forecast-export-${buildTimestamp()}`}.xlsx`);
};

// ============================================================================
// DISPATCHER
// ============================================================================

export const exportProjects = (options: ExportOptions): void => {
  const { projects, format, fileName } = options;
  if (format === 'json') return exportAsJson(projects, fileName);
  if (format === 'csv')  return exportAsCsv(projects, fileName);
  if (format === 'xlsx') return exportAsXlsx(projects, fileName);
  if (format === 'pdf')  { void exportAsPdf(projects, fileName); return; }
};

export const exportAsPdf = async (projects: Project[], fileName?: string): Promise<void> => {
  const { exportProjectsToPDF } = await import('./pdfExport');
  exportProjectsToPDF(projects, fileName);
};

// ============================================================================
// PNG / SCREENSHOT EXPORT
// ============================================================================

export const exportPageAsPng = async (
  element: HTMLElement,
  fileName?: string,
): Promise<void> => {
  const html2canvas = (await import('html2canvas')).default;
  const canvas = await html2canvas(element, {
    backgroundColor: null,
    scale: 2,
    useCORS: true,
    logging: false,
  });
  canvas.toBlob((blob) => {
    if (!blob) return;
    triggerDownload(blob, `${fileName ?? `forecast-analyse-${buildTimestamp()}`}.png`);
  }, 'image/png');
};

// ============================================================================
// UTILITY
// ============================================================================

const triggerDownload = (blob: Blob, name: string): void => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

export { formatEuro, buildTimestamp };
