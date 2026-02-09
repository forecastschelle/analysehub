import { useMemo, useState } from "react";
import { AlertTriangle, Lightbulb, TrendingUp } from "lucide-react";
import { useData } from "@/contexts/DataContext";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { analyzeRiskDistribution } from "@/utils/analyticsEngine";
import { formatCurrency } from "@/data/mockData";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const RiskRadar = () => {
  const { viewFilter } = useWorkspace();
  const { getFilteredProjects } = useData();
  const projects = useMemo(() => getFilteredProjects(viewFilter), [getFilteredProjects, viewFilter]);
  const { topOpportunities, topRisks } = analyzeRiskDistribution(projects);
  const [selectedProject, setSelectedProject] = useState<{
    title: string;
    project: typeof projects[number];
    subtitle?: string;
  } | null>(null);


  return (
    <div className="space-y-6">
      <Card className="border-border shadow-sm">
        <CardHeader className="border-b pb-3 mb-4 flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-100">
          <Lightbulb className="h-5 w-5 text-blue-600" />
          <CardTitle>Management Summary</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Chancen sind Projekte &gt; 70% Wahrscheinlichkeit. Risiken sind überfällige Projekte oder hohes Volumen mit &lt; 40% Chance.
          </p>
        </CardContent>
      </Card>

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
    </div>
  );
};

export default RiskRadar;
