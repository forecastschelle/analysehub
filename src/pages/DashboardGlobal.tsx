import { useMemo, useState } from 'react';
import { Activity, CreditCard, ShieldAlert, TrendingUp, Users } from 'lucide-react';
import { KPICard } from '@/components/shared/KPICard';
import { RevenueChart } from '@/components/dashboard/RevenueChart';
import { AnalyticalCharts } from '@/components/dashboard/AnalyticalCharts';
import { ForecastFlow } from '@/components/analysis/ForecastFlow';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { useData } from '@/contexts/DataContext';
import { useAuth } from '@/contexts/AuthContext';
import { formatCurrency } from '@/data/mockData';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { calculateCustomerFulfillment } from '@/utils/analyticsEngine';
import { cn } from '@/lib/utils';

const DashboardGlobal = () => {
  const { viewFilter, viewLabel } = useWorkspace();
  const { getFilteredProjects } = useData();
  const { role } = useAuth();
  const projects = useMemo(() => getFilteredProjects(viewFilter), [getFilteredProjects, viewFilter]);
  const [selectedOwner, setSelectedOwner] = useState<{ type: 'manager' | 'controller'; name: string } | null>(null);
  const kpi = useMemo(() => {
    const totalForecast = projects.reduce((sum, project) => sum + project.prognose, 0);
    const totalBilled = projects.reduce((sum, project) => sum + project.ausgangsrechnungen, 0);
    const totalOffer = projects.reduce((sum, project) => sum + project.angebot, 0);
    const STATUS_WEIGHTS: Record<string, number> = {
      Sicher: 1, Wahrscheinlich: 0.7, Fraglich: 0.3, Kundenpotenzial: 0.1,
    };
    const weightedPipeline = projects.reduce((sum, project) => {
      return sum + project.prognose * (STATUS_WEIGHTS[project.status] ?? 0.1);
    }, 0);

    return {
      totalForecast,
      totalBilled,
      totalOffer,
      weightedPipeline,
      projectCount: projects.length,
    };
  }, [projects]);

  const monthlyData = useMemo(() => {
    const months = [
      { key: 'jan', label: 'Jan' },
      { key: 'feb', label: 'Feb' },
      { key: 'mar', label: 'Mar' },
      { key: 'apr', label: 'Apr' },
      { key: 'mai', label: 'Mai' },
      { key: 'jun', label: 'Jun' },
      { key: 'jul', label: 'Jul' },
      { key: 'aug', label: 'Aug' },
      { key: 'sep', label: 'Sep' },
      { key: 'okt', label: 'Okt' },
      { key: 'nov', label: 'Nov' },
      { key: 'dez', label: 'Dez' },
    ] as const;

    const projectMonthlyTotal = (project: (typeof projects)[number]) =>
      Object.values(project.monthly).reduce((sum, value) => sum + value, 0);

    const getFallbackMonthlyValue = (project: (typeof projects)[number], monthIndex: number) => {
      const start = new Date(project.starttermin);
      const end = new Date(project.endtermin);
      if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 0;
      const startIndex = start.getMonth();
      const endIndex = end.getMonth();
      if (monthIndex < startIndex || monthIndex > endIndex) return 0;
      const activeMonths = Math.max(1, endIndex - startIndex + 1);
      return project.prognose / activeMonths;
    };

    return months.map((month, index) => {
      const hub = projects
        .filter((project) => project.department === 'client-hub')
        .reduce((sum, project) => {
          const total = projectMonthlyTotal(project);
          const value = total > 0 ? project.monthly[month.key] : getFallbackMonthlyValue(project, index);
          return sum + value;
        }, 0);
      const teamx = projects
        .filter((project) => project.department === 'teamx')
        .reduce((sum, project) => {
          const total = projectMonthlyTotal(project);
          const value = total > 0 ? project.monthly[month.key] : getFallbackMonthlyValue(project, index);
          return sum + value;
        }, 0);
      return { name: month.label, hub, teamx, total: hub + teamx, index };
    });
  }, [projects]);

  const topControllers = useMemo(() => {
    const map = new Map<string, number>();
    projects.forEach((project) => {
      map.set(project.controller, (map.get(project.controller) ?? 0) + project.prognose);
    });
    return Array.from(map.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);
  }, [projects]);

  const topManagers = useMemo(() => {
    const map = new Map<string, number>();
    projects.forEach((project) => {
      map.set(project.projektManager, (map.get(project.projektManager) ?? 0) + project.prognose);
    });
    return Array.from(map.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);
  }, [projects]);

  const customerFulfillment = useMemo(() => calculateCustomerFulfillment(projects), [projects]);

  const ownerProjects = useMemo(() => {
    if (!selectedOwner) return [];
    return projects
      .filter((project) =>
        selectedOwner.type === 'manager'
          ? project.projektManager === selectedOwner.name
          : project.controller === selectedOwner.name
      )
      .sort((a, b) => b.prognose - a.prognose);
  }, [projects, selectedOwner]);

  return (
    <>
      <div className="space-y-8">
      <div className="flex flex-col gap-2 mb-6">
        <h2 className="text-lg font-semibold text-foreground">Dashboard Overview</h2>
        <p className="text-sm text-muted-foreground">Globaler Überblick und Analyse-Einstiege</p>
      </div>
        <div className="flex flex-col gap-6 mb-8">
          <div className="rounded-xl border border-border bg-card p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg font-semibold text-foreground">Globaler Überblick</h2>
                <p className="text-sm text-muted-foreground">Kernkennzahlen für {viewLabel}</p>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <KPICard
                title="Forecast gesamt"
                value={formatCurrency(kpi.totalForecast)}
                subtitle={`${kpi.projectCount} Projekte`}
                icon={<TrendingUp className="w-5 h-5" />}
                variant="primary"
              />
              <KPICard
                title="Fakturiert"
                value={formatCurrency(kpi.totalBilled)}
                subtitle="Ist-Werte"
                icon={<CreditCard className="w-5 h-5" />}
                variant="success"
              />
              <KPICard
                title="Pipeline (weighted)"
                value={formatCurrency(kpi.weightedPipeline)}
                subtitle="Status-gewichtet"
                icon={<Activity className="w-5 h-5" />}
                variant="warning"
              />
              <KPICard
                title="Angebotssumme"
                value={formatCurrency(kpi.totalOffer)}
                subtitle="Offene Volumina"
                icon={<ShieldAlert className="w-5 h-5" />}
              />
            </div>
          </div>
        </div>

        {/* Kundenerfüllungsgrad */}
        <div className="rounded-xl border border-border bg-card p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
                <Users className="w-5 h-5 text-primary" />
                Kundenerfüllungsgrad
              </h3>
              <p className="text-sm text-muted-foreground">Fakturiert vs. Angebot pro Kunde</p>
            </div>
          </div>
          <div className="space-y-3">
            {customerFulfillment.slice(0, 8).map((cf) => {
              const isLow = cf.fulfillmentPct < 30;
              const isMid = cf.fulfillmentPct >= 30 && cf.fulfillmentPct < 70;
              return (
                <div key={cf.customerName} className="flex items-center gap-4">
                  <div className="w-36 min-w-[9rem] truncate">
                    <span className="text-sm font-medium text-foreground">{cf.customerName}</span>
                    <span className="text-xs text-muted-foreground ml-1">({cf.projectCount})</span>
                  </div>
                  <div className="flex-1">
                    <Progress
                      value={cf.fulfillmentPct}
                      className={cn(
                        'h-2.5',
                        isLow && '[&>div]:bg-rose-500',
                        isMid && '[&>div]:bg-amber-500',
                        !isLow && !isMid && '[&>div]:bg-emerald-500'
                      )}
                    />
                  </div>
                  <div className="w-14 text-right">
                    <Badge
                      variant="outline"
                      className={cn(
                        'text-xs font-mono',
                        isLow && 'border-rose-500/50 text-rose-500',
                        isMid && 'border-amber-500/50 text-amber-500',
                        !isLow && !isMid && 'border-emerald-500/50 text-emerald-500'
                      )}
                    >
                      {Math.round(cf.fulfillmentPct)}%
                    </Badge>
                  </div>
                  <div className="w-40 text-right">
                    <span className="text-xs text-muted-foreground">
                      {formatCurrency(cf.totalFakturiert)} / {formatCurrency(cf.totalAngebot)}
                    </span>
                  </div>
                </div>
              );
            })}
            {customerFulfillment.length === 0 && (
              <p className="text-sm text-muted-foreground">Keine Kundendaten vorhanden.</p>
            )}
          </div>
        </div>

        <RevenueChart data={monthlyData} viewFilter={viewFilter} viewLabel={viewLabel} />

        <div>
          <div className="mb-4">
            <h3 className="text-lg font-semibold text-foreground">Strategic Insights</h3>
            <p className="text-sm text-muted-foreground">
              Insights, die Forecast, Ist-Werte und Kundenbewegungen in Kontext setzen.
            </p>
          </div>
          <AnalyticalCharts projects={projects} />
        </div>

        <div>
          <div className="mb-4">
            <h3 className="text-lg font-semibold text-foreground">Pipeline Velocity & Movement</h3>
            <p className="text-sm text-muted-foreground">
              Aufteilung des Gesamtvolumens nach Reifegrad und Status-Clustern.
            </p>
          </div>
          <ForecastFlow projects={projects} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {role === 'Global Admin' && (
            <div className="rounded-xl border border-border bg-card p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-semibold text-foreground">Top Projektmanager</h3>
                  <p className="text-xs text-muted-foreground">Nach Forecast-Volumen</p>
                </div>
              </div>
              <div className="space-y-2">
                {topManagers.map(([name, total], index) => (
                  <button
                    key={name}
                    type="button"
                    onClick={() => setSelectedOwner({ type: 'manager', name })}
                    className="flex w-full items-center justify-between text-sm rounded-md px-2 py-2 hover:bg-muted/60"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-muted text-xs text-muted-foreground">
                        {index + 1}
                      </span>
                      <span className="text-foreground truncate">{name}</span>
                    </div>
                    <span className="text-muted-foreground font-mono">{formatCurrency(total)}</span>
                  </button>
                ))}
                {topManagers.length === 0 && <p className="text-sm text-muted-foreground">Keine Daten verfügbar.</p>}
              </div>
            </div>
          )}

          {role === 'Global Admin' && (
            <div className="rounded-xl border border-border bg-card p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-semibold text-foreground">Top Controller</h3>
                  <p className="text-xs text-muted-foreground">Nach Forecast-Volumen</p>
                </div>
              </div>
              <div className="space-y-2">
                {topControllers.map(([name, total], index) => (
                  <button
                    key={name}
                    type="button"
                    onClick={() => setSelectedOwner({ type: 'controller', name })}
                    className="flex w-full items-center justify-between text-sm rounded-md px-2 py-2 hover:bg-muted/60"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-muted text-xs text-muted-foreground">
                        {index + 1}
                      </span>
                      <span className="text-foreground truncate">{name}</span>
                    </div>
                    <span className="text-muted-foreground font-mono">{formatCurrency(total)}</span>
                  </button>
                ))}
                {topControllers.length === 0 && <p className="text-sm text-muted-foreground">Keine Daten verfügbar.</p>}
              </div>
            </div>
          )}

          <div className="rounded-xl border border-border bg-card p-6">
            <h3 className="font-semibold text-foreground mb-4">Aktuelle Projekte</h3>
            <div className="space-y-3">
              {projects.slice(0, 6).map((project) => (
                <div key={project.id} className="flex items-start gap-3 text-sm border-b border-border pb-2 last:border-0 last:pb-0">
                  <div className="min-w-0 flex-1">
                    <p className="text-foreground truncate pr-1">{project.jobname}</p>
                    <p className="text-xs text-muted-foreground">{project.jobnummer}</p>
                  </div>
                  <div className="shrink-0 text-sm font-mono text-muted-foreground whitespace-nowrap">
                    {formatCurrency(project.prognose)}
                  </div>
                </div>
              ))}
              {projects.length === 0 && (
                <p className="text-sm text-muted-foreground">Keine Projekte verfügbar.</p>
              )}
            </div>
          </div>
        </div>

      </div>

      <Dialog open={!!selectedOwner} onOpenChange={() => setSelectedOwner(null)}>
        <DialogContent className="w-full sm:max-w-2xl max-h-[85vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle>
              {selectedOwner?.type === 'manager' ? 'Projektmanager' : 'Controller'}: {selectedOwner?.name}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-2 text-sm overflow-auto pr-1 flex-1 min-h-0">
            {ownerProjects.map((project) => (
              <div key={project.id} className="flex items-center justify-between border-b border-border pb-2">
                <div className="min-w-0">
                  <p className="text-foreground truncate">{project.jobname}</p>
                  <p className="text-xs text-muted-foreground">{project.jobnummer}</p>
                </div>
                <span className="text-xs font-mono text-muted-foreground">{formatCurrency(project.prognose)}</span>
              </div>
            ))}
            {ownerProjects.length === 0 && <p className="text-sm text-muted-foreground">Keine Projekte gefunden.</p>}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default DashboardGlobal;
