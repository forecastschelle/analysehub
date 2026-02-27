import { useMemo, useState } from "react";
import { useData } from "@/contexts/DataContext";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { getClientName, getClientPerformance } from "@/utils/analyticsEngine";
import { formatCurrency } from "@/data/mockData";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { AlertTriangle } from "lucide-react";
import { AccountMatrix } from "@/components/analysis/AccountMatrix";

const CURRENT_YEAR = new Date().getFullYear();
const PREVIOUS_YEAR = CURRENT_YEAR - 1;

const ClientInsights = () => {
  const { viewFilter } = useWorkspace();
  const { getFilteredProjects, dataMode, historicalRevenue } = useData();
  const projects = useMemo(() => getFilteredProjects(viewFilter), [getFilteredProjects, viewFilter]);
  const hasHistoryAccess = viewFilter !== "teamx";
  const isGlobalHubOnly = viewFilter === "global";
  const comparisonProjects = useMemo(
    () => (isGlobalHubOnly ? projects.filter((project) => project.department === "client-hub") : projects),
    [isGlobalHubOnly, projects],
  );
  const hasRealHistoricalData = historicalRevenue.length > 0;
  const hasComparison = hasHistoryAccess && (dataMode === "mock" || hasRealHistoricalData);
  const clients = getClientPerformance(comparisonProjects);
  const totalRevenue = clients.reduce((sum, c) => sum + c.totalRevenue, 0);
  const churnAlerts = hasComparison
    ? clients.filter((client) => {
        const ref = client.deltaPct === -1 ? client.totalRevenue : client.totalRevenue / (1 + client.deltaPct);
        return client.totalRevenue < ref * 0.5;
      })
    : [];
  const [selectedClient, setSelectedClient] = useState<string | null>(null);
  const [showAllClients, setShowAllClients] = useState(false);
  const selectedProjects = useMemo(() => {
    if (!selectedClient) return [];
    return comparisonProjects
      .filter((project) => getClientName(project.jobname) === selectedClient)
      .sort((a, b) => b.prognose - a.prognose);
  }, [comparisonProjects, selectedClient]);
  const selectedTotal = selectedProjects.reduce((sum, p) => sum + p.prognose, 0);

  return (
    <div className="space-y-6">
      <Card className="border-border shadow-sm">
        <CardHeader className="border-b pb-3 mb-4 flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-100">
          <AlertTriangle className="h-5 w-5 text-amber-600" />
          <CardTitle>Churn Alert</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-rose-700">
          {hasComparison ? (
            <>
              {churnAlerts.length > 0 ? (
                <p>
                  Abwanderungsrisiko bei:{" "}
                  <span className="font-semibold text-rose-700">
                    {churnAlerts.map((c) => c.clientName).join(", ")}
                  </span>
                  . Forecast {CURRENT_YEAR} liegt &lt; 50% vom Vorjahr.
                </p>
              ) : (
                <p>Keine Kunden unter der 50%-Schwelle.</p>
              )}
              <p className="mt-2 text-xs text-rose-600/80">
                {hasRealHistoricalData ? `Hinweis: Vorjahreswerte aus importierten Daten.` : `Hinweis: Simulierter Vorjahreswert (Mock-Daten).`}
              </p>
            </>
          ) : (
            <p>Vorjahresvergleich ist für echte Daten aktuell nicht verfügbar.</p>
          )}
          {!hasHistoryAccess && (
            <p className="mt-2 text-xs text-amber-700">Für team x sind aktuell keine Vorjahresdaten verfügbar.</p>
          )}
          {hasHistoryAccess && isGlobalHubOnly && (
            <p className="mt-2 text-xs text-amber-700">Im Global-Filter basieren Vorjahreswerte aktuell nur auf Client Hub Daten.</p>
          )}
        </CardContent>
      </Card>

      <div className="rounded-xl border border-border bg-card p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-foreground">Kunden-Ranking</h3>
          <span className="text-xs text-muted-foreground">
            {hasComparison ? (hasRealHistoricalData ? `Historische Daten ${PREVIOUS_YEAR}` : "Simulierter Vorjahreswert") : "Kein Vorjahresvergleich"}
          </span>
        </div>
        <div className="w-full overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-muted-foreground border-b border-border">
                <th className="py-2">Kunde</th>
                <th className="py-2">Umsatz {PREVIOUS_YEAR} (Ref)</th>
                <th className="py-2">Forecast {CURRENT_YEAR}</th>
                <th className="py-2">Delta</th>
                <th className="py-2">Share of Wallet</th>
              </tr>
            </thead>
            <tbody>
              {(showAllClients ? clients : clients.slice(0, 10)).map((client) => {
                const ref = client.deltaPct === -1 ? client.totalRevenue : client.totalRevenue / (1 + client.deltaPct);
                return (
                  <tr
                    key={client.clientName}
                    className="border-b border-border/60 cursor-pointer hover:bg-muted/40"
                    onClick={() => setSelectedClient(client.clientName)}
                  >
                    <td className="py-2 text-foreground">{client.clientName}</td>
                    <td className="py-2 text-muted-foreground">
                      {hasComparison ? formatCurrency(ref) : "—"}
                    </td>
                    <td className="py-2 text-foreground font-medium">{formatCurrency(client.totalRevenue)}</td>
                    <td className={`py-2 ${hasComparison ? (client.deltaPct >= 0 ? "text-emerald-600" : "text-rose-600") : "text-muted-foreground"}`}>
                      {hasComparison ? `${client.deltaPct >= 0 ? "▲" : "▼"} ${(Math.abs(client.deltaPct) * 100).toFixed(0)}%` : "—"}
                    </td>
                    <td className="py-2 min-w-[160px]">
                      <div className="flex items-center gap-2">
                        <Progress value={(client.totalRevenue / totalRevenue) * 100} className="h-2" />
                        <span className="text-xs text-muted-foreground">
                          {(client.shareOfWallet * 100).toFixed(0)}%
                        </span>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {clients.length === 0 && (
                <tr>
                  <td className="py-3 text-sm text-muted-foreground" colSpan={5}>Keine Kunden verfügbar.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        {clients.length > 10 && (
          <div className="mt-3">
            <button
              type="button"
              onClick={() => setShowAllClients((prev) => !prev)}
              className="text-xs text-muted-foreground hover:text-foreground"
            >
              {showAllClients ? 'Weniger anzeigen' : 'Alle Kunden anzeigen'}
            </button>
          </div>
        )}
      </div>

      <AccountMatrix projects={projects} onClientSelect={setSelectedClient} />

      <Dialog open={!!selectedClient} onOpenChange={() => setSelectedClient(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{selectedClient}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 text-sm">
            <div className="rounded-md bg-muted/30 p-3 text-muted-foreground">
              <p>Projekte: <span className="text-foreground">{selectedProjects.length}</span></p>
              <p>Forecast gesamt: <span className="text-foreground">{formatCurrency(selectedTotal)}</span></p>
            </div>
            <div className="space-y-2">
              {selectedProjects.map((project) => (
                <div key={project.id} className="flex items-center justify-between border-b border-border pb-2">
                  <div className="min-w-0">
                    <p className="text-foreground truncate">{project.jobname}</p>
                    <p className="text-xs text-muted-foreground">{project.jobnummer}</p>
                  </div>
                  <span className="text-xs font-mono text-muted-foreground">{formatCurrency(project.prognose)}</span>
                </div>
              ))}
              {selectedProjects.length === 0 && (
                <p className="text-sm text-muted-foreground">Keine Projekte für diesen Kunden gefunden.</p>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ClientInsights;
