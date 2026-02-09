import type { Project, ImportHistoryEntry } from '@/data/mockData';

type RiskItem = {
  project: Project;
  reason: string;
  level: 'warning' | 'critical';
};

const DAYS_30 = 30 * 24 * 60 * 60 * 1000;

const getLatestImportDate = (importHistory: ImportHistoryEntry[]) => {
  const entry = importHistory[0];
  if (!entry) return null;
  const date = new Date(entry.date);
  return Number.isNaN(date.getTime()) ? null : date;
};

const isDateValid = (value?: string) => {
  if (!value) return false;
  const date = new Date(value);
  return !Number.isNaN(date.getTime());
};

export const getStaffingRiskAlerts = (
  projects: Project[],
  importHistory: ImportHistoryEntry[] = [],
) => {
  const now = new Date();
  const latestImport = getLatestImportDate(importHistory);
  const warnings: RiskItem[] = [];
  const critical: RiskItem[] = [];

  projects.forEach((project) => {
    const highStatus = project.status === 'Sicher' || project.status === 'Wahrscheinlich';
    const startValid = isDateValid(project.starttermin);
    const endValid = isDateValid(project.endtermin);
    const startDate = startValid ? new Date(project.starttermin) : null;
    const baseDate = latestImport ?? startDate;
    const isPastStart = startDate ? startDate < now : false;
    const isHighValue = (Number(project.prognose) || 0) >= 50000;

    if (highStatus && startDate && isPastStart) {
      critical.push({
        project,
        reason: 'Startdatum liegt in der Vergangenheit (Ghost Project)',
        level: 'critical',
      });
      return;
    }

    if (isHighValue && (!startValid || !endValid)) {
      warnings.push({
        project,
        reason: 'Hohes Volumen ohne vollständige Termin-Daten',
        level: 'warning',
      });
      return;
    }

    if (highStatus && baseDate && now.getTime() - baseDate.getTime() > DAYS_30) {
      warnings.push({
        project,
        reason: 'Seit über 30 Tagen kein Update (Stale Project)',
        level: 'warning',
      });
    }
  });

  return { critical, warnings };
};
