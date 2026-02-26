import { useMemo, useState } from "react";
import { AlertTriangle, ChevronDown, FileWarning, Lightbulb, TrendingUp } from "lucide-react";
import { useData } from "@/contexts/DataContext";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { analyzeRiskDistribution, getOpenOfferAlerts, calculateCustomerFulfillment } from "@/utils/analyticsEngine";
import { formatCurrency } from "@/data/mockData";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { cn } from "@/lib/utils";

const RiskRadar = () => {
  const { viewFilter } = useWorkspace();
  const { getFilteredProjects } = useData();
  const projects = useMemo(() => getFilteredProjects(viewFilter), [getFilteredProjects, viewFilter]);
  const { topOpportunities, topRisks } = analyzeRiskDistribution(projects);
  const openOfferAlerts = useMemo(() => getOpenOfferAlerts(projects), [projects]);
  const customerFulfillment = useMemo(() => calculateCustomerFulfillment(projects), [projects]);
  const [selectedProject, setSelectedProject] = useState<{
    title: string;
    project: typeof projects[number];
    subtitle?: string;
  } | null>(null);
  const [selectedAlert, setSelectedAlert] = useState<{
    customerName: string;
    message: string;
  } | null>(null);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [alertsOpen, setAlertsOpen] = useState(true);

  return (
    <div className="space-y-6">
      <Collapsible open={summaryOpen} onOpenChange={setSummaryOpen}>
        <Card className="border-border shadow-sm">
          <CollapsibleTrigger asChild>
            <CardHeader className="border-b pb-3 flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-100 cursor-pointer hover:bg-muted/30 transition-colors">
              <Lightbulb className="h-5 w-5 text-blue-600" />
              <CardTitle>Management Summary</CardTitle>
              <ChevronDown className={cn("h-4 w-4 ml-auto text-muted-foreground transition-transform", summaryOpen && "rotate-180")} />
            </CardHeader>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <CardContent className="pt-4">
              <p className="text-sm text-muted-foreground">
                Chancen sind Projekte &gt; 70% Wahrscheinlichkeit. Risiken sind überfällige Projekte oder hohes Volumen mit &lt; 40% Chance.
                Offene Angebote zeigen Kunden mit hohem unausgeschöpftem Angebotspotenzial.
              </p>
            </CardContent>
          </CollapsibleContent>
        </Card>
      </Collapsible>

      {/* Offene Angebote Alert Section */}
      {openOfferAlerts.length > 0 && (
        <Collapsible open={alertsOpen} onOpenChange={setAlertsOpen}>
          <Card className="border-border shadow-sm border-amber-500/30">
            <CollapsibleTrigger asChild>
              <CardHeader className="border-b pb-3 flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-100 cursor-pointer hover:bg-muted/30 transition-colors">
                <FileWarning className="h-5 w-5 text-amber-600" />
                <CardTitle>Offene Angebote – Forecast vs. Fakturiert</CardTitle>
                <Badge variant="outline" className="ml-2 text-xs border-amber-500/50 text-amber-600">
                  {openOfferAlerts.length} {openOfferAlerts.length === 1 ? 'Warnung' : 'Warnungen'}
                </Badge>
                <ChevronDown className={cn("h-4 w-4 ml-auto text-muted-foreground transition-transform", alertsOpen && "rotate-180")} />
              </CardHeader>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <CardContent className="space-y-3 pt-4">
            {openOfferAlerts.map((alert) => {
              const cf = customerFulfillment.find((c) => c.customerName === alert.customerName);
              return (
                <Card
                  key={alert.customerName}
                  className={cn(
                    "border-border shadow-sm cursor-pointer transition-colors",
                    alert.level === 'critical'
                      ? "hover:border-rose-300/60 border-rose-200/40"
                      : "hover:border-amber-300/60"
                  )}
                  onClick={() => setSelectedAlert({
                    customerName: alert.customerName,
                    message: alert.message,
                  })}
                >
                  <CardContent className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-foreground">{alert.customerName}</p>
                        <p className={cn(
                          "text-sm mt-0.5",
                          alert.level === 'critical' ? "text-rose-600" : "text-amber-600"
                        )}>
                          {alert.message}
                        </p>
                      </div>
                      <Badge className={cn(
                        "border bg-transparent",
                        alert.level === 'critical'
                          ? "border-rose-200 text-rose-700"
                          : "border-amber-200 text-amber-700"
                      )}>
                        {alert.level === 'critical' ? 'Kritisch' : 'Hinweis'}
                      </Badge>
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span>Erfüllungsgrad</span>
                        <span>{Math.round(alert.fulfillmentPct)}% fakturiert</span>
                      </div>
                      <Progress
                        value={alert.fulfillmentPct}
                        className={cn(
                          'h-2',
                          alert.fulfillmentPct < 30 && '[&>div]:bg-rose-500',
                          alert.fulfillmentPct >= 30 && alert.fulfillmentPct < 70 && '[&>div]:bg-amber-500',
                          alert.fulfillmentPct >= 70 && '[&>div]:bg-emerald-500'
                        )}
                      />
                      {cf && (
                        <div className="flex items-center justify-between text-xs text-muted-foreground mt-1">
                          <span>Fakturiert: {formatCurrency(cf.totalFakturiert)}</span>
                          <span>Angebot: {formatCurrency(cf.totalAngebot)}</span>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
              </CardContent>
            </CollapsibleContent>
          </Card>
        </Collapsible>
      )}

      <div className="grid grid-cols-2 gap-6 max-lg:grid-cols-1">
        <Card className="border-border shadow-sm">
          <CardHeader className="border-b pb-3 mb-4 flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-100">
            <TrendingUp className="h-5 w-5 text-emerald-600" />
            <CardTitle>Top Opportunities</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {topOpportunities.map((item) => {
              const probabilityPct = Math.round(item.probability * 100);
              const isHot = probabilityPct >= 80;
              return (
                <Card
                  key={item.project.id}
                  className="border-border shadow-sm cursor-pointer hover:border-emerald-300/60 transition-colors"
                  onClick={() => setSelectedProject({
                    title: item.project.jobname,
                    project: item.project,
                    subtitle: `Chance · ${Math.round(item.probability * 100)}% Wahrscheinlichkeit`,
                  })}
                >
                  <CardContent className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-foreground">{item.project.jobname}</p>
                        <p className="text-lg font-semibold text-emerald-700">
                          Potenzial: {formatCurrency(item.project.prognose)}
                        </p>
                      </div>
                      {isHot && (
                        <Badge className="border border-emerald-200 text-emerald-700 bg-transparent">Hot Lead</Badge>
                      )}
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span>Wahrscheinlichkeit</span>
                        <span>{probabilityPct}%</span>
                      </div>
                      <Progress value={probabilityPct} className="h-2" />
                    </div>
                  </CardContent>
                </Card>
              );
            })}
            {topOpportunities.length === 0 && (
              <p className="text-sm text-muted-foreground">Keine starken Opportunities gefunden.</p>
            )}
          </CardContent>
        </Card>

        <Card className="border-border shadow-sm">
          <CardHeader className="border-b pb-3 mb-4 flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-100">
            <AlertTriangle className="h-5 w-5 text-amber-600" />
            <CardTitle>Critical Risks</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {topRisks.map((item) => (
              <Card
                key={item.project.id}
                className="border-border shadow-sm cursor-pointer hover:border-amber-300/60 transition-colors"
                onClick={() => setSelectedProject({
                  title: item.project.jobname,
                  project: item.project,
                  subtitle: `Risiko · ${item.reason}`,
                })}
              >
                <CardContent className="space-y-2 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-semibold text-foreground">{item.project.jobname}</p>
                    <Badge className="border border-amber-200 text-amber-700 bg-transparent">Kritisch</Badge>
                  </div>
                  <p className="text-base font-semibold text-foreground">
                    Gefährdeter Umsatz: {formatCurrency(item.project.prognose)}
                  </p>
                  <p className="text-sm text-rose-600">Grund: {item.reason}</p>
                </CardContent>
              </Card>
            ))}
            {topRisks.length === 0 && (
              <p className="text-sm text-muted-foreground">Aktuell keine kritischen Risiken.</p>
            )}
          </CardContent>
        </Card>
      </div>


      <Dialog open={!!selectedProject} onOpenChange={() => setSelectedProject(null)}>
        <DialogContent className="w-full sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{selectedProject?.title}</DialogTitle>
          </DialogHeader>
          {selectedProject && (
            <div className="space-y-2 text-sm">
              {selectedProject.subtitle && (
                <p className="text-xs text-muted-foreground">{selectedProject.subtitle}</p>
              )}
              <div className="rounded-md bg-muted/30 p-3 text-muted-foreground">
                <p>Jobnummer: <span className="text-foreground">{selectedProject.project.jobnummer}</span></p>
                <p>Status: <span className="text-foreground">{selectedProject.project.status}</span></p>
                <p>Prognose: <span className="text-foreground">{formatCurrency(selectedProject.project.prognose)}</span></p>
                <p>Projekt Manager: <span className="text-foreground">{selectedProject.project.projektManager}</span></p>
                <p>Controller: <span className="text-foreground">{selectedProject.project.controller}</span></p>
                <p>Zeitraum: <span className="text-foreground">{selectedProject.project.starttermin} – {selectedProject.project.endtermin}</span></p>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={!!selectedAlert} onOpenChange={() => setSelectedAlert(null)}>
        <DialogContent className="w-full sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Offenes Angebot – {selectedAlert?.customerName}</DialogTitle>
          </DialogHeader>
          {selectedAlert && (() => {
            const cf = customerFulfillment.find((c) => c.customerName === selectedAlert.customerName);
            if (!cf) return null;
            const customerProjects = projects.filter(
              (p) => p.jobname.toLowerCase().startsWith(selectedAlert.customerName.toLowerCase())
            );
            return (
              <div className="space-y-4 text-sm">
                <p className="text-muted-foreground">{selectedAlert.message}</p>
                <div className="rounded-md bg-muted/30 p-3 space-y-1 text-muted-foreground">
                  <p>Angebotssumme: <span className="text-foreground font-mono">{formatCurrency(cf.totalAngebot)}</span></p>
                  <p>Fakturiert: <span className="text-foreground font-mono">{formatCurrency(cf.totalFakturiert)}</span></p>
                  <p>Offen: <span className="text-foreground font-mono font-semibold">{formatCurrency(cf.openAmount)}</span></p>
                  <p>Erfüllungsgrad: <span className="text-foreground font-mono">{Math.round(cf.fulfillmentPct)}%</span></p>
                  <p>Prognose: <span className="text-foreground font-mono">{formatCurrency(cf.totalPrognose)}</span></p>
                </div>
                {customerProjects.length > 0 && (
                  <div>
                    <p className="text-xs font-medium text-muted-foreground mb-2">Projekte dieses Kunden:</p>
                    <div className="space-y-1.5">
                      {customerProjects.map((p) => (
                        <div key={p.id} className="flex items-center justify-between text-xs border-b border-border pb-1">
                          <span className="text-foreground truncate">{p.jobname}</span>
                          <span className="text-muted-foreground font-mono ml-2">
                            {formatCurrency(p.ausgangsrechnungen)} / {formatCurrency(p.angebot)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })()}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default RiskRadar;
