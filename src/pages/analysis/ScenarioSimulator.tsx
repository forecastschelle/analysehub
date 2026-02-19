import { useMemo, useState } from "react";
import {
  CartesianGrid, Legend, Line, LineChart, Bar, BarChart,
  ResponsiveContainer, Tooltip as RechartsTooltip, XAxis, YAxis,
} from "recharts";
import { ArrowLeft, HelpCircle, History, Lightbulb, Sparkles } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useData } from "@/contexts/DataContext";
import { formatCurrency } from "@/data/mockData";
import {
  calculateSimulation, getClientName, getCustomerBillingPatterns,
  getHistoricalOverlayData,
  type CustomerBillingPattern,
  type ForecastWithHistoricalOverlay,
} from "@/utils/analyticsEngine";
import type { HistoricalRevenueRow } from "@/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

const ScenarioSimulator = () => {
  const { viewFilter } = useWorkspace();
  const { getFilteredProjects, historicalRevenue } = useData();
  const navigate = useNavigate();
  const [sentiment, setSentiment] = useState(0);
  const [delayMonths, setDelayMonths] = useState(0);
  const [winRateBoost, setWinRateBoost] = useState(0);
  const [scopeChangePct, setScopeChangePct] = useState(0);
  const [budgetCutPct, setBudgetCutPct] = useState(0);
  const [includeFraglich, setIncludeFraglich] = useState(true);
  const [selectedClient, setSelectedClient] = useState<string>("all");
  const [selectedProject, setSelectedProject] = useState<string>("all");
  const [mainTab, setMainTab] = useState<string>("simulation");
  const [historyClient, setHistoryClient] = useState<string>("");

  const projects = useMemo(() => getFilteredProjects(viewFilter), [getFilteredProjects, viewFilter]);
  const clientOptions = useMemo(
    () => Array.from(new Set(projects.map((p) => getClientName(p.jobname)).filter(Boolean))),
    [projects],
  );
  const projectOptions = useMemo(
    () =>
      projects
        .filter((p) => (selectedClient === "all" ? true : getClientName(p.jobname) === selectedClient))
        .map((p) => ({ id: p.id, name: p.jobname })),
    [projects, selectedClient],
  );

  const bridge = useMemo(
    () =>
      calculateSimulation(projects, {
        sentiment,
        delayMonths,
        winRateBoost,
        scopeChangePct,
        budgetCutPct,
        includeFraglich,
        filterClientId: selectedClient === "all" ? undefined : selectedClient,
        filterProjectId: selectedProject === "all" ? undefined : selectedProject,
      }),
    [budgetCutPct, delayMonths, includeFraglich, projects, scopeChangePct, selectedClient, selectedProject, sentiment, winRateBoost],
  );

  // Historical patterns — use imported data if available, otherwise mock
  const hasImportedHistory = historicalRevenue.length > 0;

  const importedPatterns = useMemo((): CustomerBillingPattern[] => {
    if (!hasImportedHistory) return [];
    const monthNames = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
    const grouped = new Map<string, HistoricalRevenueRow[]>();
    historicalRevenue.forEach(r => {
      const existing = grouped.get(r.customerName) ?? [];
      existing.push(r);
      grouped.set(r.customerName, existing);
    });
    return Array.from(grouped.entries()).map(([customerName, rows]) => {
      const years = [...new Set(rows.map(r => r.year))].sort();
      const yearlyData = rows.map(r => ({ year: r.year, monthly: r.monthly }));
      const avgMonthly = Array.from({ length: 12 }, (_, idx) => {
        const vals = yearlyData.map(yd => yd.monthly[idx]);
        return vals.reduce((s, v) => s + v, 0) / vals.length;
      });
      const totalAvg = avgMonthly.reduce((s, v) => s + v, 0);
      const normalizedDistribution = totalAvg > 0
        ? avgMonthly.map(v => v / totalAvg)
        : avgMonthly.map(() => 1 / 12);
      const peakMonth = avgMonthly.indexOf(Math.max(...avgMonthly));
      const peakPct = Math.round(normalizedDistribution[peakMonth] * 100);
      const h1Share = normalizedDistribution.slice(0, 6).reduce((s, v) => s + v, 0);
      let patternDescription: string;
      if (h1Share > 0.65) patternDescription = `H1-lastig, Peak in ${monthNames[peakMonth]} (${peakPct}%)`;
      else if (h1Share < 0.35) patternDescription = `H2-lastig, Peak in ${monthNames[peakMonth]} (${peakPct}%)`;
      else patternDescription = `Ausgeglichen, Peak in ${monthNames[peakMonth]} (${peakPct}%)`;
      return { customerName, normalizedDistribution, avgYearlyRevenue: totalAvg, years, yearlyData, peakMonth, patternDescription };
    });
  }, [historicalRevenue, hasImportedHistory]);

  const billingPatterns = useMemo(
    () => hasImportedHistory ? importedPatterns : getCustomerBillingPatterns(),
    [hasImportedHistory, importedPatterns],
  );

  const selectedHistoryPattern = useMemo(
    () => billingPatterns.find((p) => p.customerName === historyClient),
    [billingPatterns, historyClient],
  );

  const historyOverlayData = useMemo((): ForecastWithHistoricalOverlay[] => {
    if (!historyClient) return [];
    const clientProjects = projects.filter((p) => getClientName(p.jobname) === historyClient);
    const totalForecast = clientProjects.reduce((sum, p) => sum + p.prognose, 0);

    if (hasImportedHistory && selectedHistoryPattern) {
      const monthNames = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
      return monthNames.map((month, idx) => {
        const yearData: Record<number, number> = {};
        selectedHistoryPattern.yearlyData.forEach(yd => { yearData[yd.year] = yd.monthly[idx]; });
        // Pick up to 3 most recent years for display
        const allYears = Object.keys(yearData).map(Number).sort();
        const y1 = allYears[allYears.length - 3] ?? 0;
        const y2 = allYears[allYears.length - 2] ?? 0;
        const y3 = allYears[allYears.length - 1] ?? 0;
        return {
          month,
          forecast: totalForecast / 12,
          historicalAvg: selectedHistoryPattern.avgYearlyRevenue * selectedHistoryPattern.normalizedDistribution[idx],
          historicalScaled: totalForecast * selectedHistoryPattern.normalizedDistribution[idx],
          year2023: yearData[y1] ?? 0,
          year2024: yearData[y2] ?? 0,
          year2025: yearData[y3] ?? 0,
        };
      });
    }

    return getHistoricalOverlayData(historyClient, totalForecast);
  }, [historyClient, projects, hasImportedHistory, selectedHistoryPattern]);

  // Determine the 3 displayed year labels for the chart
  const overlayYearLabels = useMemo(() => {
    if (hasImportedHistory && selectedHistoryPattern) {
      const allYears = [...selectedHistoryPattern.years].sort();
      const y1 = allYears[allYears.length - 3];
      const y2 = allYears[allYears.length - 2];
      const y3 = allYears[allYears.length - 1];
      return { y1: y1 ?? 2023, y2: y2 ?? 2024, y3: y3 ?? 2025 };
    }
    return { y1: 2023, y2: 2024, y3: 2025 };
  }, [hasImportedHistory, selectedHistoryPattern]);

  // Set default history client
  useMemo(() => {
    if (!historyClient && billingPatterns.length > 0) {
      setHistoryClient(billingPatterns[0].customerName);
    }
  }, [billingPatterns, historyClient]);

  const delta = bridge.simulatedEnd - bridge.originalEnd;
  const tooltipFormatter = (value: number | string) => formatCurrency(Number(value));
  const axisFormatter = (value: number | string) => {
    const compact = new Intl.NumberFormat("de-DE", { notation: "compact", maximumFractionDigits: 1 }).format(Number(value));
    return `${compact} €`;
  };

  return (
    <div className="space-y-6 h-full">
      <div className="flex items-center gap-3">
        <Button variant="ghost" onClick={() => navigate("/dashboard")} className="gap-2">
          <ArrowLeft className="h-4 w-4" />
          Back to Dashboard
        </Button>
      </div>

      <Card className="border-blue-200/80 shadow-sm">
        <CardHeader className="border-b pb-3 mb-4 flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-100">
          <Lightbulb className="h-5 w-5 text-blue-600" />
          <CardTitle>Warum diese Simulation?</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-2">
          <p>
            Excel zeigt nur eine statische Zukunft. Dieser Simulator nutzt eine <span className="font-medium text-foreground">Monte-Carlo-ähnliche Methode</span>,
            um Volatilität zu testen.
          </p>
          <p>
            <span className="font-medium text-foreground">Best Case:</span> Was ist möglich, wenn alles perfekt läuft? (Potenzial für Investitionen)
          </p>
          <p>
            <span className="font-medium text-foreground">Worst Case:</span> Welcher Umsatz ist „Safe", selbst wenn der Markt einbricht? (Liquiditätsplanung)
          </p>
          <p>
            <span className="font-medium text-foreground">Historische Muster:</span> Wann hat ein Kunde typischerweise abgerechnet? Saisonalität und Financial-Year-Effekte erkennen.
          </p>
        </CardContent>
      </Card>

      {/* Main Tab Switcher */}
      <Tabs value={mainTab} onValueChange={setMainTab}>
        <TabsList className="grid grid-cols-2 w-fit">
          <TabsTrigger value="simulation" className="gap-2">
            <Sparkles className="h-4 w-4" />
            Szenario-Simulation
          </TabsTrigger>
          <TabsTrigger value="historical" className="gap-2">
            <History className="h-4 w-4" />
            Historische Muster
          </TabsTrigger>
        </TabsList>

        {/* ====== TAB: SIMULATION ====== */}
        <TabsContent value="simulation">
          <div className="grid grid-cols-1 lg:grid-cols-[380px_1fr] xl:grid-cols-[420px_1fr] gap-6">
            <Card className="border-border shadow-sm h-fit">
            <CardHeader className="border-b pb-3 mb-4 flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-100">
              <Sparkles className="h-5 w-5 text-violet-600" />
              <CardTitle>Predictive AI Simulator</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6 text-sm">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Fokus-Filter</span>
                  </div>
                  <Select
                    value={selectedClient}
                    onValueChange={(value) => {
                      setSelectedClient(value);
                      setSelectedProject("all");
                    }}
                  >
                    <SelectTrigger className="h-9 text-sm bg-white dark:bg-slate-950">
                      <SelectValue placeholder="Alle Projekte" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Alle Projekte</SelectItem>
                      {clientOptions.map((client) => (
                        <SelectItem key={client} value={client}>
                          {client}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Filter nach Projekt</span>
                  </div>
                  <Select value={selectedProject} onValueChange={setSelectedProject}>
                    <SelectTrigger className="h-9 text-sm bg-white dark:bg-slate-950">
                      <SelectValue placeholder="Alle Projekte" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Alle Projekte</SelectItem>
                      {projectOptions.map((project) => (
                        <SelectItem key={project.id} value={project.id}>
                          {project.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

              <Tabs defaultValue="market" className="space-y-4">
                <TabsList className="grid grid-cols-2 md:grid-cols-5 gap-2">
                  <TabsTrigger value="market">Markt</TabsTrigger>
                  <TabsTrigger value="timing">Timing</TabsTrigger>
                  <TabsTrigger value="wins">Win-Rate</TabsTrigger>
                  <TabsTrigger value="scope">Scope</TabsTrigger>
                  <TabsTrigger value="risk">Risiko</TabsTrigger>
                </TabsList>

                <TabsContent value="market" className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-muted-foreground">
                      Markt-Stimmung
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <button type="button" className="text-muted-foreground hover:text-foreground">
                            <HelpCircle className="h-4 w-4" />
                          </button>
                        </TooltipTrigger>
                        <TooltipContent className="text-xs max-w-xs">
                          Addiert/Subtrahiert Prozentpunkte zur Gewinn-Wahrscheinlichkeit aller offenen Deals. (+10% Stimmung macht aus einem 50% Deal einen 60% Deal).
                        </TooltipContent>
                      </Tooltip>
                    </span>
                    <Badge variant="outline">{sentiment > 0 ? `+${sentiment}%` : `${sentiment}%`}</Badge>
                  </div>
                  <Slider
                    min={-20}
                    max={20}
                    step={1}
                    value={[sentiment]}
                    onValueChange={(value) => setSentiment(value[0] ?? 0)}
                  />
                </TabsContent>

                <TabsContent value="timing" className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-muted-foreground">
                      Projekt-Verzögerung
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <button type="button" className="text-muted-foreground hover:text-foreground">
                            <HelpCircle className="h-4 w-4" />
                          </button>
                        </TooltipTrigger>
                        <TooltipContent className="text-xs max-w-xs">
                          Verschiebt das geplante Enddatum aller offenen Projekte pauschal nach hinten (Cashflow-Verschiebung).
                        </TooltipContent>
                      </Tooltip>
                    </span>
                    <Badge variant="outline">{delayMonths} Monate</Badge>
                  </div>
                  <Slider
                    min={0}
                    max={3}
                    step={1}
                    value={[delayMonths]}
                    onValueChange={(value) => setDelayMonths(value[0] ?? 0)}
                  />
                </TabsContent>

                <TabsContent value="wins" className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Win-Rate Fokus</span>
                    <Badge variant="outline">{winRateBoost > 0 ? `+${winRateBoost}%` : `${winRateBoost}%`}</Badge>
                  </div>
                  <Slider
                    min={0}
                    max={20}
                    step={1}
                    value={[winRateBoost]}
                    onValueChange={(value) => setWinRateBoost(value[0] ?? 0)}
                  />
                </TabsContent>

                <TabsContent value="scope" className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Scope / Change Requests</span>
                    <Badge variant="outline">{scopeChangePct > 0 ? `+${scopeChangePct}%` : `${scopeChangePct}%`}</Badge>
                  </div>
                  <Slider
                    min={-10}
                    max={20}
                    step={1}
                    value={[scopeChangePct]}
                    onValueChange={(value) => setScopeChangePct(value[0] ?? 0)}
                  />
                </TabsContent>

                <TabsContent value="risk" className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Budget-Kürzung / Churn-Risiko</span>
                    <Badge variant="outline">{budgetCutPct}%</Badge>
                  </div>
                  <Slider
                    min={0}
                    max={20}
                    step={1}
                    value={[budgetCutPct]}
                    onValueChange={(value) => setBudgetCutPct(value[0] ?? 0)}
                  />
                </TabsContent>
              </Tabs>

              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Include "Fraglich" Deals</span>
                <Switch checked={includeFraglich} onCheckedChange={setIncludeFraglich} />
              </div>
            </CardContent>
          </Card>

          <div className="space-y-6">
            <Card className="border-border shadow-sm">
              <CardContent className="py-6">
                <p className="text-sm text-muted-foreground">
                  Simulierte Delta:{" "}
                  <span className={`font-semibold ${delta >= 0 ? "text-emerald-600" : "text-rose-600"}`}>
                    {delta >= 0 ? "+" : "-"} {formatCurrency(Math.abs(delta))}
                  </span>{" "}
                  {sentiment !== 0 && (
                    <span>
                      wenn Markt-Stimmung {sentiment > 0 ? `+${sentiment}%` : `${sentiment}%`}
                    </span>
                  )}
                </p>
              </CardContent>
            </Card>

            <Card className="border-border shadow-sm">
              <CardContent className="p-6">
                <h3 className="font-semibold text-foreground mb-2">Cone of Uncertainty</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Kumulative Ansicht bis Jahresende inkl. Best/Worst Case und Baseline.
              </p>
                {selectedClient !== "all" && (
                  <Badge variant="outline" className="mb-3">
                    Simulation für: {selectedClient}
                  </Badge>
                )}
              {selectedProject !== "all" && (
                <Badge variant="outline" className="mb-3 ml-2">
                  Projekt: {projectOptions.find((p) => p.id === selectedProject)?.name ?? "Ausgewählt"}
                </Badge>
              )}
              <ResponsiveContainer width="100%" height={320}>
                <LineChart data={bridge.data} margin={{ left: 4, right: 4, top: 10 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
                      tickFormatter={axisFormatter}
                    />
                  <RechartsTooltip
                      cursor={false}
                      contentStyle={{
                        backgroundColor: "hsl(var(--popover))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "8px",
                        color: "hsl(var(--popover-foreground))",
                      }}
                      formatter={tooltipFormatter}
                    />
                  <Legend />
                  <Line type="monotone" dataKey="bestCase" stroke="hsl(142 70% 45%)" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="simulated" stroke="hsl(215 70% 55%)" strokeWidth={3} dot={false} />
                  <Line type="monotone" dataKey="worstCase" stroke="hsl(0 70% 55%)" strokeWidth={2} dot={false} />
                  <Line
                    type="monotone"
                    dataKey="original"
                    stroke="hsl(220 9% 55%)"
                    strokeWidth={2}
                    strokeDasharray="6 6"
                    dot={false}
                  />
                </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
          </div>
        </TabsContent>

        {/* ====== TAB: HISTORICAL PATTERNS ====== */}
        <TabsContent value="historical">
          <div className="grid grid-cols-1 lg:grid-cols-[380px_1fr] xl:grid-cols-[420px_1fr] gap-6">
            {/* Left: Customer selector + pattern info */}
            <div className="space-y-4">
              <Card className="border-border shadow-sm">
                <CardHeader className="border-b pb-3 mb-4 flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-100">
                  <History className="h-5 w-5 text-amber-600" />
                  <CardTitle>Historische Abrechnungsmuster</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4 text-sm">
                  <p className="text-muted-foreground">
                    Wähle einen Kunden, um sein typisches Abrechnungsmuster aus den Vorjahren zu sehen.
                    Die Verteilung wird auf den aktuellen Forecast skaliert.
                  </p>
                  <Select value={historyClient} onValueChange={setHistoryClient}>
                    <SelectTrigger className="h-9 text-sm bg-white dark:bg-slate-950">
                      <SelectValue placeholder="Kunde wählen..." />
                    </SelectTrigger>
                    <SelectContent>
                      {billingPatterns.map((p) => (
                        <SelectItem key={p.customerName} value={p.customerName}>
                          {p.customerName}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  {selectedHistoryPattern && (
                    <div className="space-y-3 pt-2">
                      <div className="rounded-lg bg-muted/30 p-3 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-muted-foreground">Muster</span>
                          <Badge variant="outline" className="text-xs">
                            {selectedHistoryPattern.patternDescription}
                          </Badge>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-muted-foreground">Durchschnitt/Jahr</span>
                          <span className="font-mono text-foreground">
                            {formatCurrency(selectedHistoryPattern.avgYearlyRevenue)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-muted-foreground">Datenbasis</span>
                          <span className="text-foreground">
                            {selectedHistoryPattern.years.join(", ")}
                          </span>
                        </div>
                      </div>

                      {/* Pattern mini bars */}
                      <div>
                        <p className="text-xs text-muted-foreground mb-2">Normalisierte Verteilung</p>
                        <div className="flex items-end gap-1 h-16">
                          {selectedHistoryPattern.normalizedDistribution.map((val, idx) => {
                            const maxVal = Math.max(...selectedHistoryPattern.normalizedDistribution);
                            const heightPct = maxVal > 0 ? (val / maxVal) * 100 : 0;
                            const isPeak = idx === selectedHistoryPattern.peakMonth;
                            return (
                              <Tooltip key={idx}>
                                <TooltipTrigger asChild>
                                  <div className="flex-1 flex flex-col items-center gap-0.5">
                                    <div
                                      className={cn(
                                        "w-full rounded-t-sm transition-all",
                                        isPeak ? "bg-amber-500" : "bg-primary/40"
                                      )}
                                      style={{ height: `${Math.max(2, heightPct)}%` }}
                                    />
                                    <span className="text-[9px] text-muted-foreground">
                                      {['J','F','M','A','M','J','J','A','S','O','N','D'][idx]}
                                    </span>
                                  </div>
                                </TooltipTrigger>
                                <TooltipContent className="text-xs">
                                  {['Jan','Feb','Mär','Apr','Mai','Jun','Jul','Aug','Sep','Okt','Nov','Dez'][idx]}: {Math.round(val * 100)}%
                                </TooltipContent>
                              </Tooltip>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Right: Charts */}
            <div className="space-y-6">
              {/* Historical Overlay Chart */}
              {historyClient && historyOverlayData.length > 0 && (
                <>
                  <Card className="border-border shadow-sm">
                    <CardContent className="p-6">
                      <h3 className="font-semibold text-foreground mb-1">
                        Historische Kurven – {historyClient}
                      </h3>
                      <p className="text-sm text-muted-foreground mb-4">
                        Jahresvergleich der tatsächlichen Abrechnungen ({overlayYearLabels.y1}–{overlayYearLabels.y3})
                      </p>
                      <ResponsiveContainer width="100%" height={280}>
                        <LineChart data={historyOverlayData} margin={{ left: 4, right: 4, top: 10 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                          <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} />
                          <YAxis axisLine={false} tickLine={false} tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} tickFormatter={axisFormatter} />
                          <RechartsTooltip
                            cursor={false}
                            contentStyle={{
                              backgroundColor: "hsl(var(--popover))",
                              border: "1px solid hsl(var(--border))",
                              borderRadius: "8px",
                              color: "hsl(var(--popover-foreground))",
                            }}
                            formatter={tooltipFormatter}
                          />
                          <Legend />
                          <Line type="monotone" dataKey="year2023" name={String(overlayYearLabels.y1)} stroke="hsl(220 9% 65%)" strokeWidth={1.5} strokeDasharray="4 4" dot={false} />
                          <Line type="monotone" dataKey="year2024" name={String(overlayYearLabels.y2)} stroke="hsl(215 70% 55%)" strokeWidth={1.5} strokeDasharray="4 4" dot={false} />
                          <Line type="monotone" dataKey="year2025" name={String(overlayYearLabels.y3)} stroke="hsl(142 70% 45%)" strokeWidth={2} dot={false} />
                        </LineChart>
                      </ResponsiveContainer>
                    </CardContent>
                  </Card>

                  <Card className="border-border shadow-sm">
                    <CardContent className="p-6">
                      <h3 className="font-semibold text-foreground mb-1">
                        Forecast vs. historisches Muster – {historyClient}
                      </h3>
                      <p className="text-sm text-muted-foreground mb-4">
                        Aktueller Forecast (gleichverteilt) vs. erwartete Verteilung basierend auf historischem Muster
                      </p>
                      <ResponsiveContainer width="100%" height={280}>
                        <BarChart data={historyOverlayData} margin={{ left: 4, right: 4, top: 10 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                          <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} />
                          <YAxis axisLine={false} tickLine={false} tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} tickFormatter={axisFormatter} />
                          <RechartsTooltip
                            cursor={false}
                            contentStyle={{
                              backgroundColor: "hsl(var(--popover))",
                              border: "1px solid hsl(var(--border))",
                              borderRadius: "8px",
                              color: "hsl(var(--popover-foreground))",
                            }}
                            formatter={tooltipFormatter}
                          />
                          <Legend />
                          <Bar dataKey="forecast" name="Forecast (gleichverteilt)" fill="hsl(215 70% 55%)" opacity={0.4} radius={[2, 2, 0, 0]} />
                          <Bar dataKey="historicalScaled" name="Histor. Muster (skaliert)" fill="hsl(142 70% 45%)" opacity={0.8} radius={[2, 2, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </CardContent>
                  </Card>
                </>
              )}

              {!historyClient && (
                <Card className="border-border shadow-sm">
                  <CardContent className="p-12 text-center">
                    <History className="w-12 h-12 mx-auto text-muted-foreground/30 mb-4" />
                    <p className="text-sm text-muted-foreground">Wähle einen Kunden um historische Abrechnungsmuster zu sehen.</p>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default ScenarioSimulator;
