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

export interface HistoricalRevenueRow {
  customerName: string;
  year: number;
  monthly: number[];  // 12 values (index 0 = January)
  total: number;
  category?: string;  // last seen black category header (e.g. "MOVE")
  colorTag?: string;  // color of Gesamt cell if detected (green/orange/yellow/brown)
}
