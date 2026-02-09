import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { TrendingDown, TrendingUp } from 'lucide-react';
import { formatCurrency } from '@/data/mockData';
import { calculateYoY, getClientDeviations, getTopOpportunities, getTopRisks } from '@/utils/analyticsEngine';
import { useData } from '@/contexts/DataContext';
import type { Project } from '@/data/mockData';

interface AnalyticalChartsProps {
  projects: Project[];
}

export const AnalyticalCharts = ({ projects }: AnalyticalChartsProps) => {
  const { dataMode } = useData();
  const hasComparison = dataMode === 'mock';
  const yoy = calculateYoY(projects);
  const { winners, losers } = getClientDeviations(projects);
  const opportunities = getTopOpportunities(projects);
  const risks = getTopRisks(projects);
  const deltaValue = yoy.currentTotal - yoy.previousTotal;
  const deltaLabel = deltaValue >= 0 ? 'Wachstum' : 'Rückgang';
  const gapToActuals = yoy.currentTotal - yoy.actualsTotal;

  const comparisonData = [
    {
      name: 'Forecast',
      value: yoy.currentTotal,
    },
    {
      name: 'Actuals',
      value: yoy.actualsTotal,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs uppercase text-muted-foreground">Forecast gesamt</p>
          <p className="text-lg font-semibold text-foreground">{formatCurrency(yoy.currentTotal)}</p>
          <p className="text-xs text-muted-foreground">Summe Prognose (aktuell)</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs uppercase text-muted-foreground">YoY Veränderung</p>
          {hasComparison ? (
            <>
              <p className={`text-lg font-semibold ${deltaValue >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                {deltaValue >= 0 ? '▲' : '▼'} {(yoy.deltaPct * 100).toFixed(0)}%
              </p>
              <p className="text-xs text-muted-foreground">{deltaLabel} ggü. Vorjahr</p>
            </>
          ) : (
            <>
              <p className="text-lg font-semibold text-muted-foreground">—</p>
              <p className="text-xs text-muted-foreground">Kein Vorjahresvergleich</p>
            </>
          )}
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs uppercase text-muted-foreground">Forecast vs. Actuals</p>
          <p className="text-lg font-semibold text-foreground">
            {gapToActuals >= 0 ? '+' : '−'} {formatCurrency(Math.abs(gapToActuals))}
          </p>
          <p className="text-xs text-muted-foreground">Lücke zwischen Prognose & Ist</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="rounded-xl border border-border bg-card p-6 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-semibold text-foreground">Forecast vs. Actuals</h3>
              <p className="text-sm text-muted-foreground">
                ▲ {(yoy.deltaPct * 100).toFixed(0)}% vs Vorjahr
              </p>
            </div>
          </div>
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
              <Bar dataKey="value" fill="hsl(215 16% 45%)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
          <p className="mt-3 text-xs text-muted-foreground">
            Balken zeigen die aggregierte Summe. Forecast = Prognosen, Actuals = Ist-Werte (Mock-Derivat).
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
              <div className="space-y-2">
                {opportunities.map((item) => (
                  <div key={item.id} className="flex items-center justify-between">
                    <div className="min-w-0">
                      <div className="text-sm text-foreground truncate">{item.jobname}</div>
                      <div className="text-xs text-muted-foreground">{item.reason}</div>
                    </div>
                    <span className="text-sm font-medium text-emerald-600">{formatCurrency(item.score)}</span>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <h3 className="font-semibold text-foreground mb-3">Top 5 Risiken</h3>
              <div className="space-y-2">
                {risks.map((item) => (
                  <div key={item.id} className="flex items-center justify-between">
                    <div className="min-w-0">
                      <div className="text-sm text-foreground truncate">{item.jobname}</div>
                      <div className="text-xs text-muted-foreground">{item.reason}</div>
                    </div>
                    <span className="text-sm font-medium text-rose-600">{formatCurrency(item.prognose)}</span>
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
