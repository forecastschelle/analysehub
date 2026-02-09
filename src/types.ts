import type { Project } from '@/data/mockData';

export type HistoricalComparison = {
  current: number;
  lastYear: number;
  target: number;
  deltaYoY: number;
};

export type RiskBoardItem = {
  project: Project;
  score: number;
  probability: number;
  reason: string;
};

export type RiskDistribution = {
  topOpportunities: RiskBoardItem[];
  topRisks: RiskBoardItem[];
};

export type ClientPerformanceItem = {
  clientName: string;
  totalRevenue: number;
  shareOfWallet: number;
  deltaPct: number;
  trend: 'Aufsteiger' | 'Absteiger' | 'Stabil';
};

export type CustomerNote = {
  id: string;
  text: string;
  author: string;
  timestamp: string;
};
