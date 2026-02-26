import type { ViewFilter } from '@/contexts/WorkspaceContext';

export interface Project {
  id: string;
  jobnummer: string;
  jobname: string;
  starttermin: string;
  endtermin: string;
  projektManager: string;
  controller: string;
  status: 'Sicher' | 'Wahrscheinlich' | 'Fraglich' | 'Kundenpotenzial';
  prognose: number;
  angebot: number;
  aufwand: number;
  ausgangsrechnungen: number;
  department: 'client-hub' | 'teamx';
  monthly: {
    jan: number;
    feb: number;
    mar: number;
    apr: number;
    mai: number;
    jun: number;
    jul: number;
    aug: number;
    sep: number;
    okt: number;
    nov: number;
    dez: number;
  };
}

export interface TeamMember {
  id: string;
  name: string;
  initials: string;
  role: 'PM' | 'Controller';
  avatar?: string;
  projectCount: number;
  totalRevenue: number;
  department: 'client-hub' | 'teamx';
}

// Client Hub Team Members
export const clientHubTeamMembers: TeamMember[] = [
  { id: 'tm1', name: 'Simon S.', initials: 'SS', role: 'PM', projectCount: 8, totalRevenue: 485000, department: 'client-hub' },
  { id: 'tm2', name: 'Gregor M.', initials: 'GM', role: 'Controller', projectCount: 12, totalRevenue: 720000, department: 'client-hub' },
  { id: 'tm3', name: 'Anna K.', initials: 'AK', role: 'PM', projectCount: 6, totalRevenue: 320000, department: 'client-hub' },
  { id: 'tm4', name: 'Thomas W.', initials: 'TW', role: 'Controller', projectCount: 9, totalRevenue: 540000, department: 'client-hub' },
  { id: 'tm5', name: 'Lisa B.', initials: 'LB', role: 'PM', projectCount: 5, totalRevenue: 280000, department: 'client-hub' },
  { id: 'tm6', name: 'Michael R.', initials: 'MR', role: 'Controller', projectCount: 7, totalRevenue: 410000, department: 'client-hub' },
];

// Team x Team Members
export const teamXTeamMembers: TeamMember[] = [
  { id: 'tmx1', name: 'Sarah L.', initials: 'SL', role: 'PM', projectCount: 7, totalRevenue: 520000, department: 'teamx' },
  { id: 'tmx2', name: 'Mike T.', initials: 'MT', role: 'Controller', projectCount: 10, totalRevenue: 680000, department: 'teamx' },
  { id: 'tmx3', name: 'Julia F.', initials: 'JF', role: 'PM', projectCount: 5, totalRevenue: 290000, department: 'teamx' },
  { id: 'tmx4', name: 'Daniel H.', initials: 'DH', role: 'Controller', projectCount: 8, totalRevenue: 450000, department: 'teamx' },
  { id: 'tmx5', name: 'Nina P.', initials: 'NP', role: 'PM', projectCount: 6, totalRevenue: 340000, department: 'teamx' },
  { id: 'tmx6', name: 'Felix W.', initials: 'FW', role: 'Controller', projectCount: 9, totalRevenue: 580000, department: 'teamx' },
];

// All team members combined
export const teamMembers: TeamMember[] = [...clientHubTeamMembers, ...teamXTeamMembers];

// Client Hub Projects
export const clientHubProjects: Project[] = [
  {
    id: '1',
    jobnummer: '14-04-0012',
    jobname: 'BMW Markenkampagne 2026',
    starttermin: '2026-01-15',
    endtermin: '2026-12-31',
    projektManager: 'Simon S.',
    controller: 'Gregor M.',
    status: 'Sicher',
    prognose: 125000,
    angebot: 140000,
    aufwand: 95000,
    ausgangsrechnungen: 45000,
    department: 'client-hub',
    monthly: { jan: 8000, feb: 12000, mar: 15000, apr: 10000, mai: 8000, jun: 12000, jul: 10000, aug: 8000, sep: 12000, okt: 10000, nov: 12000, dez: 8000 }
  },
  {
    id: '2',
    jobnummer: '14-05-0099',
    jobname: 'Audi Q8 Launch Event',
    starttermin: '2026-02-01',
    endtermin: '2026-08-30',
    projektManager: 'Anna K.',
    controller: 'Thomas W.',
    status: 'Wahrscheinlich',
    prognose: 85000,
    angebot: 95000,
    aufwand: 62000,
    ausgangsrechnungen: 0,
    department: 'client-hub',
    monthly: { jan: 0, feb: 15000, mar: 18000, apr: 12000, mai: 15000, jun: 10000, jul: 8000, aug: 7000, sep: 0, okt: 0, nov: 0, dez: 0 }
  },
  {
    id: '3',
    jobnummer: '14-03-0234',
    jobname: 'Mercedes AMG Digital Experience',
    starttermin: '2026-01-01',
    endtermin: '2026-06-30',
    projektManager: 'Simon S.',
    controller: 'Gregor M.',
    status: 'Sicher',
    prognose: 210000,
    angebot: 230000,
    aufwand: 145000,
    ausgangsrechnungen: 120000,
    department: 'client-hub',
    monthly: { jan: 35000, feb: 40000, mar: 45000, apr: 35000, mai: 30000, jun: 25000, jul: 0, aug: 0, sep: 0, okt: 0, nov: 0, dez: 0 }
  },
  {
    id: '4',
    jobnummer: '14-06-0045',
    jobname: 'Porsche Taycan Content Hub',
    starttermin: '2026-03-01',
    endtermin: '2026-11-30',
    projektManager: 'Lisa B.',
    controller: 'Michael R.',
    status: 'Fraglich',
    prognose: 65000,
    angebot: 80000,
    aufwand: 48000,
    ausgangsrechnungen: 0,
    department: 'client-hub',
    monthly: { jan: 0, feb: 0, mar: 8000, apr: 10000, mai: 8000, jun: 7000, jul: 8000, aug: 7000, sep: 6000, okt: 6000, nov: 5000, dez: 0 }
  },
  {
    id: '5',
    jobnummer: '14-02-0188',
    jobname: 'Volkswagen ID.7 Social Media',
    starttermin: '2026-01-10',
    endtermin: '2026-12-31',
    projektManager: 'Anna K.',
    controller: 'Thomas W.',
    status: 'Sicher',
    prognose: 95000,
    angebot: 100000,
    aufwand: 72000,
    ausgangsrechnungen: 35000,
    department: 'client-hub',
    monthly: { jan: 7000, feb: 8000, mar: 9000, apr: 8000, mai: 7000, jun: 8000, jul: 8000, aug: 7000, sep: 8000, okt: 9000, nov: 8000, dez: 8000 }
  },
  {
    id: '6',
    jobnummer: '14-07-0067',
    jobname: 'MINI Cooper Lifestyle Kampagne',
    starttermin: '2026-04-01',
    endtermin: '2026-09-30',
    projektManager: 'Simon S.',
    controller: 'Michael R.',
    status: 'Wahrscheinlich',
    prognose: 48000,
    angebot: 55000,
    aufwand: 35000,
    ausgangsrechnungen: 0,
    department: 'client-hub',
    monthly: { jan: 0, feb: 0, mar: 0, apr: 10000, mai: 12000, jun: 8000, jul: 8000, aug: 6000, sep: 4000, okt: 0, nov: 0, dez: 0 }
  },
  {
    id: '7',
    jobnummer: '14-01-0321',
    jobname: 'Škoda Octavia Produktfilm',
    starttermin: '2026-02-15',
    endtermin: '2026-05-31',
    projektManager: 'Lisa B.',
    controller: 'Gregor M.',
    status: 'Sicher',
    prognose: 38000,
    angebot: 42000,
    aufwand: 28000,
    ausgangsrechnungen: 20000,
    department: 'client-hub',
    monthly: { jan: 0, feb: 8000, mar: 12000, apr: 10000, mai: 8000, jun: 0, jul: 0, aug: 0, sep: 0, okt: 0, nov: 0, dez: 0 }
  },
  {
    id: '8',
    jobnummer: '14-08-0023',
    jobname: 'SEAT Cupra Formentor Launch',
    starttermin: '2026-05-01',
    endtermin: '2026-10-31',
    projektManager: 'Anna K.',
    controller: 'Thomas W.',
    status: 'Kundenpotenzial',
    prognose: 72000,
    angebot: 85000,
    aufwand: 55000,
    ausgangsrechnungen: 0,
    department: 'client-hub',
    monthly: { jan: 0, feb: 0, mar: 0, apr: 0, mai: 15000, jun: 14000, jul: 12000, aug: 11000, sep: 10000, okt: 10000, nov: 0, dez: 0 }
  },
  {
    id: '9',
    jobnummer: '14-04-0156',
    jobname: 'Lamborghini Huracán Fotoshooting',
    starttermin: '2026-01-20',
    endtermin: '2026-03-15',
    projektManager: 'Simon S.',
    controller: 'Michael R.',
    status: 'Sicher',
    prognose: 55000,
    angebot: 58000,
    aufwand: 42000,
    ausgangsrechnungen: 55000,
    department: 'client-hub',
    monthly: { jan: 20000, feb: 25000, mar: 10000, apr: 0, mai: 0, jun: 0, jul: 0, aug: 0, sep: 0, okt: 0, nov: 0, dez: 0 }
  },
  {
    id: '10',
    jobnummer: '14-09-0078',
    jobname: 'Bentley Continental GT Broschüre',
    starttermin: '2026-06-01',
    endtermin: '2026-08-31',
    projektManager: 'Lisa B.',
    controller: 'Gregor M.',
    status: 'Wahrscheinlich',
    prognose: 32000,
    angebot: 38000,
    aufwand: 24000,
    ausgangsrechnungen: 0,
    department: 'client-hub',
    monthly: { jan: 0, feb: 0, mar: 0, apr: 0, mai: 0, jun: 12000, jul: 12000, aug: 8000, sep: 0, okt: 0, nov: 0, dez: 0 }
  },
];

// Team x Projects
export const teamXProjects: Project[] = [
  {
    id: 'tmx-1',
    jobnummer: 'TMX-001',
    jobname: 'Siemens Digitalisierung Strategie',
    starttermin: '2026-01-10',
    endtermin: '2026-11-30',
    projektManager: 'Sarah L.',
    controller: 'Mike T.',
    status: 'Sicher',
    prognose: 185000,
    angebot: 200000,
    aufwand: 130000,
    ausgangsrechnungen: 65000,
    department: 'teamx',
    monthly: { jan: 15000, feb: 18000, mar: 20000, apr: 16000, mai: 15000, jun: 18000, jul: 16000, aug: 14000, sep: 17000, okt: 18000, nov: 18000, dez: 0 }
  },
  {
    id: 'tmx-2',
    jobnummer: 'TMX-002',
    jobname: 'BASF Nachhaltigkeitsbericht',
    starttermin: '2026-02-01',
    endtermin: '2026-07-31',
    projektManager: 'Julia F.',
    controller: 'Daniel H.',
    status: 'Sicher',
    prognose: 92000,
    angebot: 105000,
    aufwand: 68000,
    ausgangsrechnungen: 40000,
    department: 'teamx',
    monthly: { jan: 0, feb: 15000, mar: 18000, apr: 20000, mai: 15000, jun: 14000, jul: 10000, aug: 0, sep: 0, okt: 0, nov: 0, dez: 0 }
  },
  {
    id: 'tmx-3',
    jobnummer: 'TMX-003',
    jobname: 'Deutsche Bahn UX Redesign',
    starttermin: '2026-03-01',
    endtermin: '2026-12-31',
    projektManager: 'Sarah L.',
    controller: 'Felix W.',
    status: 'Wahrscheinlich',
    prognose: 145000,
    angebot: 165000,
    aufwand: 98000,
    ausgangsrechnungen: 0,
    department: 'teamx',
    monthly: { jan: 0, feb: 0, mar: 12000, apr: 14000, mai: 15000, jun: 16000, jul: 14000, aug: 15000, sep: 16000, okt: 14000, nov: 15000, dez: 14000 }
  },
  {
    id: 'tmx-4',
    jobnummer: 'TMX-004',
    jobname: 'Lufthansa Employer Branding',
    starttermin: '2026-01-15',
    endtermin: '2026-06-30',
    projektManager: 'Nina P.',
    controller: 'Mike T.',
    status: 'Sicher',
    prognose: 78000,
    angebot: 85000,
    aufwand: 55000,
    ausgangsrechnungen: 35000,
    department: 'teamx',
    monthly: { jan: 12000, feb: 14000, mar: 15000, apr: 13000, jun: 12000, jul: 0, aug: 0, sep: 0, okt: 0, nov: 0, dez: 0, mai: 12000 }
  },
  {
    id: 'tmx-5',
    jobnummer: 'TMX-005',
    jobname: 'Bosch Smart Home Integration',
    starttermin: '2026-04-01',
    endtermin: '2026-10-31',
    projektManager: 'Julia F.',
    controller: 'Daniel H.',
    status: 'Fraglich',
    prognose: 62000,
    angebot: 75000,
    aufwand: 45000,
    ausgangsrechnungen: 0,
    department: 'teamx',
    monthly: { jan: 0, feb: 0, mar: 0, apr: 10000, mai: 12000, jun: 10000, jul: 8000, aug: 8000, sep: 7000, okt: 7000, nov: 0, dez: 0 }
  },
  {
    id: 'tmx-6',
    jobnummer: 'TMX-006',
    jobname: 'SAP Cloud Migration Support',
    starttermin: '2026-02-15',
    endtermin: '2026-09-30',
    projektManager: 'Sarah L.',
    controller: 'Felix W.',
    status: 'Wahrscheinlich',
    prognose: 118000,
    angebot: 130000,
    aufwand: 82000,
    ausgangsrechnungen: 25000,
    department: 'teamx',
    monthly: { jan: 0, feb: 14000, mar: 16000, apr: 15000, mai: 16000, jun: 15000, jul: 14000, aug: 14000, sep: 14000, okt: 0, nov: 0, dez: 0 }
  },
  {
    id: 'tmx-7',
    jobnummer: 'TMX-007',
    jobname: 'Henkel Brand Guidelines',
    starttermin: '2026-01-05',
    endtermin: '2026-04-30',
    projektManager: 'Nina P.',
    controller: 'Mike T.',
    status: 'Sicher',
    prognose: 45000,
    angebot: 52000,
    aufwand: 32000,
    ausgangsrechnungen: 45000,
    department: 'teamx',
    monthly: { jan: 12000, feb: 14000, mar: 12000, apr: 7000, mai: 0, jun: 0, jul: 0, aug: 0, sep: 0, okt: 0, nov: 0, dez: 0 }
  },
  {
    id: 'tmx-8',
    jobnummer: 'TMX-008',
    jobname: 'Adidas Retail Experience',
    starttermin: '2026-05-01',
    endtermin: '2026-11-30',
    projektManager: 'Julia F.',
    controller: 'Daniel H.',
    status: 'Kundenpotenzial',
    prognose: 88000,
    angebot: 100000,
    aufwand: 62000,
    ausgangsrechnungen: 0,
    department: 'teamx',
    monthly: { jan: 0, feb: 0, mar: 0, apr: 0, mai: 14000, jun: 15000, jul: 14000, aug: 15000, sep: 14000, okt: 8000, nov: 8000, dez: 0 }
  },
];

// All projects combined
export const projects: Project[] = [...clientHubProjects, ...teamXProjects];

export interface ImportChange {
  id: string;
  type: 'new' | 'updated' | 'deleted';
  jobnummer: string;
  jobname: string;
  field?: string;
  oldValue?: string | number;
  newValue?: string | number;
}

export interface ImportHistoryEntry {
  id: string;
  date: string;
  user: string;
  source: 'client-hub' | 'teamx';
  fileName: string;
  changesCount: number;
  changes: ImportChange[];
  year?: string;
  snapshotId?: string;
}

export const mockImportChanges: ImportChange[] = [
  { id: '1', type: 'updated', jobnummer: '14-04-0012', jobname: 'BMW Markenkampagne 2026', field: 'Prognose', oldValue: 120000, newValue: 125000 },
  { id: '2', type: 'updated', jobnummer: '14-05-0099', jobname: 'Audi Q8 Launch Event', field: 'Status', oldValue: 'Fraglich', newValue: 'Wahrscheinlich' },
  { id: '3', type: 'new', jobnummer: '14-10-0001', jobname: 'Rolls Royce Phantom Exclusive' },
  { id: '4', type: 'updated', jobnummer: '14-03-0234', jobname: 'Mercedes AMG Digital Experience', field: 'Aufwand', oldValue: 140000, newValue: 145000 },
];

export const importHistory: ImportHistoryEntry[] = [
  {
    id: 'imp-1',
    date: '2026-01-19T14:32:00',
    user: 'Peter M.',
    source: 'client-hub',
    fileName: 'ClientHub_Prognose_Jan2026.xlsx',
    changesCount: 4,
    changes: [
      { id: '1', type: 'updated', jobnummer: '14-04-0012', jobname: 'BMW Markenkampagne 2026', field: 'Prognose', oldValue: 120000, newValue: 125000 },
      { id: '2', type: 'updated', jobnummer: '14-05-0099', jobname: 'Audi Q8 Launch Event', field: 'Status', oldValue: 'Fraglich', newValue: 'Wahrscheinlich' },
      { id: '3', type: 'new', jobnummer: '14-10-0001', jobname: 'Rolls Royce Phantom Exclusive' },
      { id: '4', type: 'updated', jobnummer: '14-03-0234', jobname: 'Mercedes AMG Digital Experience', field: 'Aufwand', oldValue: 140000, newValue: 145000 },
    ],
  },
  {
    id: 'imp-2',
    date: '2026-01-15T10:15:00',
    user: 'Anna K.',
    source: 'teamx',
    fileName: 'TeamX_Export_KW03.xlsx',
    changesCount: 3,
    changes: [
      { id: '1', type: 'updated', jobnummer: 'TMX-003', jobname: 'Deutsche Bahn UX Redesign', field: 'Prognose', oldValue: 140000, newValue: 145000 },
      { id: '2', type: 'updated', jobnummer: 'TMX-005', jobname: 'Bosch Smart Home Integration', field: 'Status', oldValue: 'Wahrscheinlich', newValue: 'Fraglich' },
      { id: '3', type: 'new', jobnummer: 'TMX-008', jobname: 'Adidas Retail Experience' },
    ],
  },
  {
    id: 'imp-3',
    date: '2026-01-10T16:45:00',
    user: 'Simon S.',
    source: 'client-hub',
    fileName: 'ClientHub_Q1_Update.xlsx',
    changesCount: 6,
    changes: [
      { id: '1', type: 'updated', jobnummer: '14-06-0045', jobname: 'Porsche Taycan Content Hub', field: 'Angebot', oldValue: 75000, newValue: 80000 },
      { id: '2', type: 'updated', jobnummer: '14-02-0188', jobname: 'Volkswagen ID.7 Social Media', field: 'Prognose', oldValue: 90000, newValue: 95000 },
      { id: '3', type: 'updated', jobnummer: '14-07-0067', jobname: 'MINI Cooper Lifestyle Kampagne', field: 'Aufwand', oldValue: 32000, newValue: 35000 },
      { id: '4', type: 'deleted', jobnummer: '14-00-0999', jobname: 'Test Projekt' },
      { id: '5', type: 'new', jobnummer: '14-09-0078', jobname: 'Bentley Continental GT Broschüre' },
      { id: '6', type: 'updated', jobnummer: '14-01-0321', jobname: 'Škoda Octavia Produktfilm', field: 'Status', oldValue: 'Wahrscheinlich', newValue: 'Sicher' },
    ],
  },
  {
    id: 'imp-4',
    date: '2026-01-05T09:20:00',
    user: 'Sarah L.',
    source: 'teamx',
    fileName: 'TeamX_Jahresplanung_2026.xlsx',
    changesCount: 7,
    changes: [
      { id: '1', type: 'new', jobnummer: 'TMX-001', jobname: 'Siemens Digitalisierung Strategie' },
      { id: '2', type: 'new', jobnummer: 'TMX-002', jobname: 'BASF Nachhaltigkeitsbericht' },
      { id: '3', type: 'new', jobnummer: 'TMX-003', jobname: 'Deutsche Bahn UX Redesign' },
      { id: '4', type: 'new', jobnummer: 'TMX-004', jobname: 'Lufthansa Employer Branding' },
      { id: '5', type: 'new', jobnummer: 'TMX-005', jobname: 'Bosch Smart Home Integration' },
      { id: '6', type: 'new', jobnummer: 'TMX-006', jobname: 'SAP Cloud Migration Support' },
      { id: '7', type: 'new', jobnummer: 'TMX-007', jobname: 'Henkel Brand Guidelines' },
    ],
  },
  {
    id: 'imp-5',
    date: '2025-12-20T11:00:00',
    user: 'Peter M.',
    source: 'client-hub',
    fileName: 'ClientHub_Dezember_Final.xlsx',
    changesCount: 2,
    changes: [
      { id: '1', type: 'updated', jobnummer: '14-04-0156', jobname: 'Lamborghini Huracán Fotoshooting', field: 'Ausgangsrechnungen', oldValue: 40000, newValue: 55000 },
      { id: '2', type: 'updated', jobnummer: '14-08-0023', jobname: 'SEAT Cupra Formentor Launch', field: 'Endtermin', oldValue: '2026-09-30', newValue: '2026-10-31' },
    ],
  },
];

// Helper function to format currency in German style
export const formatCurrency = (value: number): string => {
  return new Intl.NumberFormat('de-DE', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
};

// Helper function to format date in German style
export const formatDate = (dateString: string): string => {
  const date = new Date(dateString);
  return new Intl.DateTimeFormat('de-DE', {
    month: 'short',
    year: '2-digit',
  }).format(date);
};

// Helper function to format date and time
export const formatDateTime = (dateString: string): string => {
  const date = new Date(dateString);
  return new Intl.DateTimeFormat('de-DE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
};

// Get projects by view filter
export const getProjectsByFilter = (filter: ViewFilter): Project[] => {
  if (filter === 'global') return projects;
  return filter === 'client-hub' ? clientHubProjects : teamXProjects;
};

// Get team members by view filter
export const getTeamMembersByFilter = (filter: ViewFilter): TeamMember[] => {
  if (filter === 'global') return teamMembers;
  return filter === 'client-hub' ? clientHubTeamMembers : teamXTeamMembers;
};

// Calculate totals for a specific filter
export const calculateTotals = (filter: ViewFilter = 'global') => {
  const filteredProjects = getProjectsByFilter(filter);
  
  const totalPrognose = filteredProjects.reduce((sum, p) => sum + p.prognose, 0);
  const totalAngebot = filteredProjects.reduce((sum, p) => sum + p.angebot, 0);
  const totalAufwand = filteredProjects.reduce((sum, p) => sum + p.aufwand, 0);
  const totalRechnungen = filteredProjects.reduce((sum, p) => sum + p.ausgangsrechnungen, 0);
  
  // Weighted pipeline (Sicher=100%, Wahrscheinlich=70%, Fraglich=30%, Kundenpotenzial=10%)
  const STATUS_WEIGHTS: Record<Project['status'], number> = {
    Sicher: 1, Wahrscheinlich: 0.7, Fraglich: 0.3, Kundenpotenzial: 0.1,
  };
  const weightedPipeline = filteredProjects.reduce((sum, p) => {
    return sum + (p.prognose * (STATUS_WEIGHTS[p.status] ?? 0.1));
  }, 0);

  return { totalPrognose, totalAngebot, totalAufwand, totalRechnungen, weightedPipeline };
};

// Monthly revenue aggregation for stacked chart (Hub vs TeamX)
export const getStackedMonthlyRevenue = (filter: ViewFilter = 'global') => {
  const months = ['jan', 'feb', 'mar', 'apr', 'mai', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dez'] as const;
  
  return months.map((month, index) => {
    const hubValue = clientHubProjects.reduce((sum, p) => sum + p.monthly[month], 0);
    const teamXValue = teamXProjects.reduce((sum, p) => sum + p.monthly[month], 0);
    
    if (filter === 'global') {
      return {
        name: month.charAt(0).toUpperCase() + month.slice(1),
        hub: hubValue,
        teamx: teamXValue,
        total: hubValue + teamXValue,
        index,
      };
    } else if (filter === 'client-hub') {
      return {
        name: month.charAt(0).toUpperCase() + month.slice(1),
        hub: hubValue,
        teamx: 0,
        total: hubValue,
        index,
      };
    } else {
      return {
        name: month.charAt(0).toUpperCase() + month.slice(1),
        hub: 0,
        teamx: teamXValue,
        total: teamXValue,
        index,
      };
    }
  });
};

// Controller revenue aggregation for a specific filter
export const getControllerRevenue = (filter: ViewFilter = 'global') => {
  const filteredProjects = getProjectsByFilter(filter);
  const controllerMap = new Map<string, { revenue: number; department: 'client-hub' | 'teamx' }>();
  
  filteredProjects.forEach(p => {
    const current = controllerMap.get(p.controller);
    if (current) {
      controllerMap.set(p.controller, { revenue: current.revenue + p.prognose, department: current.department });
    } else {
      controllerMap.set(p.controller, { revenue: p.prognose, department: p.department });
    }
  });
  
  return Array.from(controllerMap.entries())
    .map(([name, data]) => ({ name, revenue: data.revenue, department: data.department }))
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 6);
};

// --- Historical Revenue Data (Mock) ---

export interface HistoricalRevenueEntry {
  customerName: string;
  year: number;
  monthly: {
    jan: number; feb: number; mar: number; apr: number;
    mai: number; jun: number; jul: number; aug: number;
    sep: number; okt: number; nov: number; dez: number;
  };
}

export const historicalRevenueData: HistoricalRevenueEntry[] = [
  // BMW – Calendar Year FY, Q1/Q2 heavy
  { customerName: 'BMW', year: 2023, monthly: { jan: 18000, feb: 22000, mar: 28000, apr: 25000, mai: 20000, jun: 18000, jul: 12000, aug: 8000, sep: 15000, okt: 18000, nov: 14000, dez: 10000 } },
  { customerName: 'BMW', year: 2024, monthly: { jan: 20000, feb: 25000, mar: 30000, apr: 28000, mai: 22000, jun: 20000, jul: 14000, aug: 10000, sep: 16000, okt: 20000, nov: 16000, dez: 12000 } },
  { customerName: 'BMW', year: 2025, monthly: { jan: 22000, feb: 28000, mar: 32000, apr: 30000, mai: 24000, jun: 22000, jul: 15000, aug: 11000, sep: 18000, okt: 22000, nov: 18000, dez: 13000 } },
  // Mercedes – delayed billing, Q2/Q3 peak
  { customerName: 'Mercedes', year: 2023, monthly: { jan: 10000, feb: 15000, mar: 20000, apr: 35000, mai: 40000, jun: 45000, jul: 30000, aug: 25000, sep: 20000, okt: 15000, nov: 10000, dez: 8000 } },
  { customerName: 'Mercedes', year: 2024, monthly: { jan: 12000, feb: 18000, mar: 25000, apr: 38000, mai: 45000, jun: 48000, jul: 35000, aug: 28000, sep: 22000, okt: 18000, nov: 12000, dez: 10000 } },
  { customerName: 'Mercedes', year: 2025, monthly: { jan: 14000, feb: 20000, mar: 28000, apr: 42000, mai: 48000, jun: 50000, jul: 38000, aug: 30000, sep: 24000, okt: 20000, nov: 14000, dez: 12000 } },
  // Audi – FY April-March, Q3/Q4 heavy
  { customerName: 'Audi', year: 2023, monthly: { jan: 5000, feb: 8000, mar: 10000, apr: 12000, mai: 15000, jun: 14000, jul: 18000, aug: 20000, sep: 25000, okt: 22000, nov: 18000, dez: 15000 } },
  { customerName: 'Audi', year: 2024, monthly: { jan: 6000, feb: 9000, mar: 12000, apr: 14000, mai: 18000, jun: 16000, jul: 20000, aug: 24000, sep: 28000, okt: 25000, nov: 20000, dez: 18000 } },
  { customerName: 'Audi', year: 2025, monthly: { jan: 7000, feb: 10000, mar: 14000, apr: 16000, mai: 20000, jun: 18000, jul: 22000, aug: 26000, sep: 30000, okt: 28000, nov: 22000, dez: 20000 } },
  // Volkswagen – steady, slight Q4 peak
  { customerName: 'Volkswagen', year: 2023, monthly: { jan: 8000, feb: 8000, mar: 9000, apr: 8000, mai: 7000, jun: 8000, jul: 7000, aug: 6000, sep: 9000, okt: 10000, nov: 11000, dez: 12000 } },
  { customerName: 'Volkswagen', year: 2024, monthly: { jan: 9000, feb: 9000, mar: 10000, apr: 9000, mai: 8000, jun: 9000, jul: 8000, aug: 7000, sep: 10000, okt: 11000, nov: 12000, dez: 14000 } },
  { customerName: 'Volkswagen', year: 2025, monthly: { jan: 10000, feb: 10000, mar: 11000, apr: 10000, mai: 9000, jun: 10000, jul: 9000, aug: 8000, sep: 11000, okt: 12000, nov: 13000, dez: 15000 } },
  // Porsche – seasonal bursts around launches
  { customerName: 'Porsche', year: 2023, monthly: { jan: 0, feb: 0, mar: 5000, apr: 15000, mai: 25000, jun: 20000, jul: 10000, aug: 5000, sep: 0, okt: 0, nov: 5000, dez: 10000 } },
  { customerName: 'Porsche', year: 2024, monthly: { jan: 0, feb: 5000, mar: 8000, apr: 18000, mai: 28000, jun: 22000, jul: 12000, aug: 8000, sep: 5000, okt: 0, nov: 8000, dez: 12000 } },
  { customerName: 'Porsche', year: 2025, monthly: { jan: 0, feb: 3000, mar: 10000, apr: 20000, mai: 30000, jun: 25000, jul: 15000, aug: 10000, sep: 5000, okt: 3000, nov: 10000, dez: 15000 } },
  // Siemens – B2B, FY Oct-Sep
  { customerName: 'Siemens', year: 2023, monthly: { jan: 12000, feb: 14000, mar: 16000, apr: 15000, mai: 14000, jun: 16000, jul: 18000, aug: 20000, sep: 25000, okt: 30000, nov: 22000, dez: 15000 } },
  { customerName: 'Siemens', year: 2024, monthly: { jan: 14000, feb: 16000, mar: 18000, apr: 17000, mai: 16000, jun: 18000, jul: 20000, aug: 22000, sep: 28000, okt: 35000, nov: 25000, dez: 18000 } },
  { customerName: 'Siemens', year: 2025, monthly: { jan: 16000, feb: 18000, mar: 20000, apr: 19000, mai: 18000, jun: 20000, jul: 22000, aug: 25000, sep: 30000, okt: 38000, nov: 28000, dez: 20000 } },
  // Deutsche Bahn – public sector, year-end rush
  { customerName: 'Deutsche', year: 2023, monthly: { jan: 5000, feb: 5000, mar: 8000, apr: 8000, mai: 10000, jun: 10000, jul: 8000, aug: 5000, sep: 12000, okt: 15000, nov: 20000, dez: 30000 } },
  { customerName: 'Deutsche', year: 2024, monthly: { jan: 6000, feb: 6000, mar: 10000, apr: 10000, mai: 12000, jun: 12000, jul: 10000, aug: 8000, sep: 14000, okt: 18000, nov: 24000, dez: 35000 } },
  { customerName: 'Deutsche', year: 2025, monthly: { jan: 7000, feb: 7000, mar: 12000, apr: 12000, mai: 14000, jun: 14000, jul: 12000, aug: 10000, sep: 16000, okt: 20000, nov: 28000, dez: 40000 } },
  // BASF – steady, slight H1 emphasis
  { customerName: 'BASF', year: 2023, monthly: { jan: 10000, feb: 12000, mar: 15000, apr: 14000, mai: 12000, jun: 10000, jul: 8000, aug: 8000, sep: 10000, okt: 10000, nov: 8000, dez: 6000 } },
  { customerName: 'BASF', year: 2024, monthly: { jan: 12000, feb: 14000, mar: 18000, apr: 16000, mai: 14000, jun: 12000, jul: 10000, aug: 10000, sep: 12000, okt: 12000, nov: 10000, dez: 8000 } },
  { customerName: 'BASF', year: 2025, monthly: { jan: 14000, feb: 16000, mar: 20000, apr: 18000, mai: 16000, jun: 14000, jul: 12000, aug: 12000, sep: 14000, okt: 14000, nov: 12000, dez: 10000 } },
  // Lufthansa – seasonal campaigns, summer peak
  { customerName: 'Lufthansa', year: 2023, monthly: { jan: 5000, feb: 8000, mar: 12000, apr: 15000, mai: 18000, jun: 20000, jul: 18000, aug: 15000, sep: 10000, okt: 8000, nov: 5000, dez: 5000 } },
  { customerName: 'Lufthansa', year: 2024, monthly: { jan: 6000, feb: 10000, mar: 14000, apr: 18000, mai: 20000, jun: 24000, jul: 22000, aug: 18000, sep: 12000, okt: 10000, nov: 8000, dez: 6000 } },
  { customerName: 'Lufthansa', year: 2025, monthly: { jan: 8000, feb: 12000, mar: 16000, apr: 20000, mai: 24000, jun: 28000, jul: 25000, aug: 20000, sep: 14000, okt: 12000, nov: 10000, dez: 8000 } },
];

// --- FIX START (am Ende von src/data/mockData.ts) ---

// Wrapper function to fix the import error in Team.tsx
// @ts-ignore
export const getTeamMembersByDepartment = (department: any) => {
  // If department matches the ViewFilter type ('client-hub', 'teamx', 'global'), use existing logic
  if (department === 'client-hub' || department === 'teamx' || department === 'global') {
    return getTeamMembersByFilter(department);
  }
  // Fallback for default
  return teamMembers;
};
// --- FIX END ---
