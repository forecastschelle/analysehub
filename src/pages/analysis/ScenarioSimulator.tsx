import { useEffect, useMemo, useState } from "react";
import {
  CartesianGrid, Legend, Line, LineChart, Bar, BarChart,
  ResponsiveContainer, Tooltip as RechartsTooltip, XAxis, YAxis,
} from "recharts";
import { ArrowLeft, Check, ChevronsUpDown, HelpCircle, History, Sparkles } from "lucide-react";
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
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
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
  const mainTab = "historical";
  const [historyClient, setHistoryClient] = useState<string>("all");
  const [historyClientPickerOpen, setHistoryClientPickerOpen] = useState(false);
  const monthLabels = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
  const [financialWindow, setFinancialWindow] = useState<"FY" | "H1" | "H2" | "Q1" | "Q2" | "Q3" | "Q4">("FY");
  const hasHistoricalReferenceData = viewFilter !== "teamx";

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
    const monthNames = monthLabels;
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
    () => {
      if (!hasHistoricalReferenceData) return [];
      return hasImportedHistory ? importedPatterns : getCustomerBillingPatterns();
    },
    [hasHistoricalReferenceData, hasImportedHistory, importedPatterns],
  );

  const currentForecastClients = useMemo(
    () => new Set(projects.map((project) => getClientName(project.jobname))),
    [projects],
  );

  const historicalOnlyClients = useMemo(
    () => billingPatterns
      .map((pattern) => pattern.customerName)
      .filter((client) => !currentForecastClients.has(client)),
    [billingPatterns, currentForecastClients],
  );

  const allHistoryPattern = useMemo(() => {
    if (billingPatterns.length === 0) return undefined;
    const monthNames = monthLabels;
    const totalAvgRevenue = billingPatterns.reduce((sum, pattern) => sum + pattern.avgYearlyRevenue, 0);
    const normalizedDistribution = Array.from({ length: 12 }, (_, idx) => {
      if (totalAvgRevenue <= 0) return 1 / 12;
      const weighted = billingPatterns.reduce(
        (sum, pattern) => sum + pattern.normalizedDistribution[idx] * pattern.avgYearlyRevenue,
        0,
      );
      return weighted / totalAvgRevenue;
    });
    const years = Array.from(new Set(billingPatterns.flatMap((pattern) => pattern.years))).sort();
    const yearlyData = years.map((year) => {
      const monthly = Array.from({ length: 12 }, (_, idx) =>
        billingPatterns.reduce((sum, pattern) => {
          const yearEntry = pattern.yearlyData.find((entry) => entry.year === year);
          return sum + (yearEntry?.monthly[idx] ?? 0);
        }, 0),
      );
      return { year, monthly };
    });
    const peakMonth = normalizedDistribution.indexOf(Math.max(...normalizedDistribution));
    const peakPct = Math.round(normalizedDistribution[peakMonth] * 100);
    const h1Share = normalizedDistribution.slice(0, 6).reduce((sum, value) => sum + value, 0);
    let patternDescription: string;
    if (h1Share > 0.65) patternDescription = `H1-lastig, Peak in ${monthNames[peakMonth]} (${peakPct}%)`;
    else if (h1Share < 0.35) patternDescription = `H2-lastig, Peak in ${monthNames[peakMonth]} (${peakPct}%)`;
    else patternDescription = `Ausgeglichen, Peak in ${monthNames[peakMonth]} (${peakPct}%)`;
    return {
      customerName: "all",
      normalizedDistribution,
      avgYearlyRevenue: totalAvgRevenue,
      years,
      yearlyData,
      peakMonth,
      patternDescription,
    };
  }, [billingPatterns]);

  const selectedHistoryPattern = useMemo(
    () => (historyClient === "all" ? allHistoryPattern : billingPatterns.find((p) => p.customerName === historyClient)),
    [allHistoryPattern, billingPatterns, historyClient],
  );

  const historyOverlayData = useMemo((): ForecastWithHistoricalOverlay[] => {
    if (!hasHistoricalReferenceData) return [];
    if (!historyClient) return [];
    const clientProjects = historyClient === "all"
      ? projects
      : projects.filter((p) => getClientName(p.jobname) === historyClient);
    const totalForecast = clientProjects.reduce((sum, p) => sum + p.prognose, 0);

    if (hasImportedHistory && selectedHistoryPattern) {
      const monthNames = monthLabels;
      return monthNames.map((month, idx) => {
        const yearData: Record<number, number> = {};
        selectedHistoryPattern.yearlyData.forEach(yd => { yearData[yd.year] = yd.monthly[idx]; });
        const recentYears = [...selectedHistoryPattern.years].sort().slice(-3);
        const y1 = recentYears[0];
        const y2 = recentYears[1];
        const y3 = recentYears[2];
        return {
          month,
          forecast: totalForecast / 12,
          historicalAvg: selectedHistoryPattern.avgYearlyRevenue * selectedHistoryPattern.normalizedDistribution[idx],
          historicalScaled: totalForecast * selectedHistoryPattern.normalizedDistribution[idx],
          year2023: y1 ? (yearData[y1] ?? 0) : 0,
          year2024: y2 ? (yearData[y2] ?? 0) : 0,
          year2025: y3 ? (yearData[y3] ?? 0) : 0,
        };
      });
    }

    if (historyClient === "all") {
      const customerForecast = new Map<string, number>();
      projects.forEach((project) => {
        const client = getClientName(project.jobname);
        customerForecast.set(client, (customerForecast.get(client) ?? 0) + project.prognose);
      });
      const overlays = billingPatterns.map((pattern) =>
        getHistoricalOverlayData(pattern.customerName, customerForecast.get(pattern.customerName) ?? 0),
      );
      const monthNames = monthLabels;
      return monthNames.map((month, idx) =>
        overlays.reduce(
          (acc, overlay) => {
            const row = overlay[idx];
            acc.forecast += row?.forecast ?? 0;
            acc.historicalAvg += row?.historicalAvg ?? 0;
            acc.historicalScaled += row?.historicalScaled ?? 0;
            acc.year2023 += row?.year2023 ?? 0;
            acc.year2024 += row?.year2024 ?? 0;
            acc.year2025 += row?.year2025 ?? 0;
            return acc;
          },
          {
            month,
            forecast: 0,
            historicalAvg: 0,
            historicalScaled: 0,
            year2023: 0,
            year2024: 0,
            year2025: 0,
          } as ForecastWithHistoricalOverlay,
        ),
      );
    }

    return getHistoricalOverlayData(historyClient, totalForecast);
  }, [hasHistoricalReferenceData, historyClient, projects, hasImportedHistory, selectedHistoryPattern, billingPatterns]);

  // Determine displayed historical year series (up to 3)
  const overlayYearSeries = useMemo(() => {
    if (hasImportedHistory && selectedHistoryPattern) {
      const recent = [...selectedHistoryPattern.years].sort().filter((year) => year >= 2024).slice(-3);
      return [
        recent[0] ? { key: "year2023", year: recent[0], color: "hsl(285 82% 60%)" } : null,
        recent[1] ? { key: "year2024", year: recent[1], color: "hsl(192 85% 45%)" } : null,
        recent[2] ? { key: "year2025", year: recent[2], color: "hsl(145 75% 42%)" } : null,
      ].filter(Boolean) as Array<{ key: "year2023" | "year2024" | "year2025"; year: number; color: string }>;
    }
    return [
      { key: "year2024", year: 2024, color: "hsl(192 85% 45%)" },
      { key: "year2025", year: 2025, color: "hsl(145 75% 42%)" },
    ];
  }, [hasImportedHistory, selectedHistoryPattern]);

  // Keep selection valid when filter set changes.
  useEffect(() => {
    if (!historyClient) {
      setHistoryClient("all");
      return;
    }
    if (historyClient !== "all" && !billingPatterns.some((pattern) => pattern.customerName === historyClient)) {
      setHistoryClient("all");
    }
  }, [billingPatterns, historyClient]);

  const delta = bridge.simulatedEnd - bridge.originalEnd;
  const tooltipFormatter = (value: number | string) => formatCurrency(Number(value));
  const axisFormatter = (value: number | string) => {
    const compact = new Intl.NumberFormat("de-DE", { notation: "compact", maximumFractionDigits: 1 }).format(Number(value));
    return `${compact} €`;
  };

  const windowMonthIndexes = useMemo(() => {
    if (financialWindow === "H1") return [0, 1, 2, 3, 4, 5];
    if (financialWindow === "H2") return [6, 7, 8, 9, 10, 11];
    if (financialWindow === "Q1") return [0, 1, 2];
    if (financialWindow === "Q2") return [3, 4, 5];
    if (financialWindow === "Q3") return [6, 7, 8];
    if (financialWindow === "Q4") return [9, 10, 11];
    return [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
  }, [financialWindow]);

  const visibleHistoryData = useMemo(
    () => historyOverlayData.filter((row) => windowMonthIndexes.includes(monthLabels.indexOf(row.month))),
    [historyOverlayData, monthLabels, windowMonthIndexes],
  );

  const historicalInsights = useMemo(() => {
    if (!visibleHistoryData.length || !selectedHistoryPattern) return null;
    const topMonths = selectedHistoryPattern.normalizedDistribution
      .map((share, idx) => ({ idx, share }))
      .filter((entry) => windowMonthIndexes.includes(entry.idx))
      .sort((a, b) => b.share - a.share)
      .slice(0, 3)
      .map((entry) => `${monthLabels[entry.idx]} (${Math.round(entry.share * 100)}%)`);
    const peakScaled = visibleHistoryData.reduce((best, row) =>
      row.historicalScaled > best.historicalScaled ? row : best,
    visibleHistoryData[0]);
    const strongestDelta = visibleHistoryData.reduce((best, row) => {
      const delta = row.historicalScaled - row.forecast;
      return Math.abs(delta) > Math.abs(best.delta) ? { month: row.month, delta } : best;
    }, { month: visibleHistoryData[0].month, delta: visibleHistoryData[0].historicalScaled - visibleHistoryData[0].forecast });
    return {
      topMonths,
      peakScaledMonth: peakScaled.month,
      peakScaledValue: peakScaled.historicalScaled,
      strongestDeltaMonth: strongestDelta.month,
      strongestDeltaValue: strongestDelta.delta,
    };
  }, [monthLabels, selectedHistoryPattern, visibleHistoryData, windowMonthIndexes]);

  const showMissingClientHint = useMemo(() => {
    if (historyClient === "all") return historicalOnlyClients.length > 0;
    return !currentForecastClients.has(historyClient);
  }, [currentForecastClients, historicalOnlyClients.length, historyClient]);

  return (
    <div className="space-y-6 h-full">
      <div className="flex items-center gap-3">
        <Button variant="ghost" onClick={() => navigate("/dashboard")} className="gap-2">
          <ArrowLeft className="h-4 w-4" />
          Back to Dashboard
        </Button>
      </div>

      {/* Main Tab Switcher */}
      <Tabs value={mainTab}>

        {/* ====== TAB: SIMULATION ====== */}
        <TabsContent value="simulation">
          <div className="grid grid-cols-1 lg:grid-cols-[380px_1fr] xl:grid-cols-[420px_1fr] gap-6">
            <Card className="border-border shadow-sm h-fit">
            <CardHeader className="border-b pb-3 mb-4 flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-100">
              <Sparkles className="h-5 w-5 text-violet-600" />
              <CardTitle>Parameter</CardTitle>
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
          <div className="grid grid-cols-1 lg:grid-cols-[420px_1fr] xl:grid-cols-[480px_1fr] gap-6">
            {/* Left: Customer selector + pattern info */}
            <div className="space-y-4">
              <Card className="border-border shadow-sm">
                <CardHeader className="border-b pb-3 mb-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-100">
                      <History className="h-5 w-5 text-amber-600" />
                      <CardTitle>Historische Abrechnungsmuster</CardTitle>
                    </div>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <button type="button" className="text-muted-foreground hover:text-foreground transition-colors">
                          <HelpCircle className="h-4 w-4" />
                        </button>
                      </TooltipTrigger>
                      <TooltipContent side="left" className="max-w-xs text-xs space-y-1.5 p-3">
                        <p>Vergleiche Vorjahres-Abrechnungsverläufe mit dem aktuellen Forecast.</p>
                        <p className="text-muted-foreground">Angebotsverläufe sind nicht in der Importdatei enthalten – der Vergleich basiert auf Abrechnungen.</p>
                        <p className="text-muted-foreground"><strong>Skaliertes Muster:</strong> historisches Monatsprofil auf den aktuellen Forecast hochgerechnet, damit das Timing vergleichbar bleibt.</p>
                      </TooltipContent>
                    </Tooltip>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">Wähle einen Kunden oder Alle, um Muster aus Vorjahren zu sehen.</p>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                  {!hasHistoricalReferenceData && (
                    <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-300">
                      Für team x keine Vorjahresdaten verfügbar – Muster nur für Client Hub.
                    </div>
                  )}
                  {hasHistoricalReferenceData && viewFilter === "global" && (
                    <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-300">
                      Im Global-Filter: Referenzwerte aktuell nur auf Client Hub Daten.
                    </div>
                  )}
                  {showMissingClientHint && (
                    <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-300 space-y-1">
                      {historyClient === "all" ? (
                        <>
                          <p className="font-medium">Hinweis: Historische Kunden ohne aktuellen Job gefunden.</p>
                          <p>
                            {historicalOnlyClients.length} Kunde(n) sind in der Historie vorhanden, aber aktuell nicht im Forecast.
                          </p>
                          <p className="opacity-90">
                            Beispiele: {historicalOnlyClients.slice(0, 4).join(", ")}
                            {historicalOnlyClients.length > 4 ? " ..." : ""}
                          </p>
                        </>
                      ) : (
                        <>
                          <p className="font-medium">Hinweis: Kein aktueller Forecast für diesen Kunden.</p>
                          <p>
                            Der Kunde ist historisch vorhanden, hat aktuell aber keine aktiven Jobs im Forecast.
                          </p>
                        </>
                      )}
                    </div>
                  )}
                  {/* Searchable customer picker (only for historical patterns) */}
                  <Popover open={historyClientPickerOpen} onOpenChange={setHistoryClientPickerOpen}>
                    <PopoverTrigger asChild>
                      <Button
                        type="button"
                        variant="outline"
                        role="combobox"
                        aria-expanded={historyClientPickerOpen}
                        disabled={!hasHistoricalReferenceData}
                        className={cn(
                          "h-11 w-full justify-between bg-white dark:bg-slate-950 font-normal text-sm",
                          !hasHistoricalReferenceData && "opacity-60"
                        )}
                      >
                        <span className="truncate">
                          {historyClient === "all" ? "Alle" : historyClient}
                        </span>
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent
                      align="start"
                      className="p-0 w-[--radix-popover-trigger-width]"
                    >
                      <Command>
                        <CommandInput placeholder="Kunde suchen…" />
                        <CommandList>
                          <CommandEmpty>Keine Kunden gefunden.</CommandEmpty>
                          <CommandGroup>
                            <CommandItem
                              value="Alle"
                              onSelect={() => {
                                setHistoryClient("all");
                                setHistoryClientPickerOpen(false);
                              }}
                            >
                              <Check className={cn("mr-2 h-4 w-4", historyClient === "all" ? "opacity-100" : "opacity-0")} />
                              Alle
                            </CommandItem>
                            {billingPatterns.map((p) => (
                              <CommandItem
                                key={p.customerName}
                                value={p.customerName}
                                onSelect={() => {
                                  setHistoryClient(p.customerName);
                                  setHistoryClientPickerOpen(false);
                                }}
                              >
                                <Check className={cn("mr-2 h-4 w-4", historyClient === p.customerName ? "opacity-100" : "opacity-0")} />
                                <span className="truncate">{p.customerName}</span>
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>

                  {selectedHistoryPattern && (
                    <div className="space-y-3 pt-2">
                      <div className="rounded-lg bg-muted/30 p-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-1.5 text-muted-foreground">
                            <span>Muster (skaliert)</span>
                            <Popover>
                              <PopoverTrigger asChild>
                                <button
                                  type="button"
                                  className="text-muted-foreground hover:text-foreground transition-colors"
                                  aria-label="Erklärung: skaliertes Muster"
                                >
                                  <HelpCircle className="h-3.5 w-3.5" />
                                </button>
                              </PopoverTrigger>
                              <PopoverContent className="max-w-sm text-xs space-y-2">
                                <p className="font-medium text-foreground">Was bedeutet „skaliert“?</p>
                                <p className="text-muted-foreground">
                                  Wir nehmen das historische Monatsprofil (z.B. „Dez = 20%“) und rechnen es auf die aktuelle
                                  Forecast-Summe hoch. So bleibt das <strong>Timing</strong> vergleichbar – auch wenn die Gesamtsumme heute anders ist.
                                </p>
                                <div className="rounded-md border border-border bg-muted/30 p-2 text-muted-foreground">
                                  Beispiel: Forecast 100.000 € · Dez 20% → erwartete Dez-Abrechnung ≈ 20.000 €
                                </div>
                              </PopoverContent>
                            </Popover>
                          </div>
                          <Badge variant="outline" className="text-xs">
                            {selectedHistoryPattern.patternDescription}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground leading-snug">
                          <strong>Skaliert</strong> = historisches Monatsprofil in Prozent, auf die aktuelle Forecast-Summe hochgerechnet (Timing wird vergleichbar).
                        </p>
                        <div className="flex items-center justify-between">
                          <span className="text-muted-foreground">Durchschnitt/Jahr</span>
                          <span className="font-mono text-foreground">
                            {formatCurrency(selectedHistoryPattern.avgYearlyRevenue)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-muted-foreground">Datenbasis</span>
                          <span className="text-foreground">
                            {selectedHistoryPattern.years.filter((year) => year >= 2024).join(", ") || "ab 2024"}
                          </span>
                        </div>
                      </div>

                      {historicalInsights && (
                        <div className="rounded-lg border border-border bg-background p-3 space-y-2">
                          <p className="text-xs font-medium text-foreground">Financial-Zeiten (historisch)</p>
                          <p className="text-xs text-muted-foreground">
                            Top-Monate: <span className="text-foreground">{historicalInsights.topMonths.join(" · ")}</span>
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Staerkster Muster-Monat: <span className="text-foreground">{historicalInsights.peakScaledMonth} ({formatCurrency(historicalInsights.peakScaledValue)})</span>
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Groesste Abweichung zu Forecast: <span className={historicalInsights.strongestDeltaValue >= 0 ? "text-emerald-600" : "text-rose-600"}>
                              {historicalInsights.strongestDeltaMonth} ({historicalInsights.strongestDeltaValue >= 0 ? "+" : "-"}{formatCurrency(Math.abs(historicalInsights.strongestDeltaValue))})
                            </span>
                          </p>
                        </div>
                      )}

                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Right: Charts */}
            <div className="space-y-6">
              {/* Historical Overlay Chart */}
              {hasHistoricalReferenceData && historyClient && visibleHistoryData.length > 0 && (
                <>
                  <Card className="border-border shadow-sm">
                    <CardContent className="p-6">
                      <h3 className="font-semibold text-foreground mb-1">
                        Historische Kurven – {historyClient === "all" ? "Alle" : historyClient}
                      </h3>
                      <p className="text-sm text-muted-foreground mb-4">
                        Jahresvergleich der tatsächlichen Abrechnungen mit aktuellem Forecast ({financialWindow})
                      </p>
                      <div className="mb-4 inline-flex items-center gap-1 rounded-lg border border-border bg-muted/30 p-1">
                        {(["FY", "H1", "H2", "Q1", "Q2", "Q3", "Q4"] as const).map((windowKey) => (
                          <button
                            key={windowKey}
                            type="button"
                            onClick={() => setFinancialWindow(windowKey)}
                            className={cn(
                              "rounded-md px-2 py-1 text-xs font-medium transition-colors",
                              financialWindow === windowKey
                                ? "bg-background text-foreground shadow-sm"
                                : "text-muted-foreground hover:text-foreground"
                            )}
                          >
                            {windowKey}
                          </button>
                        ))}
                      </div>
                      {historicalInsights && (
                        <div className="mb-4 flex flex-wrap items-center gap-2">
                          <Badge variant="outline" className="border-cyan-500/40 bg-cyan-500/10 text-cyan-700">
                            Peak historisch: {historicalInsights.peakScaledMonth}
                          </Badge>
                          <Badge variant="outline" className="border-violet-500/40 bg-violet-500/10 text-violet-700">
                            Top-Monate: {historicalInsights.topMonths.join(", ")}
                          </Badge>
                        </div>
                      )}
                      <ResponsiveContainer width="100%" height={280}>
                        <LineChart data={visibleHistoryData} margin={{ left: 4, right: 4, top: 10 }}>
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
                          {overlayYearSeries.map((series) => (
                            <Line
                              key={series.key}
                              type="monotone"
                              dataKey={series.key}
                              name={String(series.year)}
                              stroke={series.color}
                              strokeWidth={1.5}
                              strokeDasharray="4 4"
                              dot={false}
                            />
                          ))}
                          <Line type="monotone" dataKey="forecast" name="Forecast (aktuell)" stroke="hsl(210 90% 45%)" strokeWidth={2.8} dot={false} />
                          <Line type="monotone" dataKey="historicalScaled" name="Histor. Muster (skaliert)" stroke="hsl(25 95% 52%)" strokeWidth={2.8} dot={false} />
                        </LineChart>
                      </ResponsiveContainer>
                    </CardContent>
                  </Card>

                  <Card className="border-border shadow-sm">
                    <CardContent className="p-6">
                      <h3 className="font-semibold text-foreground mb-1">
                        Forecast vs. historisches Muster – {historyClient === "all" ? "Alle" : historyClient}
                      </h3>
                      <p className="text-sm text-muted-foreground mb-4">
                        Aktueller Forecast (gleichverteilt) vs. erwartete Verteilung basierend auf historischem Muster ({financialWindow})
                      </p>
                      <ResponsiveContainer width="100%" height={280}>
                        <BarChart data={visibleHistoryData} margin={{ left: 4, right: 4, top: 10 }}>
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
                          <Bar dataKey="forecast" name="Forecast (gleichverteilt)" fill="hsl(210 90% 45%)" opacity={0.45} radius={[2, 2, 0, 0]} />
                          <Bar dataKey="historicalScaled" name="Histor. Muster (skaliert)" fill="hsl(25 95% 52%)" opacity={0.85} radius={[2, 2, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </CardContent>
                  </Card>
                </>
              )}

              {!hasHistoricalReferenceData && (
                <Card className="border-border shadow-sm">
                  <CardContent className="p-12 text-center">
                    <History className="w-12 h-12 mx-auto text-muted-foreground/30 mb-4" />
                    <p className="text-sm text-muted-foreground">
                      Historische Referenzdaten sind nur für Client Hub vorhanden.
                    </p>
                  </CardContent>
                </Card>
              )}

              {hasHistoricalReferenceData && visibleHistoryData.length === 0 && (
                <Card className="border-border shadow-sm">
                  <CardContent className="p-12 text-center">
                    <History className="w-12 h-12 mx-auto text-muted-foreground/30 mb-4" />
                    <p className="text-sm text-muted-foreground">Für dieses Fenster sind keine historischen Abrechnungen verfügbar.</p>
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
