import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef, ReactNode } from 'react';
import {
  Project,
  TeamMember,
  ImportHistoryEntry,
  clientHubProjects,
  teamXProjects,
  clientHubTeamMembers,
  teamXTeamMembers,
  importHistory,
} from '@/data/mockData';
import type { ViewFilter } from '@/contexts/WorkspaceContext';
import type { CustomerNote, HistoricalRevenueRow } from '@/types';
import { useAuth } from '@/contexts/AuthContext';
import {
  loadData,
  saveData,
  getDataMode as getStoredDataMode,
  setDataMode as setStoredDataMode,
  isElectron,
  loadLegacyData,
  migrateLocalStorageToFile,
} from '@/utils/storage';

// ============================================================================
// TYPES
// ============================================================================

interface DatabaseSchema {
  projects: Project[];
  teamMembers: TeamMember[];
  importHistory: ImportHistoryEntry[];
  comments: Record<string, CommentEntry[]>;
  customerNotes: Record<string, CustomerNote[]>;
  snapshots: SnapshotEntry[];
  historicalRevenue?: HistoricalRevenueRow[];
  settings: {
    lastImport: string | null;
    version: string;
  };
}

interface ImportResult {
  added: number;
  updated: number;
  unchanged: number;
  total: number;
}

interface DataContextType {
  // State
  projects: Project[];
  teamMembers: TeamMember[];
  importHistory: ImportHistoryEntry[];
  isLoading: boolean;
  comments: Record<string, CommentEntry[]>;
  dataMode: 'mock' | 'real';
  snapshots: SnapshotEntry[];
  historyYear: string | null;
  historySnapshotId: string | null;

  // Global Search (Header)
  globalSearchQuery: string;
  setGlobalSearchQuery: (query: string) => void;
  clearGlobalSearch: () => void;

  // Filtered selectors (global search + optional view filter)
  getFilteredProjects: (viewFilter?: ViewFilter) => Project[];
  getFilteredTeamMembers: (viewFilter?: ViewFilter) => TeamMember[];
  isProjectRisky: (jobnummer: string) => boolean;

  // Comments
  addComment: (projectId: string, text: string) => void;

  // Customer Notes
  customerNotes: Record<string, CustomerNote[]>;
  addCustomerNote: (customerName: string, text: string) => void;

  // Historical Revenue
  historicalRevenue: HistoricalRevenueRow[];
  importHistoricalRevenue: (rows: HistoricalRevenueRow[]) => void;

  // Project CRUD
  addProject: (project: Omit<Project, 'id'>) => Project;
  updateProject: (id: string, updates: Partial<Project>) => void;
  deleteProject: (id: string) => void;
  getProjectById: (id: string) => Project | undefined;

  // Team Members
  addTeamMember: (member: Omit<TeamMember, 'id'>) => TeamMember;
  updateTeamMember: (id: string, updates: Partial<TeamMember>) => void;

  // Import
  importProjects: (newProjects: Project[], source: 'client-hub' | 'teamx', fileName: string, metadataYear?: string) => ImportResult;
  addImportEntry: (entry: Omit<ImportHistoryEntry, 'id'>) => void;

  // Utilities
  refreshData: () => void;
  resetToMockData: () => void;
  resetToEmptyData: () => void;
  switchDataMode: (mode: 'mock' | 'real') => void;
  setHistoryYear: (year: string | null) => void;
  setHistorySnapshotId: (snapshotId: string | null) => void;
  clearHistoryView: () => void;
  exportData: () => DatabaseSchema;
  importData: (data: DatabaseSchema) => void;
}

// ============================================================================
// CONSTANTS
// ============================================================================

const DB_VERSION = '1.0.0';

// Team x Manager Pool für die Generierung neuer Projekte
const TEAMX_MANAGERS = ['Sarah L.', 'Julia F.', 'Nina P.'];
const TEAMX_CONTROLLERS = ['Mike T.', 'Daniel H.', 'Felix W.'];
const STATUSES: Project['status'][] = ['Sicher', 'Wahrscheinlich', 'Fraglich', 'Kundenpotenzial'];

// Template für neue Team x Projekte
const TEAMX_PROJECT_TEMPLATES = [
  { jobname: 'Allianz Versicherungs-App', basePrognose: 95000 },
  { jobname: 'BMW Connected Drive Update', basePrognose: 120000 },
  { jobname: 'Telekom 5G Kampagne', basePrognose: 85000 },
  { jobname: 'DHL Logistik Dashboard', basePrognose: 110000 },
  { jobname: 'Commerzbank Digital Banking', basePrognose: 140000 },
  { jobname: 'Infineon Tech Documentation', basePrognose: 72000 },
  { jobname: 'Zalando Fashion AI Tool', basePrognose: 98000 },
  { jobname: 'E.ON Energiewende Portal', basePrognose: 88000 },
  { jobname: 'Continental Autonomous Driving', basePrognose: 165000 },
  { jobname: 'Fresenius Medical Analytics', basePrognose: 78000 },
];

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Generiert eine zufällige ID
 */
const generateId = (prefix: string = ''): string => {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).substring(2, 8);
  return prefix ? `${prefix}-${timestamp}-${random}` : `${timestamp}-${random}`;
};

/**
 * Generiert eine TMX-Jobnummer
 */
const generateTMXJobnummer = (index: number): string => {
  return `TMX-${String(index).padStart(3, '0')}`;
};

/**
 * Generiert zufällige monatliche Verteilung basierend auf Start/End-Monat
 */
const generateMonthlyDistribution = (
  totalBudget: number,
  startMonth: number,
  endMonth: number
): Project['monthly'] => {
  const months = ['jan', 'feb', 'mar', 'apr', 'mai', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dez'] as const;
  const monthly: Project['monthly'] = {
    jan: 0, feb: 0, mar: 0, apr: 0, mai: 0, jun: 0,
    jul: 0, aug: 0, sep: 0, okt: 0, nov: 0, dez: 0,
  };

  const activeMonths = endMonth - startMonth + 1;
  const baseAmount = Math.floor(totalBudget / activeMonths);
  let remaining = totalBudget;

  for (let i = startMonth; i <= endMonth; i++) {
    const monthKey = months[i];
    // Varianz von ±20%
    const variance = 0.8 + Math.random() * 0.4;
    const amount = i === endMonth ? remaining : Math.floor(baseAmount * variance);
    monthly[monthKey] = Math.max(0, amount);
    remaining -= amount;
  }

  return monthly;
};

/**
 * Generiert 10 neue Team x Projekte
 */
const generateNewTeamXProjects = (startingIndex: number): Project[] => {
  const newProjects: Project[] = [];

  TEAMX_PROJECT_TEMPLATES.forEach((template, idx) => {
    const projectIndex = startingIndex + idx;
    const startMonth = Math.floor(Math.random() * 6); // Jan-Jun
    const endMonth = startMonth + 4 + Math.floor(Math.random() * 4); // 4-7 Monate Laufzeit
    const clampedEndMonth = Math.min(endMonth, 11);

    const prognose = Math.floor(template.basePrognose * (0.9 + Math.random() * 0.2));
    const angebot = Math.floor(prognose * (1.1 + Math.random() * 0.1));
    const aufwand = Math.floor(prognose * (0.65 + Math.random() * 0.15));
    const status = STATUSES[Math.floor(Math.random() * STATUSES.length)];
    const ausgangsrechnungen = status === 'Sicher' ? Math.floor(prognose * Math.random() * 0.5) : 0;

    const startDate = new Date(2026, startMonth, 1 + Math.floor(Math.random() * 15));
    const endDate = new Date(2026, clampedEndMonth, 15 + Math.floor(Math.random() * 15));

    const project: Project = {
      id: `tmx-gen-${projectIndex}`,
      jobnummer: generateTMXJobnummer(projectIndex),
      jobname: template.jobname,
      starttermin: startDate.toISOString().split('T')[0],
      endtermin: endDate.toISOString().split('T')[0],
      projektManager: TEAMX_MANAGERS[Math.floor(Math.random() * TEAMX_MANAGERS.length)],
      controller: TEAMX_CONTROLLERS[Math.floor(Math.random() * TEAMX_CONTROLLERS.length)],
      status,
      prognose,
      angebot,
      aufwand,
      ausgangsrechnungen,
      department: 'teamx',
      monthly: generateMonthlyDistribution(prognose, startMonth, clampedEndMonth),
    };

    newProjects.push(project);
  });

  return newProjects;
};

/**
 * Erstellt die initiale Datenbank mit Mock-Daten + generierten Team x Projekten
 */
const createInitialDatabase = (): DatabaseSchema => {
  // Bestehende Team x Projekte haben IDs TMX-001 bis TMX-008
  // Neue generierte Projekte starten bei TMX-009
  const generatedTeamXProjects = generateNewTeamXProjects(9);

  return {
    projects: [...clientHubProjects, ...teamXProjects, ...generatedTeamXProjects],
    teamMembers: [...clientHubTeamMembers, ...teamXTeamMembers],
    importHistory: [...importHistory],
    comments: {},
    customerNotes: {},
    snapshots: [],
    settings: {
      lastImport: null,
      version: DB_VERSION,
    },
  };
};

/**
 * Erstellt eine leere Datenbank (für echte Datenimporte)
 */
const createEmptyDatabase = (): DatabaseSchema => ({
  projects: [],
  teamMembers: [],
  importHistory: [],
  comments: {},
  customerNotes: {},
  snapshots: [],
  settings: {
    lastImport: null,
    version: DB_VERSION,
  },
});

/**
 * Lädt Daten (async – nutzt Electron File-Storage oder localStorage)
 */
const loadFromStorage = async (mode: 'mock' | 'real'): Promise<DatabaseSchema | null> => {
  const data = await loadData<DatabaseSchema>(mode);
  if (data?.settings?.version && data.settings.version !== DB_VERSION) {
    console.warn('Database version mismatch, may need migration');
  }
  return data;
};

/**
 * Legacy-Daten laden (nur Browser-Fallback)
 */
const loadLegacyStorage = async (): Promise<DatabaseSchema | null> => {
  return loadLegacyData<DatabaseSchema>();
};

/**
 * Speichert Daten (async – nutzt Electron File-Storage oder localStorage)
 */
const saveToStorage = (data: DatabaseSchema, mode: 'mock' | 'real'): void => {
  // Fire-and-forget – Daten sind bereits im React State
  saveData(mode, data).catch((err) => console.error('Failed to save:', err));
};

// ============================================================================
// CONTEXT
// ============================================================================

const DataContext = createContext<DataContextType | undefined>(undefined);

// ============================================================================
// PROVIDER
// ============================================================================

interface DataProviderProps {
  children: ReactNode;
}

interface CommentEntry {
  id: string;
  text: string;
  author: string;
  timestamp: string;
}

interface SnapshotEntry {
  id: string;
  year: string;
  date: string;
  projects: Project[];
  source: 'client-hub' | 'teamx';
  fileName: string;
}

export const DataProvider: React.FC<DataProviderProps> = ({ children }) => {
  const { role, userName } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [importHistory, setImportHistory] = useState<ImportHistoryEntry[]>([]);
  const [comments, setComments] = useState<Record<string, CommentEntry[]>>({});
  const [customerNotes, setCustomerNotes] = useState<Record<string, CustomerNote[]>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [globalSearchQuery, setGlobalSearchQuery] = useState('');
  const [dataMode, setDataMode] = useState<'mock' | 'real'>('mock');
  const [snapshots, setSnapshots] = useState<SnapshotEntry[]>([]);
  const [historicalRevenue, setHistoricalRevenue] = useState<HistoricalRevenueRow[]>([]);
  const [historyYear, setHistoryYearState] = useState<string | null>(null);
  const [historySnapshotId, setHistorySnapshotIdState] = useState<string | null>(null);
  const dataModeRef = useRef<'mock' | 'real'>('mock');

  const activeSnapshot = useMemo(() => {
    if (historySnapshotId) {
      return snapshots.find((snapshot) => snapshot.id === historySnapshotId) ?? null;
    }
    if (historyYear) {
      const yearSnapshots = snapshots.filter((snapshot) => snapshot.year === historyYear);
      if (yearSnapshots.length > 0) {
        return yearSnapshots.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0];
      }
    }
    return null;
  }, [historySnapshotId, historyYear, snapshots]);

  const activeProjects = activeSnapshot ? activeSnapshot.projects : projects;

  const loadDataForMode = useCallback(async (mode: 'mock' | 'real', allowLegacy: boolean = false) => {
    const existingData = await loadFromStorage(mode);
    if (existingData) {
      console.log('📦 Loading data from storage...');
      setProjects(existingData.projects ?? []);
      setTeamMembers(existingData.teamMembers ?? []);
      setImportHistory(existingData.importHistory ?? []);
      setComments(existingData.comments ?? {});
      setCustomerNotes(existingData.customerNotes ?? {});
      setSnapshots(existingData.snapshots ?? []);
      setHistoricalRevenue(existingData.historicalRevenue ?? []);
      return;
    }

    const legacy = allowLegacy ? await loadLegacyStorage() : null;
    if (legacy) {
      console.log('📦 Migrating legacy data to mode storage...');
      setProjects(legacy.projects ?? []);
      setTeamMembers(legacy.teamMembers ?? []);
      setImportHistory(legacy.importHistory ?? []);
      setComments(legacy.comments ?? {});
      setCustomerNotes(legacy.customerNotes ?? {});
      setHistoricalRevenue(legacy.historicalRevenue ?? []);
      saveToStorage({ ...legacy, customerNotes: legacy.customerNotes ?? {}, snapshots: legacy.snapshots ?? [], historicalRevenue: legacy.historicalRevenue ?? [] }, mode);
      return;
    }

    if (mode === 'real') {
      console.log('🧹 Starting with empty database for real data imports...');
      const empty = createEmptyDatabase();
      setProjects(empty.projects);
      setTeamMembers(empty.teamMembers);
      setImportHistory(empty.importHistory);
      setComments(empty.comments ?? {});
      setCustomerNotes(empty.customerNotes ?? {});
      setSnapshots(empty.snapshots ?? []);
      setHistoricalRevenue(empty.historicalRevenue ?? []);
      saveToStorage(empty, mode);
      return;
    }

    console.log('🌱 Seeding database with mock data + generated Team x projects...');
    const initialData = createInitialDatabase();
    setProjects(initialData.projects);
    setTeamMembers(initialData.teamMembers);
    setImportHistory(initialData.importHistory);
    setComments(initialData.comments ?? {});
    setCustomerNotes(initialData.customerNotes ?? {});
    setSnapshots(initialData.snapshots ?? []);
    setHistoricalRevenue(initialData.historicalRevenue ?? []);
    saveToStorage(initialData, mode);
    console.log(`✅ Seeded ${initialData.projects.length} projects (${initialData.projects.filter(p => p.department === 'teamx').length} Team x)`);
  }, []);

  // -------------------------------------------------------------------------
  // INITIALIZATION
  // -------------------------------------------------------------------------

  useEffect(() => {
    const initializeData = async () => {
      setIsLoading(true);

      // Bei Electron: localStorage-Daten automatisch migrieren
      await migrateLocalStorageToFile();

      const storedMode = await getStoredDataMode();
      const nextMode = storedMode === 'real' ? 'real' : 'mock';
      setDataMode(nextMode);
      dataModeRef.current = nextMode;
      await loadDataForMode(nextMode, true);

      setIsLoading(false);
    };

    initializeData();
  }, [loadDataForMode]);

  // -------------------------------------------------------------------------
  // PERSIST CHANGES
  // -------------------------------------------------------------------------

  const persistData = useCallback(() => {
    const data: DatabaseSchema = {
      projects,
      teamMembers,
      importHistory,
      comments,
      customerNotes,
      snapshots,
      historicalRevenue,
      settings: {
        lastImport: new Date().toISOString(),
        version: DB_VERSION,
      },
    };
    saveToStorage(data, dataModeRef.current);
  }, [projects, teamMembers, importHistory, comments, customerNotes, snapshots, historicalRevenue]);

  // Auto-persist bei Änderungen (mit Debounce-Effekt durch useEffect dependency)
  useEffect(() => {
    if (!isLoading) {
      persistData();
    }
  }, [projects, teamMembers, importHistory, comments, customerNotes, historicalRevenue, isLoading, persistData]);

  // -------------------------------------------------------------------------
  // PROJECT CRUD
  // -------------------------------------------------------------------------

  const addProject = useCallback((projectData: Omit<Project, 'id'>): Project => {
    if (role === 'Team Lead') {
      console.warn('Viewer role cannot add projects');
      return { ...projectData, id: 'readonly' };
    }
    const newProject: Project = {
      ...projectData,
      id: generateId(projectData.department === 'teamx' ? 'tmx' : 'hub'),
    };

    setProjects(prev => [...prev, newProject]);
    return newProject;
  }, [role]);

  const updateProject = useCallback((id: string, updates: Partial<Project>): void => {
    if (role === 'Team Lead') {
      console.warn('Viewer role cannot update projects');
      return;
    }
    setProjects(prev =>
      prev.map(project =>
        project.id === id ? { ...project, ...updates } : project
      )
    );
  }, [role]);

  const deleteProject = useCallback((id: string): void => {
    if (role === 'Team Lead') {
      console.warn('Viewer role cannot delete projects');
      return;
    }
    setProjects(prev => prev.filter(project => project.id !== id));
  }, [role]);

  const getProjectById = useCallback(
    (id: string): Project | undefined => {
      return activeProjects.find(project => project.id === id);
    },
    [activeProjects]
  );

  // -------------------------------------------------------------------------
  // TEAM MEMBER OPERATIONS
  // -------------------------------------------------------------------------

  const addTeamMember = useCallback((memberData: Omit<TeamMember, 'id'>): TeamMember => {
    if (role === 'Team Lead') {
      console.warn('Viewer role cannot add team members');
      return { ...memberData, id: 'readonly' };
    }
    const newMember: TeamMember = {
      ...memberData,
      id: generateId('tm'),
    };

    setTeamMembers(prev => [...prev, newMember]);
    return newMember;
  }, [role]);

  const updateTeamMember = useCallback((id: string, updates: Partial<TeamMember>): void => {
    if (role === 'Team Lead') {
      console.warn('Viewer role cannot update team members');
      return;
    }
    setTeamMembers(prev =>
      prev.map(member =>
        member.id === id ? { ...member, ...updates } : member
      )
    );
  }, [role]);

  // -------------------------------------------------------------------------
  // IMPORT HISTORY
  // -------------------------------------------------------------------------

  const addImportEntry = useCallback((entryData: Omit<ImportHistoryEntry, 'id'>): void => {
    const newEntry: ImportHistoryEntry = {
      ...entryData,
      id: generateId('imp'),
    };

    setImportHistory(prev => [newEntry, ...prev]);
  }, []);

  // -------------------------------------------------------------------------
  // IMPORT PROJECTS (Excel Import)
  // -------------------------------------------------------------------------

  const importProjects = useCallback((
    newProjects: Project[],
    source: 'client-hub' | 'teamx',
    fileName: string,
    metadataYear?: string
  ): { added: number; updated: number; unchanged: number; total: number } => {
    if (role === 'Team Lead') {
      console.warn('Viewer role cannot import projects');
      return { added: 0, updated: 0, unchanged: newProjects.length, total: newProjects.length };
    }
    const snapshotId = metadataYear ? generateId('snap') : undefined;
    let added = 0;
    let updated = 0;
    let unchanged = 0;

    setProjects(prevProjects => {
      // Map für schnellen Zugriff per Jobnummer
      const projectMap = new Map(prevProjects.map(p => [p.jobnummer, p]));
      const changes: ImportHistoryEntry['changes'] = [];

      newProjects.forEach(newProject => {
        const existing = projectMap.get(newProject.jobnummer);

        if (!existing) {
          // Neues Projekt hinzufügen
          projectMap.set(newProject.jobnummer, {
            ...newProject,
            id: generateId(source === 'teamx' ? 'tmx' : 'hub'),
          });
          added++;
          changes.push({
            id: generateId('ch'),
            type: 'new',
            jobnummer: newProject.jobnummer,
            jobname: newProject.jobname,
          });
        } else {
          // Prüfe ob es echte Änderungen gibt
          const hasChanges = 
            existing.prognose !== newProject.prognose ||
            existing.status !== newProject.status ||
            existing.aufwand !== newProject.aufwand ||
            existing.angebot !== newProject.angebot;

          if (hasChanges) {
            // Update mit Merge (behalte ID, überschreibe Rest)
            projectMap.set(newProject.jobnummer, {
              ...existing,
              ...newProject,
              id: existing.id, // ID behalten!
            });
            updated++;

            // Dokumentiere die wichtigste Änderung
            if (existing.prognose !== newProject.prognose) {
              changes.push({
                id: generateId('ch'),
                type: 'updated',
                jobnummer: newProject.jobnummer,
                jobname: newProject.jobname,
                field: 'Prognose',
                oldValue: existing.prognose,
                newValue: newProject.prognose,
              });
            } else if (existing.status !== newProject.status) {
              changes.push({
                id: generateId('ch'),
                type: 'updated',
                jobnummer: newProject.jobnummer,
                jobname: newProject.jobname,
                field: 'Status',
                oldValue: existing.status,
                newValue: newProject.status,
              });
            }
          } else {
            unchanged++;
          }
        }
      });

      const nextProjects = Array.from(projectMap.values());

      if (snapshotId && metadataYear) {
        const snapshot: SnapshotEntry = {
          id: snapshotId,
          year: metadataYear,
          date: new Date().toISOString(),
          projects: nextProjects,
          source,
          fileName,
        };
        setSnapshots(prev => [snapshot, ...prev]);
      }

      // Import-History Eintrag erstellen
      if (changes.length > 0) {
        const historyEntry: Omit<ImportHistoryEntry, 'id'> = {
          date: new Date().toISOString(),
          user: 'System Import',
          source,
          fileName,
          year: metadataYear,
          snapshotId,
          changesCount: changes.length,
          changes,
        };
        
        // Asynchron hinzufügen um State-Konflikt zu vermeiden
        setTimeout(() => addImportEntry(historyEntry), 0);
      }

      return nextProjects;
    });

    console.log(`📊 Import complete: ${added} added, ${updated} updated, ${unchanged} unchanged`);

    return { added, updated, unchanged, total: newProjects.length };
  }, [addImportEntry, role]);

  // -------------------------------------------------------------------------
  // UTILITIES
  // -------------------------------------------------------------------------

  const refreshData = useCallback(async (): Promise<void> => {
    const data = await loadFromStorage(dataMode);
    if (data) {
      setProjects(data.projects ?? []);
      setTeamMembers(data.teamMembers ?? []);
      setImportHistory(data.importHistory ?? []);
      setComments(data.comments ?? {});
      setCustomerNotes(data.customerNotes ?? {});
      setSnapshots(data.snapshots ?? []);
      setHistoricalRevenue(data.historicalRevenue ?? []);
    }
  }, [dataMode]);

  const resetToMockData = useCallback((): void => {
    console.log('🔄 Resetting database to initial mock data...');
    setStoredDataMode('mock');
    setDataMode('mock');

    const initialData = createInitialDatabase();
    setProjects(initialData.projects);
    setTeamMembers(initialData.teamMembers);
    setImportHistory(initialData.importHistory);
    setComments(initialData.comments ?? {});
    setCustomerNotes(initialData.customerNotes ?? {});
    setSnapshots(initialData.snapshots ?? []);
    setHistoricalRevenue(initialData.historicalRevenue ?? []);
    saveToStorage(initialData, 'mock');
  }, []);

  const resetToEmptyData = useCallback((): void => {
    console.log('🧹 Clearing database (no mock data)...');
    setStoredDataMode('real');
    setDataMode('real');
    const empty = createEmptyDatabase();
    setProjects(empty.projects);
    setTeamMembers(empty.teamMembers);
    setImportHistory(empty.importHistory);
    setComments(empty.comments ?? {});
    setCustomerNotes(empty.customerNotes ?? {});
    setSnapshots(empty.snapshots ?? []);
    setHistoricalRevenue(empty.historicalRevenue ?? []);
    saveToStorage(empty, 'real');
  }, []);

  const switchDataMode = useCallback(async (mode: 'mock' | 'real') => {
    setStoredDataMode(mode);
    setDataMode(mode);
    dataModeRef.current = mode;
    setHistoryYearState(null);
    setHistorySnapshotIdState(null);

    const mockData = await loadFromStorage('mock');
    const realData = await loadFromStorage('real');

    if (mode === 'real' && !realData && mockData) {
      // Move current (likely real) data into real mode and re-seed mock.
      saveToStorage({ ...mockData, snapshots: mockData.snapshots ?? [] }, 'real');
      const initialData = createInitialDatabase();
      saveToStorage(initialData, 'mock');
    }

    if (mode === 'mock' && !mockData) {
      const initialData = createInitialDatabase();
      saveToStorage(initialData, 'mock');
    }

    await loadDataForMode(mode);
  }, [loadDataForMode]);

  const exportData = useCallback((): DatabaseSchema => {
    return {
      projects,
      teamMembers,
      importHistory,
      comments,
      customerNotes,
      snapshots,
      historicalRevenue,
      settings: {
        lastImport: new Date().toISOString(),
        version: DB_VERSION,
      },
    };
  }, [projects, teamMembers, importHistory, comments, customerNotes, snapshots, historicalRevenue]);

  const importData = useCallback((data: DatabaseSchema): void => {
    if (role === 'Team Lead') {
      console.warn('Viewer role cannot import data');
      return;
    }

    // Electron safeguard: backup current DB before overwriting via JSON import
    if (isElectron()) {
      const current = exportData();
      const stamp = new Date().toISOString().replace(/[:.]/g, '-');
      // Stored as separate file in the Electron data dir (does not affect active mode)
      saveData(`backup-${dataMode}-${stamp}`, current).catch((err) =>
        console.error('Failed to write pre-import backup:', err)
      );
    }

    setProjects(data.projects);
    setTeamMembers(data.teamMembers);
    setImportHistory(data.importHistory);
    setComments(data.comments ?? {});
    // customerNotes werden bewusst NICHT durch Import überschrieben
    setSnapshots(data.snapshots ?? []);
    setHistoricalRevenue(data.historicalRevenue ?? []);
    saveToStorage({ ...data, customerNotes }, dataMode);
  }, [role, dataMode, customerNotes, exportData]);

  // -------------------------------------------------------------------------
  // CONTEXT VALUE
  // -------------------------------------------------------------------------

  const normalizedGlobalSearch = useMemo(() => globalSearchQuery.trim().toLowerCase(), [globalSearchQuery]);

  const clearGlobalSearch = useCallback(() => {
    setGlobalSearchQuery('');
  }, []);

  const setHistoryYear = useCallback((year: string | null) => {
    setHistoryYearState(year);
    setHistorySnapshotIdState(null);
  }, []);

  const setHistorySnapshotId = useCallback((snapshotId: string | null) => {
    setHistorySnapshotIdState(snapshotId);
    if (snapshotId) {
      setHistoryYearState(null);
    }
  }, []);

  const importHistoricalRevenue = useCallback((rows: HistoricalRevenueRow[]): void => {
    if (role === 'Team Lead') {
      console.warn('Viewer role cannot import historical data');
      return;
    }
    setHistoricalRevenue(rows);
  }, [role]);

  const clearHistoryView = useCallback(() => {
    setHistoryYearState(null);
    setHistorySnapshotIdState(null);
  }, []);

  const derivedTeamMembers = useMemo(() => {
    const map = new Map<string, TeamMember>();
    activeProjects.forEach((project) => {
      const entries: Array<{ name: string; role: TeamMember['role'] }> = [];
      if (project.projektManager) entries.push({ name: project.projektManager, role: 'PM' });
      if (project.controller) entries.push({ name: project.controller, role: 'Controller' });

      entries.forEach(({ name, role }) => {
        const key = `${name}-${role}-${project.department}`;
        const existing = map.get(key);
        const initials = name
          .split(' ')
          .filter(Boolean)
          .map((part) => part[0])
          .join('')
          .slice(0, 2)
          .toUpperCase();
        if (existing) {
          existing.projectCount += 1;
          existing.totalRevenue += project.prognose;
        } else {
          map.set(key, {
            id: key,
            name,
            initials: initials || 'NA',
            role,
            projectCount: 1,
            totalRevenue: project.prognose,
            department: project.department,
          });
        }
      });
    });
    return Array.from(map.values()).sort((a, b) => b.totalRevenue - a.totalRevenue);
  }, [activeProjects]);

  const getFilteredProjects = useCallback(
    (viewFilter?: ViewFilter): Project[] => {
      const byView =
        !viewFilter || viewFilter === 'global'
          ? activeProjects
          : activeProjects.filter((p) => p.department === viewFilter);

      if (!normalizedGlobalSearch) return byView;

      return byView.filter((p) => {
        const haystack = [
          p.jobnummer,
          p.jobname,
          p.projektManager,
          p.controller,
          p.status,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();

        return haystack.includes(normalizedGlobalSearch);
      });
    },
    [activeProjects, normalizedGlobalSearch],
  );

  const getFilteredTeamMembers = useCallback(
    (viewFilter?: ViewFilter): TeamMember[] => {
      const baseTeamMembers = teamMembers.length > 0 ? teamMembers : derivedTeamMembers;
      const byView =
        !viewFilter || viewFilter === 'global'
          ? baseTeamMembers
          : baseTeamMembers.filter((m) => m.department === viewFilter);

      if (!normalizedGlobalSearch) return byView;

      return byView.filter((m) => {
        const haystack = [m.name, m.initials, m.role, m.department]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();

        return haystack.includes(normalizedGlobalSearch);
      });
    },
    [teamMembers, derivedTeamMembers, normalizedGlobalSearch],
  );

  const riskJobnummerSet = useMemo(() => {
    const risky = new Set<string>();
    const statusRank: Record<Project['status'], number> = {
      Sicher: 4,
      Wahrscheinlich: 3,
      Fraglich: 2,
      Kundenpotenzial: 1,
    };

    importHistory.forEach((entry) => {
      entry.changes.forEach((change) => {
        if (change.type !== 'updated') return;
        if (change.field === 'Prognose' && typeof change.oldValue === 'number' && typeof change.newValue === 'number') {
          const oldValue = change.oldValue;
          const delta = Math.abs(change.newValue - oldValue);
          if (oldValue > 0 && delta / oldValue > 0.2) {
            risky.add(change.jobnummer);
          }
        }
        if (change.field === 'Status' && typeof change.oldValue === 'string' && typeof change.newValue === 'string') {
          const oldStatus = change.oldValue as Project['status'];
          const newStatus = change.newValue as Project['status'];
          if (statusRank[newStatus] < statusRank[oldStatus]) {
            risky.add(change.jobnummer);
          }
        }
      });
    });

    return risky;
  }, [importHistory]);

  const isProjectRisky = useCallback(
    (jobnummer: string) => {
      return riskJobnummerSet.has(jobnummer);
    },
    [riskJobnummerSet],
  );

  const addComment = useCallback((projectId: string, text: string) => {
    if (role === 'Team Lead') {
      console.warn('Viewer role cannot add comments');
      return;
    }
    const trimmed = text.trim();
    if (!trimmed) return;
    const newComment: CommentEntry = {
      id: generateId('cmt'),
      text: trimmed,
      author: userName || 'Unbekannt',
      timestamp: new Date().toISOString(),
    };
    setComments((prev) => ({
      ...prev,
      [projectId]: [...(prev[projectId] ?? []), newComment],
    }));
  }, [role, userName]);

  const addCustomerNote = useCallback((customerName: string, text: string) => {
    if (role === 'Team Lead') {
      console.warn('Viewer role cannot add customer notes');
      return;
    }
    const trimmed = text.trim();
    if (!trimmed) return;
    const newNote: CustomerNote = {
      id: generateId('cn'),
      text: trimmed,
      author: userName || 'Unbekannt',
      timestamp: new Date().toISOString(),
    };
    setCustomerNotes((prev) => ({
      ...prev,
      [customerName]: [newNote, ...(prev[customerName] ?? [])],
    }));
  }, [role, userName]);

  const value: DataContextType = {
    // State
    projects,
    teamMembers,
    importHistory,
    isLoading,
    comments,
    dataMode,
    snapshots,
    historyYear,
    historySnapshotId,

    // Global Search
    globalSearchQuery,
    setGlobalSearchQuery,
    clearGlobalSearch,
    getFilteredProjects,
    getFilteredTeamMembers,
    isProjectRisky,

    // Comments
    addComment,

    // Customer Notes
    customerNotes,
    addCustomerNote,

    // Historical Revenue
    historicalRevenue,
    importHistoricalRevenue,

    // Project CRUD
    addProject,
    updateProject,
    deleteProject,
    getProjectById,

    // Team Members
    addTeamMember,
    updateTeamMember,

    // Import
    importProjects,
    addImportEntry,

    // Utilities
    refreshData,
    resetToMockData,
    resetToEmptyData,
    switchDataMode,
    setHistoryYear,
    setHistorySnapshotId,
    clearHistoryView,
    exportData,
    importData,
  };

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
};

// ============================================================================
// HOOK
// ============================================================================

export const useData = (): DataContextType => {
  const context = useContext(DataContext);
  if (context === undefined) {
    throw new Error('useData must be used within a DataProvider');
  }
  return context;
};

// ============================================================================
// UTILITY EXPORTS
// ============================================================================

export type { DatabaseSchema, DataContextType };