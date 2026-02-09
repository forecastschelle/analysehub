import { useEffect, useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, ComposedChart, LabelList, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useData } from "@/contexts/DataContext";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { calculateRevenueBridge, generateHistoricalComparison, generateKeyTakeaways } from "@/utils/analyticsEngine";
import { formatCurrency } from "@/data/mockData";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Lightbulb } from "lucide-react";
import { Switch } from "@/components/ui/switch";

const YearOverYear = () => {
  const { viewFilter } = useWorkspace();
  const { getFilteredProjects, dataMode } = useData();
  const projects = useMemo(() => getFilteredProjects(viewFilter), [getFilteredProjects, viewFilter]);
  const baseComparison = generateHistoricalComparison(projects);
  const [compareEnabled, setCompareEnabled] = useState(dataMode === "mock");
  useEffect(() => {
    if (dataMode === "mock") {
      setCompareEnabled(true);
    } else {
      setCompareEnabled(false);
    }
  }, [dataMode]);
  const hasComparison = dataMode === "mock" || compareEnabled;
  const comparison = hasComparison ? baseComparison : { ...baseComparison, lastYear: 0, deltaYoY: 0 };
  const takeaways = useMemo(() => {
    if (hasComparison) return generateKeyTakeaways(projects, "growth");
    const total = baseComparison.current;
    return [
      `Aktueller Forecast: ${formatCurrency(total)}`,
      `Projekte: ${projects.length}`,
      'Vorjahresvergleich deaktiviert (keine Referenzdaten)',
    ];
  }, [baseComparison.current, hasComparison, projects.length]);
  const revenueBridge = useMemo(() => calculateRevenueBridge(projects), [projects]);
  const currentYear = 2026;
  const prevYear = currentYear - 1;
  const data = [
    { name: "Jan", year2023: comparison.lastYear * 0.08, year2024: comparison.current * 0.08 },
    { name: "Feb", year2023: comparison.lastYear * 0.07, year2024: comparison.current * 0.07 },
    { name: "Mar", year2023: comparison.lastYear * 0.09, year2024: comparison.current * 0.09 },
    { name: "Apr", year2023: comparison.lastYear * 0.08, year2024: comparison.current * 0.08 },
    { name: "May", year2023: comparison.lastYear * 0.09, year2024: comparison.current * 0.09 },
    { name: "Jun", year2023: comparison.lastYear * 0.08, year2024: comparison.current * 0.08 },
    { name: "Jul", year2023: comparison.lastYear * 0.08, year2024: comparison.current * 0.08 },
    { name: "Aug", year2023: comparison.lastYear * 0.07, year2024: comparison.current * 0.07 },
    { name: "Sep", year2023: comparison.lastYear * 0.08, year2024: comparison.current * 0.08 },
    { name: "Oct", year2023: comparison.lastYear * 0.08, year2024: comparison.current * 0.08 },
    { name: "Nov", year2023: comparison.lastYear * 0.09, year2024: comparison.current * 0.09 },
    { name: "Dec", year2023: comparison.lastYear * 0.09, year2024: comparison.current * 0.09 },
  ];
  const total2023 = hasComparison ? data.reduce((sum, item) => sum + item.year2023, 0) : 0;
  const total2024 = data.reduce((sum, item) => sum + item.year2024, 0);
  const deltaValue = hasComparison ? total2024 - total2023 : 0;
  const deltaPct = total2023 === 0 ? 0 : deltaValue / total2023;
  const bestMonth = data.reduce(
    (best, current) => {
      const bestDelta = best.year2023 === 0 ? 0 : (best.year2024 - best.year2023) / best.year2023;
      const currentDelta = current.year2023 === 0 ? 0 : (current.year2024 - current.year2023) / current.year2023;
      return currentDelta > bestDelta ? current : best;
    },
    data[0],
  );
  const bestMonthDeltaPct = bestMonth.year2023 === 0 ? 0 : (bestMonth.year2024 - bestMonth.year2023) / bestMonth.year2023;
  const palette = viewFilter === "global"
    ? { bar: "hsl(215 70% 55%)", line: "hsl(215 16% 45%)" }
    : viewFilter === "client-hub"
      ? { bar: "hsl(270 70% 60%)", line: "hsl(270 30% 45%)" }
      : { bar: "hsl(160 60% 45%)", line: "hsl(160 20% 35%)" };

  const [selectedMonth, setSelectedMonth] = useState<string | null>(null);
  const tooltipFormatter = (value: number | string) => [formatCurrency(Number(value)), ""];
  const tooltipLabelFormatter = (label: string) => `Monat: ${label}`;
  const bridgeTooltipFormatter = (
    value: number | string,
    _name: string,
    payload?: { payload?: { description?: string; displayValue?: string } },
  ) => {
    const description = payload?.payload?.description ?? "";
    const displayValue = payload?.payload?.displayValue ? ` (${payload.payload.displayValue})` : "";
    return [`${formatCurrency(Math.abs(Number(value)))}${displayValue}${description ? ` – ${description}` : ""}`, ""];
  };
  const compactFormatter = new Intl.NumberFormat("de-DE", { notation: "compact", maximumFractionDigits: 1 });
  const story = (() => {
    const churnAbs = Math.abs(revenueBridge.churn);
    const newAbs = Math.abs(revenueBridge.newBusiness);
    const upsellAbs = Math.abs(revenueBridge.upsell);
    const downsellAbs = Math.abs(revenueBridge.downsell);
    const churnText = `Abwanderung (-${formatCurrency(churnAbs)})`;
    const newText = `Neugeschäft (+${formatCurrency(newAbs)})`;
    const upsellText = `Upselling (+${formatCurrency(upsellAbs)})`;
    const downsellText = `Downsell (-${formatCurrency(downsellAbs)})`;

    let compensation = "konnte teilweise";
    if (newAbs >= churnAbs * 0.95) compensation = "konnte fast vollständig";
    if (newAbs >= churnAbs) compensation = "konnte vollständig";

    const emphasis = upsellAbs >= downsellAbs ? upsellText : downsellText;
    return { churnText, newText, compensation, emphasis };
  })();

  return (
    <>
      <div className="space-y-6">
        <Card className="border-border shadow-sm">
          <CardHeader className="border-b pb-3 mb-4 flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-100">
            <Lightbulb className="h-5 w-5 text-blue-600" />
            <CardTitle>Management Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="list-disc pl-5 text-sm text-muted-foreground space-y-1">
              {takeaways.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </CardContent>
        </Card>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-sm text-muted-foreground">
            {hasComparison ? (
              <>
                Kumuliertes Delta YTD:{" "}
                <span className={`font-semibold ${deltaValue >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                  {deltaValue >= 0 ? '▲' : '▼'} {formatCurrency(Math.abs(deltaValue))} ({(deltaPct * 100).toFixed(0)}%)
                </span>
              </>
            ) : (
              'Vorjahresvergleich deaktiviert (nur aktuelles Jahr).'
            )}
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-6 w-full">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="font-semibold text-foreground">
                {hasComparison ? `${prevYear} vs ${currentYear}` : `${currentYear} (nur aktuelles Jahr)`}
              </h3>
              <p className="text-sm text-muted-foreground">
                Balken = aktueller Umsatz (Ist){hasComparison ? ', Linie = Vorjahresvergleich.' : '.'}
              </p>
            </div>
            {dataMode !== "mock" && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <span>Vorjahr vergleichen</span>
                <Switch checked={compareEnabled} onCheckedChange={setCompareEnabled} />
              </div>
            )}
          </div>
          <ResponsiveContainer width="100%" height={320}>
            <ComposedChart data={data}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
              <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
              tickFormatter={(value) => formatCurrency(Number(value))}
            />
              <Tooltip
                cursor={false}
                contentStyle={{
                  backgroundColor: "hsl(var(--popover))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "8px",
                  color: "hsl(var(--popover-foreground))",
                }}
                formatter={tooltipFormatter}
                labelFormatter={tooltipLabelFormatter}
              />
              <Bar
                dataKey="year2024"
                fill={palette.bar}
                radius={[4, 4, 0, 0]}
                onClick={(data) => setSelectedMonth(data?.payload?.name ?? null)}
              />
              {hasComparison && (
                <Line
                  type="monotone"
                  dataKey="year2023"
                  stroke={palette.line}
                  strokeWidth={2}
                  strokeDasharray="6 6"
                  dot={false}
                />
              )}
            </ComposedChart>
          </ResponsiveContainer>
        </div>

        <Card className="border-border shadow-sm">
          <CardHeader className="border-b pb-4 mb-6 text-center">
            <CardTitle className="text-lg text-foreground">
              Umsatz-Entwicklung (Waterfall)
            </CardTitle>
            <p className="text-sm text-muted-foreground max-w-2xl mx-auto">
              Entwicklung von Vorjahr zu aktuellem Forecast inklusive Churn, Downsell, Upsell und New Business.
            </p>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="w-full">
              <ResponsiveContainer width="100%" height={340}>
                <BarChart data={revenueBridge.steps} margin={{ left: 8, right: 8, top: 12, bottom: 12 }}>
                  <XAxis
                    dataKey="name"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
                    tickFormatter={(value) => `${compactFormatter.format(Number(value))} €`}
                    width={72}
                  />
                  <Tooltip
                    cursor={false}
                    contentStyle={{
                      backgroundColor: "hsl(var(--popover))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "8px",
                      color: "hsl(var(--popover-foreground))",
                    }}
                    formatter={bridgeTooltipFormatter}
                  />
                  <Bar dataKey="base" stackId="a" fill="transparent" />
                  <Bar dataKey="value" stackId="a">
                    {revenueBridge.steps.map((entry) => {
                      const fill =
                        entry.type === "start" || entry.type === "end"
                          ? "#64748b"
                          : entry.type === "plus"
                            ? "#10b981"
                            : "#f43f5e";
                      return <Cell key={entry.name} fill={fill} />;
                    })}
                    <LabelList dataKey="displayValue" position="top" />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-muted-foreground">
              <span className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-slate-500" />
                Start/Ende
              </span>
              <span className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                New/Upsell
              </span>
              <span className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-rose-500" />
                Churn/Downsell
              </span>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border shadow-sm">
          <CardHeader className="border-b pb-3 mb-4 flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-100">
            <CardTitle>Revenue Story</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            Der Umsatzrückgang durch <span className="font-semibold text-foreground">{story.churnText}</span>{" "}
            {story.compensation} durch <span className="font-semibold text-foreground">{story.newText}</span> kompensiert
            werden. Der Netto-Zuwachs resultiert primär aus{" "}
            <span className="font-semibold text-foreground">{story.emphasis}</span> bei Bestandskunden.
          </CardContent>
        </Card>

        <div className="rounded-xl border border-border bg-card p-6 w-full">
          <h4 className="font-semibold text-foreground mb-4">Monatliche Detailansicht</h4>
          <div className="w-full overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-muted-foreground border-b border-border">
                  <th className="py-2">Monat</th>
                  <th className="py-2">Umsatz 2023</th>
                  <th className="py-2">Umsatz 2024</th>
                  <th className="py-2">Delta (€)</th>
                  <th className="py-2">Delta (%)</th>
                </tr>
              </thead>
              <tbody>
                {data.map((row) => {
                  const delta = row.year2024 - row.year2023;
                  const pct = row.year2023 === 0 ? 0 : delta / row.year2023;
                  return (
                    <tr key={row.name} className="border-b border-border/60">
                      <td className="py-2 text-foreground">{row.name}</td>
                    <td className="py-2 text-muted-foreground">
                      {hasComparison ? formatCurrency(row.year2023) : "—"}
                    </td>
                      <td className="py-2 text-muted-foreground">{formatCurrency(row.year2024)}</td>
                    <td className={`py-2 ${hasComparison ? (delta >= 0 ? "text-emerald-600" : "text-rose-600") : "text-muted-foreground"}`}>
                      {hasComparison ? `${delta >= 0 ? "+" : "-"} ${formatCurrency(Math.abs(delta))}` : "—"}
                    </td>
                    <td className={`py-2 ${hasComparison ? (delta >= 0 ? "text-emerald-600" : "text-rose-600") : "text-muted-foreground"}`}>
                      {hasComparison ? `${delta >= 0 ? "▲" : "▼"} ${(Math.abs(pct) * 100).toFixed(0)}%` : "—"}
                    </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border-border shadow-sm">
          <CardHeader className="border-b pb-3 mb-4 flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-100">
            <CardTitle className="text-sm text-muted-foreground">Umsatz Ist</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold text-foreground">{formatCurrency(total2024)}</p>
          </CardContent>
        </Card>
        <Card className="border-border shadow-sm">
          <CardHeader className="border-b pb-3 mb-4 flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-100">
            <CardTitle className="text-sm text-muted-foreground">Umsatz Vorjahr</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold text-foreground">{formatCurrency(total2023)}</p>
          </CardContent>
        </Card>
        <Card className="border-border shadow-sm">
          <CardHeader className="border-b pb-3 mb-4 flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-100">
            <CardTitle className="text-sm text-muted-foreground">Wachstum Total</CardTitle>
          </CardHeader>
          <CardContent>
            <p className={`text-2xl font-semibold ${deltaValue >= 0 ? "text-emerald-600" : "text-rose-600"}`}>
              {deltaValue >= 0 ? "▲" : "▼"} {(Math.abs(deltaPct) * 100).toFixed(0)}%
            </p>
          </CardContent>
        </Card>
      </div>

      <Card className="border-border shadow-sm">
        <CardContent className="pt-6 text-sm text-muted-foreground">
          {hasComparison ? (
            <>
              Das Wachstum wird primär durch <span className="text-foreground font-medium">{bestMonth.name}</span> getrieben,
              wo der Umsatz um <span className="text-foreground font-medium">{(bestMonthDeltaPct * 100).toFixed(0)}%</span> stieg.
            </>
          ) : (
            <>Kein Vorjahresvergleich aktiv – Insights basieren auf dem aktuellen Jahr.</>
          )}
        </CardContent>
      </Card>

      <Dialog open={!!selectedMonth} onOpenChange={() => setSelectedMonth(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Details für {selectedMonth}</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">Monatliche Vergleichsdaten (Mock).</p>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default YearOverYear;
