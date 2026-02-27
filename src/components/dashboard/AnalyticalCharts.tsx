import { useMemo } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { TrendingDown, TrendingUp, Info } from 'lucide-react';
import { formatCurrency } from '@/data/mockData';
import { getClientDeviations, getTopOpportunities, getTopRisks } from '@/utils/analyticsEngine';
import { useData } from '@/contexts/DataContext';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import type { Project } from '@/data/mockData';

const CURRENT_YEAR = new Date().getFullYear();
const PREVIOUS_YEAR = CURRENT_YEAR - 1;

interface AnalyticalChartsProps {
  projects: Project[];
}

export const AnalyticalCharts = ({ projects }: AnalyticalChartsProps) => {
  const { viewFilter } = useWorkspace();
  const { historicalRevenue } = useData();

  // Hub is the only source of historical revenue right now
  const hasHistoryAccess = viewFilter !== 'teamx';
  const isGlobalHubOnly = viewFilter === 'global';

  // For comparison we always use hub projects (teamx has no historical data yet)
  const comparisonProjects = isGlobalHubOnly
    ? projects.filter((p) => p.department === 'client-hub')
    : projects;

  // Real historical totals from imported data
  const prevYearTotal = useMemo(() => {
    if (!hasHistoryAccess || historicalRevenue.length === 0) return 0;
    return historicalRevenue
      .filter((r) => r.year === PREVIOUS_YEAR)
      .reduce((sum, r) => sum + r.total, 0);
  }, [historicalRevenue, hasHistoryAccess]);

  const hasRealHistory = hasHistoryAccess && historicalRevenue.length > 0 && prevYearTotal > 0;

  // Current totals derived from projects
  const currentTotal = useMemo(
    () => comparisonProjects.reduce((sum, p) => sum + p.prognose, 0),
    [comparisonProjects],
  );
  const actualsTotal = useMemo(
    () => comparisonProjects.reduce((sum, p) => sum + p.ausgangsrechnungen, 0),
    [comparisonProjects],
  );

  const deltaValue = hasRealHistory ? currentTotal - prevYearTotal : 0;
  const deltaPct = hasRealHistory && prevYearTotal > 0 ? deltaValue / prevYearTotal : 0;
  const deltaLabel = deltaValue >= 0 ? 'Wachstum' : 'Rückgang';
  const gapToActuals = currentTotal - actualsTotal;

  const { winners, losers } = getClientDeviations(comparisonProjects);
  const opportunities = getTopOpportunities(comparisonProjects);
  const risks = getTopRisks(comparisonProjects);

  const comparisonData = [
    { name: `Forecast ${CURRENT_YEAR}`, value: currentTotal },
    { name: `Actuals ${PREVIOUS_YEAR}`, value: prevYearTotal },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs uppercase text-muted-foreground">Forecast gesamt</p>
          <p className="text-lg font-semibold text-foreground">{formatCurrency(currentTotal)}</p>
          <p className="text-xs text-muted-foreground">Summe Prognose {CURRENT_YEAR}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs uppercase text-muted-foreground">YoY Veränderung</p>
          {hasRealHistory ? (
            <>
              <p className={`text-lg font-semibold ${deltaValue >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                {deltaValue >= 0 ? '▲' : '▼'} {Math.abs(deltaPct * 100).toFixed(0)}%
              </p>
              <p className="text-xs text-muted-foreground">{deltaLabel} ggü. {PREVIOUS_YEAR}</p>
            </>
          ) : (
            <>
              <p className="text-lg font-semibold text-muted-foreground">—</p>
              <p className="text-xs text-muted-foreground">
                {!hasHistoryAccess ? 'Keine Vorjahresdaten für team x' : 'Historische Daten importieren'}
              </p>
            </>
          )}
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs uppercase text-muted-foreground">Forecast vs. Fakturiert</p>
          <p className="text-lg font-semibold text-foreground">
            {gapToActuals >= 0 ? '+' : '−'} {formatCurrency(Math.abs(gapToActuals))}
          </p>
          <p className="text-xs text-muted-foreground">Forecast minus Ist-Werte {CURRENT_YEAR}</p>
        </div>
      </div>

      {/* Scope hints */}
      {!hasHistoryAccess && (
        <div className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/5 px-3 py-2 text-xs text-amber-700">
          <Info className="w-3.5 h-3.5 mt-0.5 shrink-0" />
          Für team x sind aktuell keine Vorjahresdaten verfügbar – YoY-Vergleich nicht möglich.
        </div>
      )}
      {hasHistoryAccess && isGlobalHubOnly && historicalRevenue.length > 0 && (
        <div className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/5 px-3 py-2 text-xs text-amber-700">
          <Info className="w-3.5 h-3.5 mt-0.5 shrink-0" />
          Im Global-Filter basieren Vorjahreswerte aktuell nur auf Client Hub Daten.
        </div>
      )}
      {hasHistoryAccess && historicalRevenue.length === 0 && (
        <div className="flex items-start gap-2 rounded-lg border border-border bg-muted/30 px-3 py-2 text-xs text-muted-foreground">
          <Info className="w-3.5 h-3.5 mt-0.5 shrink-0" />
          Noch keine historischen Umsatzdaten importiert. Importiere eine Vorjahres-Excel unter „Datenhistorie", um den YoY-Vergleich zu aktivieren.
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="rounded-xl border border-border bg-card p-6 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-semibold text-foreground">Forecast vs. Vorjahr-Actuals</h3>
              <p className="text-sm text-muted-foreground">
                {hasRealHistory
                  ? `${deltaValue >= 0 ? '▲' : '▼'} ${Math.abs(deltaPct * 100).toFixed(0)}% ggü. ${PREVIOUS_YEAR}`
                  : 'Importiere historische Daten für den Vergleich'}
              </p>
            </div>
          </div>
          {hasRealHistory ? (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={comparisonData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} tickFormatter={(value) => `${(value / 1000).toFixed(0)}k`} />
                <Tooltip
                  cursor={false}
                  contentStyle={{
                    backgroundColor: 'hsl(var(--popover))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '8px',
                    color: 'hsl(var(--popover-foreground))',
                  }}
                  formatter={(value: number) => [formatCurrency(value), '']}
                />
                <Bar dataKey="value" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex flex-col items-center justify-center h-64 gap-3 text-muted-foreground">
              <Info className="w-8 h-8 opacity-30" />
              <p className="text-sm">
                {!hasHistoryAccess
                  ? 'Keine Vorjahresdaten für team x verfügbar'
                  : 'Historische Daten importieren, um diesen Chart zu aktivieren'}
              </p>
            </div>
          )}
          <p className="mt-3 text-xs text-muted-foreground">
            {hasRealHistory
              ? `Forecast ${CURRENT_YEAR} (Prognose) vs. Actuals ${PREVIOUS_YEAR} (importierte Umsatzdaten).`
              : 'Actuals aus importierten Vorjahresdaten (Datenhistorie).'}
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-6">
          <h3 className="font-semibold text-foreground mb-3">Gewinner & Verlierer Kunden</h3>
          <div className="space-y-3">
            {winners.map((item) => (
              <div key={item.client} className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-emerald-600">
                  <TrendingUp className="w-4 h-4" />
                  <span className="text-sm">{item.client}</span>
                </div>
                <span className="text-sm font-medium text-emerald-600">
                  ▲ {(item.deltaPct * 100).toFixed(0)}%
                </span>
              </div>
            ))}
            {losers.map((item) => (
              <div key={item.client} className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-rose-600">
                  <TrendingDown className="w-4 h-4" />
                  <span className="text-sm">{item.client}</span>
                </div>
                <span className="text-sm font-medium text-rose-600">
                  ▼ {Math.abs(item.deltaPct * 100).toFixed(0)}%
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-6 lg:col-span-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 className="font-semibold text-foreground mb-3">Top 5 Chancen</h3>
              <div className="space-y-3">
                {opportunities.map((item) => (
                  <div key={item.id} className="flex items-start gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="text-sm text-foreground truncate">{item.jobname}</div>
                      <div className="text-xs text-muted-foreground">{item.reason}</div>
                    </div>
                    <span className="shrink-0 text-sm font-medium text-emerald-600 whitespace-nowrap">{formatCurrency(item.score)}</span>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <h3 className="font-semibold text-foreground mb-3">Top 5 Risiken</h3>
              <div className="space-y-3">
                {risks.map((item) => (
                  <div key={item.id} className="flex items-start gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="text-sm text-foreground truncate">{item.jobname}</div>
                      <div className="text-xs text-muted-foreground">{item.reason}</div>
                    </div>
                    <span className="shrink-0 text-sm font-medium text-rose-600 whitespace-nowrap">{formatCurrency(item.prognose)}</span>
                  </div>
                ))}
                {risks.length === 0 && (
                  <p className="text-sm text-muted-foreground">Keine kritischen Risiken gefunden.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
