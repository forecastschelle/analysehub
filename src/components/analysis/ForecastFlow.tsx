import { useCallback, useMemo, useState } from 'react';
import { ResponsiveContainer, Sankey, Tooltip } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { calculatePipelineFlow, normalizeStatus, parseForecastValue } from '@/utils/probabilityGrouping';
import { formatCurrency, type Project } from '@/data/mockData';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

interface ForecastFlowProps {
  projects: Project[];
}

const nodeColorByName = (name: string) => {
  if (name === 'Kundenpotenzial') return '#3b82f6';
  if (name === 'Fraglich') return '#f43f5e';
  if (name === 'Wahrscheinlich') return '#f59e0b';
  if (name === 'Sicher') return '#10b981';
  return '#64748b';
};

const SankeyTooltip = ({ active, payload, totals, nodes }: any) => {
  if (!active || !payload || payload.length === 0) return null;
  const data = payload[0]?.payload;
  if (!data) return null;

  if (data.source != null && data.target != null) {
    const label = `${data.source?.name ?? ''} → ${data.target?.name ?? ''}`;
    const targetIndex = typeof data.target === 'number' ? data.target : undefined;
    const targetName =
      (targetIndex != null ? nodes?.[targetIndex]?.name : undefined) ??
      data.target?.name ??
      data?.payload?.target?.name;
    const total = totals?.get?.(targetName);
    const count =
      total?.count ??
      data.count ??
      data?.payload?.count ??
      data.target?.count ??
      data?.payload?.target?.count ??
      0;
    const value =
      Number(total?.volume ??
        data.actualValue ??
        data?.payload?.actualValue ??
        data.target?.actualVolume ??
        data?.payload?.target?.actualVolume ??
        data.value ??
        0) || 0;
    return (
      <div className="rounded-md border border-border bg-popover p-3 text-xs text-popover-foreground shadow-sm">
        <div className="font-medium">{label}</div>
        <div className="mt-1 text-muted-foreground">
          {count} Projekte · {formatCurrency(value)}
        </div>
      </div>
    );
  }

  const nodeIndex = typeof data.index === 'number' ? data.index : undefined;
  const nodeName = (nodeIndex != null ? nodes?.[nodeIndex]?.name : undefined) ?? data.name ?? data?.payload?.name;
  const total = totals?.get?.(nodeName);
  const nodeCount = total?.count ?? data.count ?? data?.payload?.count ?? 0;
  const nodeVolume =
    Number(
      total?.volume ??
        data.actualVolume ??
        data.volume ??
        data?.payload?.actualVolume ??
        data.value ??
        0,
    ) || 0;
  return (
    <div className="rounded-md border border-border bg-popover p-3 text-xs text-popover-foreground shadow-sm">
      <div className="font-medium">{data.name}</div>
      <div className="mt-1 text-muted-foreground">
        {nodeCount} Projekte · {formatCurrency(nodeVolume)}
      </div>
    </div>
  );
};

const CustomNode = (props: any) => {
  const { x, y, width, height, payload, onClick } = props;
  const fill = nodeColorByName(payload.name);
  return (
    <g onClick={() => onClick?.(payload)} style={{ cursor: 'pointer' }}>
      <rect x={x} y={y} width={width} height={height} fill={fill} stroke="#fff" strokeWidth={1} />
    </g>
  );
};

export const ForecastFlow = ({ projects }: ForecastFlowProps) => {
  const sankeyData = calculatePipelineFlow(projects);
  const [selectedBucket, setSelectedBucket] = useState<{ name: string; projects: Project[] } | null>(null);

  const bucketProjects = useMemo(() => {
    const map = new Map<string, Project[]>();
    projects.forEach((project) => {
      const key = normalizeStatus(String(project.status ?? ''));
      const existing = map.get(key) ?? [];
      existing.push(project);
      map.set(key, existing);
    });
    map.set('Gesamt-Pipeline', projects);
    return map;
  }, [projects]);

  const bucketTotals = useMemo(() => {
    const totals = new Map<string, { volume: number; count: number }>();
    const total = { volume: 0, count: 0 };
    projects.forEach((project) => {
      const key = normalizeStatus(String(project.status ?? ''));
      const current = totals.get(key) ?? { volume: 0, count: 0 };
      const value = parseForecastValue(project.prognose);
      current.volume += value;
      current.count += 1;
      totals.set(key, current);
      total.volume += value;
      total.count += 1;
    });
    totals.set('Gesamt-Pipeline', total);
    return totals;
  }, [projects]);

  const handleNodeClick = useCallback((payload: any) => {
    if (!payload?.name) return;
    const list = bucketProjects.get(payload.name) ?? [];
    setSelectedBucket({ name: payload.name, projects: list });
  }, [bucketProjects]);

  const summaryItems = useMemo(() => {
    const items = sankeyData.nodes
      .filter((node) => node.name !== 'Gesamt-Pipeline')
      .map((node) => ({
        name: node.name,
        volume: Number(bucketTotals.get(node.name)?.volume ?? 0),
        count: bucketTotals.get(node.name)?.count ?? 0,
        color: nodeColorByName(node.name),
      }))
      .sort((a, b) => b.volume - a.volume);
    return items;
  }, [sankeyData.nodes, bucketTotals]);

  return (
    <Card className="border-border shadow-sm">
      <CardHeader className="border-b pb-3 mb-4 flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-100">
        <CardTitle>Forecast Reifegrad</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-[260px]">
          <ResponsiveContainer width="100%" height="100%">
            <Sankey
              data={sankeyData}
              nodePadding={24}
              nodeWidth={14}
              margin={{ left: 24, right: 24, top: 8, bottom: 8 }}
              link={{ stroke: '#94a3b8', strokeOpacity: 0.45 }}
              node={<CustomNode onClick={handleNodeClick} />}
            >
              <Tooltip content={<SankeyTooltip totals={bucketTotals} nodes={sankeyData.nodes} />} />
            </Sankey>
          </ResponsiveContainer>
        </div>

        <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
          {summaryItems.map((item) => (
            <button
              key={item.name}
              type="button"
              onClick={() => handleNodeClick({ name: item.name })}
              className="flex items-center justify-between rounded-md border border-border bg-muted/20 px-3 py-2 text-left hover:bg-muted/40"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                <span className="font-medium text-foreground truncate">{item.name}</span>
              </div>
              <div className="text-right text-xs text-muted-foreground">
                <div className="font-semibold text-foreground">{formatCurrency(item.volume)}</div>
                <div>{item.count} Projekte</div>
              </div>
            </button>
          ))}
        </div>
      </CardContent>

      <Dialog open={!!selectedBucket} onOpenChange={() => setSelectedBucket(null)}>
        <DialogContent className="w-full sm:max-w-2xl max-h-[85vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle>{selectedBucket?.name}</DialogTitle>
          </DialogHeader>
          <div className="space-y-2 text-sm overflow-auto pr-1 flex-1 min-h-0">
            {selectedBucket?.projects.map((project) => (
              <div key={project.id} className="flex items-center justify-between border-b border-border pb-2">
                <div className="min-w-0">
                  <p className="text-foreground truncate">{project.jobname}</p>
                  <p className="text-xs text-muted-foreground">{project.jobnummer}</p>
                </div>
                <span className="text-xs font-mono text-muted-foreground">{formatCurrency(Number(project.prognose) || 0)}</span>
              </div>
            ))}
            {selectedBucket?.projects.length === 0 && (
              <p className="text-sm text-muted-foreground">Keine Projekte gefunden.</p>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </Card>
  );
};
