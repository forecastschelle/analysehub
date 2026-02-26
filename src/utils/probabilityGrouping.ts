import type { Project } from '@/data/mockData';

type SankeyNode = {
  name: string;
  count?: number;
  volume?: number;
  actualVolume?: number;
};

type SankeyLink = {
  source: number;
  target: number;
  value: number;
  count?: number;
  actualValue?: number;
};

type SankeyData = {
  nodes: SankeyNode[];
  links: SankeyLink[];
};

const STATUS_BUCKETS: Array<{ key: Project['status']; label: string }> = [
  { key: 'Kundenpotenzial', label: 'Kundenpotenzial' },
  { key: 'Fraglich', label: 'Fraglich' },
  { key: 'Wahrscheinlich', label: 'Wahrscheinlich' },
  { key: 'Sicher', label: 'Sicher' },
];

export const parseForecastValue = (value: unknown): number => {
  if (typeof value === 'number') return value;
  if (typeof value !== 'string') return 0;
  const cleaned = value
    .replace(/\s+/g, '')
    .replace(/€/g, '')
    .replace(/\./g, '')
    .replace(',', '.');
  const parsed = Number.parseFloat(cleaned);
  return Number.isFinite(parsed) ? parsed : 0;
};

export const normalizeStatus = (status: string): Project['status'] => {
  const normalized = status.toLowerCase();
  if (normalized.includes('potenzial') || normalized.includes('potential')) return 'Kundenpotenzial';
  if (normalized.includes('sicher')) return 'Sicher';
  if (normalized.includes('wahrscheinlich')) return 'Wahrscheinlich';
  if (normalized.includes('fraglich')) return 'Fraglich';
  return 'Fraglich';
};

export const calculatePipelineFlow = (projects: Project[]): SankeyData => {
  const totals = new Map<string, { volume: number; count: number }>();
  STATUS_BUCKETS.forEach((bucket) => totals.set(bucket.label, { volume: 0, count: 0 }));

  projects.forEach((project) => {
    const status = normalizeStatus(String(project.status ?? ''));
    const bucket = STATUS_BUCKETS.find((item) => item.key === status);
    if (!bucket) return;
    const current = totals.get(bucket.label);
    if (!current) return;
    const value = parseForecastValue(project.prognose);
    current.volume += value;
    current.count += 1;
  });

  const totalVolume = projects.reduce((sum, project) => sum + parseForecastValue(project.prognose), 0);
  const totalCount = projects.length;

  const minVisible = Math.max(totalVolume * 0.005, 1);
  const nodes: SankeyNode[] = [
    {
      name: 'Gesamt-Pipeline',
      volume: Math.max(totalVolume, minVisible),
      actualVolume: totalVolume,
      count: totalCount,
    },
  ];

  const links: SankeyLink[] = [];

  STATUS_BUCKETS.forEach((bucket) => {
    const values = totals.get(bucket.label);
    if (!values) return;
    const nodeIndex = nodes.length;
    nodes.push({
      name: bucket.label,
      volume: Math.max(values.volume, minVisible),
      actualVolume: values.volume,
      count: values.count,
    });
    links.push({
      source: 0,
      target: nodeIndex,
      value: Math.max(values.volume, minVisible),
      actualValue: values.volume,
      count: values.count,
    });
  });

  return { nodes, links };
};
