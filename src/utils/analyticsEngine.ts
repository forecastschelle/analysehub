import type { Project } from '@/data/mockData';
import type { ClientPerformanceItem, HistoricalComparison, RiskDistribution } from '@/types';

const STATUS_WEIGHT: Record<Project['status'], number> = {
  Sicher: 1,
  Wahrscheinlich: 0.7,
  Fraglich: 0.3,
  Kundenpotenzial: 0.1,
};

const STATUS_PROBABILITY: Record<Project['status'], number> = {
  Sicher: 1,
  Wahrscheinlich: 0.7,
  Fraglich: 0.3,
  Kundenpotenzial: 0.1,
};

const hashString = (value: string): number => {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash << 5) - hash + value.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
};

export const getClientName = (jobname: string): string => {
  if (!jobname) return 'Unbekannt';
  const parts = jobname.split(' ').filter(Boolean);
  if (parts.length === 0) return 'Unbekannt';
  const first = parts[0];
  if (/^\d{4}$/.test(first) && parts.length > 1) {
    const second = parts[1];
    if (second.toLowerCase() === 'hauptjob') {
      return 'MB Hauptjob';
    }
    return second;
  }
  return first;
};

const buildVariance = (seed: number, min: number, max: number) => {
  const span = max - min;
  return min + (seed % 100) / 100 * span;
};

export const calculateYoY = (projects: Project[]) => {
  const currentTotal = projects.reduce((sum, p) => sum + p.prognose, 0);
  const seed = hashString(projects.map((p) => p.jobnummer).join('|')) % 21;
  const deltaPct = (seed - 5) / 100; // -5% to +15%
  const previousTotal = currentTotal / (1 + deltaPct);
  const actualsTotal = currentTotal * (0.9 + (seed % 11) / 100); // 0.90 - 1.00
  return {
    currentTotal,
    previousTotal,
    actualsTotal,
    deltaPct,
  };
};

export const generateHistoricalComparison = (projects: Project[]): HistoricalComparison => {
  const current = projects.reduce((sum, p) => sum + p.prognose * STATUS_WEIGHT[p.status], 0);
  const seed = hashString(projects.map((p) => p.jobnummer).join('|'));
  const variance = buildVariance(seed, 0.9, 1.1);
  const lastYear = current * variance;
  const targetVariance = buildVariance(seed + 7, 1.02, 1.12);
  const target = current * targetVariance;
  const deltaYoY = lastYear === 0 ? 0 : (current - lastYear) / lastYear;
  return { current, lastYear, target, deltaYoY };
};

export const getTopOpportunities = (projects: Project[]) => {
  return [...projects]
    .map((p) => ({
      id: p.id,
      jobname: p.jobname,
      jobnummer: p.jobnummer,
      score: p.prognose * STATUS_WEIGHT[p.status],
      probability: STATUS_WEIGHT[p.status] * 100,
      reason: STATUS_WEIGHT[p.status] >= 0.7 ? 'Hohe Wahrscheinlichkeit' : 'Potenzial',
      status: p.status,
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);
};

export const getTopRisks = (projects: Project[]) => {
  if (projects.length === 0) return [];
  const avg = projects.reduce((sum, p) => sum + p.prognose, 0) / projects.length;
  const now = new Date();
  return projects
    .filter((p) => {
      const lowProb = STATUS_WEIGHT[p.status] < 0.4;
      const overdue = new Date(p.endtermin) < now;
      const highVolume = p.prognose > avg;
      return highVolume && (lowProb || overdue);
    })
    .map((p) => ({
      id: p.id,
      jobname: p.jobname,
      jobnummer: p.jobnummer,
      prognose: p.prognose,
      reason: STATUS_WEIGHT[p.status] < 0.4 ? 'Niedrige Wahrscheinlichkeit' : 'Enddatum überschritten',
    }))
    .sort((a, b) => b.prognose - a.prognose)
    .slice(0, 5);
};

export const analyzeRiskDistribution = (projects: Project[]): RiskDistribution => {
  const avg = projects.length
    ? projects.reduce((sum, p) => sum + p.prognose, 0) / projects.length
    : 0;
  const now = new Date();
  const scoreThreshold = avg * 0.7;

  const topOpportunities = projects
    .map((project) => {
      const probability = STATUS_PROBABILITY[project.status];
      const score = project.prognose * probability;
      return {
        project,
        probability,
        score,
        reason: `Score ${Math.round(score / 1000)}k über Schwelle`,
      };
    })
    .filter((item) => item.score > scoreThreshold)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);

  const topRisks = projects
    .map((project) => {
      const probability = STATUS_PROBABILITY[project.status];
      const highVolume = project.prognose >= avg;
      const overdue = new Date(project.endtermin) < now;
      const lowProb = probability < 0.4;
      const reasonParts = [];
      if (overdue) {
        const formatted = new Date(project.endtermin).toLocaleDateString('de-DE');
        reasonParts.push(`Enddatum war ${formatted}`);
      }
      if (lowProb) {
        reasonParts.push('Wahrscheinlichkeit unter 40%');
      }
      return {
        project,
        probability,
        score: project.prognose * probability,
        highVolume,
        overdue,
        lowProb,
        reason: reasonParts.length ? reasonParts.join(' • ') : 'Hohes Volumen',
      };
    })
    .filter((item) => item.highVolume && (item.lowProb || item.overdue))
    .sort((a, b) => b.project.prognose - a.project.prognose)
    .slice(0, 5)
    .map(({ highVolume: _highVolume, overdue: _overdue, lowProb: _lowProb, ...item }) => item);

  return { topOpportunities, topRisks };
};

export const getClientDeviations = (projects: Project[]) => {
  const grouped = new Map<string, number>();
  projects.forEach((p) => {
    const client = getClientName(p.jobname);
    grouped.set(client, (grouped.get(client) ?? 0) + p.prognose);
  });

  const deviations = Array.from(grouped.entries()).map(([client, total]) => {
    const seed = hashString(client) % 21;
    const deltaPct = (seed - 5) / 100; // -5% to +15%
    const previousTotal = total / (1 + deltaPct);
    const deltaValue = total - previousTotal;
    return {
      client,
      total,
      deltaValue,
      deltaPct,
    };
  });

  const winners = [...deviations].sort((a, b) => b.deltaValue - a.deltaValue).slice(0, 3);
  const losers = [...deviations].sort((a, b) => a.deltaValue - b.deltaValue).slice(0, 3);
  return { winners, losers };
};

export const getClientPerformance = (projects: Project[]): ClientPerformanceItem[] => {
  const totals = new Map<string, number>();
  projects.forEach((p) => {
    const client = getClientName(p.jobname);
    totals.set(client, (totals.get(client) ?? 0) + p.prognose);
  });

  const totalRevenue = Array.from(totals.values()).reduce((sum, value) => sum + value, 0);
  const result = Array.from(totals.entries()).map(([clientName, total]) => {
    const seed = hashString(clientName);
    const variance = buildVariance(seed, 0.85, 1.15);
    const lastYear = total * variance;
    const deltaPct = lastYear === 0 ? 0 : (total - lastYear) / lastYear;
    const shareOfWallet = totalRevenue === 0 ? 0 : total / totalRevenue;
    const trend = deltaPct > 0.05 ? 'Aufsteiger' : deltaPct < -0.05 ? 'Absteiger' : 'Stabil';
    return {
      clientName,
      totalRevenue: total,
      shareOfWallet,
      deltaPct,
      trend,
    };
  });

  return result.sort((a, b) => b.totalRevenue - a.totalRevenue);
};

type TakeawayType = 'growth' | 'risk';

export const generateKeyTakeaways = (projects: Project[], type: TakeawayType) => {
  if (type === 'growth') {
    const overall = generateHistoricalComparison(projects);
    const clientHubProjects = projects.filter((p) => p.department === 'client-hub');
    const teamXProjects = projects.filter((p) => p.department === 'teamx');
    const hub = generateHistoricalComparison(clientHubProjects);
    const teamx = generateHistoricalComparison(teamXProjects);

    const hubDelta = hub.deltaYoY;
    const teamxDelta = teamx.deltaYoY;
    const mainDriver =
      Math.abs(teamxDelta) >= Math.abs(hubDelta)
        ? `Team x ${(teamxDelta >= 0 ? 'wuchs' : 'fiel')} um ${(teamxDelta * 100).toFixed(0)}%`
        : `Client Hub ${(hubDelta >= 0 ? 'wuchs' : 'fiel')} um ${(hubDelta * 100).toFixed(0)}%`;

    const deviations = getClientDeviations(projects);
    const weakest = deviations.losers[0];
    const weakness = weakest
      ? `${weakest.client} liegt ${Math.abs(weakest.deltaPct * 100).toFixed(0)}% unter Vorjahr`
      : 'Kein klarer Underperformer erkennbar';

    return [
      `Gesamtwachstum: ${(overall.deltaYoY * 100).toFixed(0)}% vs Vorjahr`,
      `Haupttreiber: ${mainDriver}`,
      `Schwachstelle: ${weakness}`,
    ];
  }

  const avg = projects.length
    ? projects.reduce((sum, p) => sum + p.prognose, 0) / projects.length
    : 0;
  const now = new Date();
  const critical = projects.filter((p) => {
    const lowProb = STATUS_PROBABILITY[p.status] < 0.4;
    const overdue = new Date(p.endtermin) < now;
    const highVolume = p.prognose >= avg;
    return highVolume && (lowProb || overdue);
  });
  const riskExposure = critical.reduce((sum, p) => sum + p.prognose, 0);
  const topOpportunity = getTopOpportunities(projects)[0];
  const urgentRisk = critical
    .filter((p) => new Date(p.endtermin) < now)
    .sort((a, b) => b.prognose - a.prognose)[0] || critical.sort((a, b) => b.prognose - a.prognose)[0];

  return [
    `Risk Exposure: ${new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(riskExposure)}`,
    topOpportunity ? `Größte Chance: ${topOpportunity.jobname}` : 'Keine Top-Chance identifiziert',
    urgentRisk ? `Dringendstes Risiko: ${urgentRisk.jobname}` : 'Kein kritisches Risiko erkannt',
  ];
};

type SimulationOptions = {
  marketSentiment?: number;
  delayMonths?: number;
  includeFraglich?: boolean;
  filterClientId?: string;
  filterProjectId?: string;
};

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

const buildSimulationMonths = () => {
  const now = new Date();
  const endOfYear = new Date(now.getFullYear(), 11, 31);
  const minEnd = new Date(now.getFullYear(), now.getMonth() + 11, 1);
  const end = endOfYear > minEnd ? endOfYear : minEnd;
  const months: Date[] = [];
  const cursor = new Date(now.getFullYear(), now.getMonth(), 1);
  while (cursor <= end) {
    months.push(new Date(cursor));
    cursor.setMonth(cursor.getMonth() + 1);
  }
  return months;
};

const monthDiff = (start: Date, end: Date) => {
  return (end.getFullYear() - start.getFullYear()) * 12 + (end.getMonth() - start.getMonth());
};

const getProbabilityPercent = (status: Project['status']) => STATUS_PROBABILITY[status] * 100;

const buildMonthlyExpected = (projects: Project[], months: Date[], sentiment: number, delayMonths: number) => {
  const now = new Date();
  const monthly = Array.from({ length: months.length }, () => 0);
  projects.forEach((project) => {
    const probability = clamp(getProbabilityPercent(project.status) + sentiment, 0, 100) / 100;
    const expectedValue = project.prognose * probability;
    const endDate = new Date(project.endtermin);
    const baseIndex = Number.isNaN(endDate.getTime()) ? 0 : monthDiff(new Date(now.getFullYear(), now.getMonth(), 1), endDate);
    const shifted = clamp(baseIndex + delayMonths, 0, months.length - 1);
    monthly[shifted] += expectedValue;
  });
  return monthly;
};

export const simulateProbabilisticForecast = (projects: Project[], options: SimulationOptions = {}) => {
  const {
    marketSentiment = 0,
    delayMonths = 0,
    includeFraglich = true,
    filterClientId,
    filterProjectId,
  } = options;

  const months = buildSimulationMonths();
  const filtered = projects.filter((project) => {
    if (!includeFraglich && project.status === 'Fraglich') return false;
    if (filterProjectId && project.id !== filterProjectId) return false;
    if (filterClientId && getClientName(project.jobname) !== filterClientId) return false;
    return true;
  });

  const expectedSeries = buildMonthlyExpected(filtered, months, marketSentiment, delayMonths);
  const baseSeries = buildMonthlyExpected(filtered, months, 0, delayMonths);

  const cumulative = (series: number[]) => {
    let sum = 0;
    return series.map((value) => {
      sum += value;
      return sum;
    });
  };

  const expected = cumulative(expectedSeries);
  const best = expected.map((value) => value * 1.15);
  const worst = expected.map((value) => value * 0.85);
  const base = cumulative(baseSeries);

  const formatter = new Intl.DateTimeFormat('de-DE', { month: 'short' });
  return {
    data: months.map((date, index) => ({
      name: formatter.format(date),
      expected: expected[index],
      best: best[index],
      worst: worst[index],
    })),
    expectedEnd: expected[expected.length - 1] ?? 0,
    baseEnd: base[base.length - 1] ?? 0,
  };
};

type SimulationFilters = {
  filterClientId?: string;
  filterProjectId?: string;
};

type SimulationParams = SimulationFilters & {
  sentiment?: number;
  delayMonths?: number;
  winRateBoost?: number;
  scopeChangePct?: number;
  budgetCutPct?: number;
  includeFraglich?: boolean;
};

const addMonthsSafe = (date: Date, months: number) => {
  const next = new Date(date);
  next.setMonth(next.getMonth() + months);
  return next;
};

const buildYearMonths = (year: number) => {
  const months: Date[] = [];
  for (let i = 0; i < 12; i += 1) {
    months.push(new Date(year, i, 1));
  }
  return months;
};

const monthIndexForYear = (date: Date, year: number) => {
  if (Number.isNaN(date.getTime()) || date.getFullYear() !== year) return -1;
  return date.getMonth();
};

const accumulate = (values: number[]) => {
  let sum = 0;
  return values.map((value) => {
    sum += value;
    return sum;
  });
};

export const calculateSimulation = (
  projects: Project[],
  params: SimulationParams = {},
) => {
  const {
    filterClientId,
    filterProjectId,
    sentiment = 0,
    delayMonths = 0,
    winRateBoost = 0,
    scopeChangePct = 0,
    budgetCutPct = 0,
    includeFraglich = true,
  } = params;
  const year = 2026;
  const months = buildYearMonths(year);
  const filtered = projects.filter((project) => {
    if (!includeFraglich && project.status === 'Fraglich') return false;
    if (filterProjectId && project.id !== filterProjectId) return false;
    if (filterClientId && getClientName(project.jobname) !== filterClientId) return false;
    return true;
  });

  const originalMonthly = Array.from({ length: 12 }, () => 0);
  const simulatedMonthly = Array.from({ length: 12 }, () => 0);
  const bestMonthly = Array.from({ length: 12 }, () => 0);
  const worstMonthly = Array.from({ length: 12 }, () => 0);

  filtered.forEach((project) => {
    const baseProb = getProbabilityPercent(project.status);
    const endDate = new Date(project.endtermin);
    const originalIndex = monthIndexForYear(endDate, year);
    if (originalIndex >= 0) {
      originalMonthly[originalIndex] += project.prognose * (baseProb / 100);
    }

    const simulatedProb = clamp(baseProb + sentiment + winRateBoost, 0, 100);
    const simulatedDate = addMonthsSafe(endDate, delayMonths);
    const simulatedIndex = monthIndexForYear(simulatedDate, year);
    if (simulatedIndex >= 0) {
      const revenueMultiplier = Math.max(0, 1 + scopeChangePct / 100 - budgetCutPct / 100);
      simulatedMonthly[simulatedIndex] += project.prognose * revenueMultiplier * (simulatedProb / 100);
    }

    const bestProb = 100;
    const bestDate = addMonthsSafe(endDate, 0);
    const bestIndex = monthIndexForYear(bestDate, year);
    if (bestIndex >= 0) {
      const bestMultiplier = Math.max(0, 1 + Math.max(scopeChangePct, 0) / 100);
      bestMonthly[bestIndex] += project.prognose * bestMultiplier * (bestProb / 100);
    }

    const worstProb = clamp(baseProb - 20, 0, 100);
    const worstDate = addMonthsSafe(endDate, delayMonths + 1);
    const worstIndex = monthIndexForYear(worstDate, year);
    if (worstIndex >= 0) {
      const worstMultiplier = Math.max(0, 1 - (budgetCutPct + 10) / 100);
      worstMonthly[worstIndex] += project.prognose * worstMultiplier * (worstProb / 100);
    }
  });

  const original = accumulate(originalMonthly);
  const simulated = accumulate(simulatedMonthly);
  const bestCase = accumulate(bestMonthly);
  const worstCase = accumulate(worstMonthly);
  const formatter = new Intl.DateTimeFormat('de-DE', { month: 'short' });

  return {
    data: months.map((date, index) => ({
      name: formatter.format(date),
      original: original[index],
      simulated: simulated[index],
      bestCase: bestCase[index],
      worstCase: worstCase[index],
    })),
    originalEnd: original[original.length - 1] ?? 0,
    simulatedEnd: simulated[simulated.length - 1] ?? 0,
    bestEnd: bestCase[bestCase.length - 1] ?? 0,
    worstEnd: worstCase[worstCase.length - 1] ?? 0,
  };
};

export type RevenueBridgeStep = {
  name: string;
  base: number;
  value: number;
  type: 'start' | 'minus' | 'plus' | 'end';
  displayValue: string;
  description: string;
};

export const calculateRevenueBridge = (projects: Project[]) => {
  const entries = projects.map((project) => {
    const seed = hashString(project.jobnummer || project.id);
    const isNew = seed % 10 < 2;
    const variance = buildVariance(seed, 0.85, 1.15);
    const previous = isNew ? 0 : project.prognose * variance;
    return { project, previous, isNew };
  });

  const startValue = entries.reduce((sum, item) => sum + item.previous, 0);
  let churn = 0;
  let downsell = 0;
  let upsell = 0;
  let newBusiness = 0;

  entries.forEach(({ project, previous, isNew }) => {
    const current = project.prognose;
    if (isNew) {
      newBusiness += current;
      return;
    }
    if (previous === 0) return;
    if (current < previous * 0.4) {
      churn += previous - current;
    } else if (current < previous) {
      downsell += previous - current;
    } else if (current > previous) {
      upsell += current - previous;
    }
  });

  const endValue = projects.reduce((sum, p) => sum + p.prognose, 0);
  let running = startValue;
  const compactFormatter = new Intl.NumberFormat('de-DE', {
    notation: 'compact',
    maximumFractionDigits: 1,
  });
  const formatDisplay = (value: number) => {
    const sign = value > 0 ? '+' : value < 0 ? '-' : '';
    return `${sign}${compactFormatter.format(Math.abs(value))}`;
  };

  const steps: RevenueBridgeStep[] = [
    {
      name: 'Start',
      base: 0,
      value: startValue,
      type: 'start',
      displayValue: formatDisplay(startValue),
      description: 'Vorjahr (simuliert)',
    },
  ];

  const applyMinus = (name: string, value: number, description: string) => {
    if (value === 0) return;
    const absValue = Math.abs(value);
    const negativeValue = -absValue;
    steps.push({
      name,
      base: running,
      value: negativeValue,
      type: 'minus',
      displayValue: formatDisplay(negativeValue),
      description,
    });
    running += negativeValue;
  };

  const applyPlus = (name: string, value: number, description: string) => {
    if (value === 0) return;
    steps.push({
      name,
      base: running,
      value,
      type: 'plus',
      displayValue: formatDisplay(value),
      description,
    });
    running += value;
  };

  applyMinus('Churn', churn, 'Verlorene Projekte');
  applyMinus('Downsell', downsell, 'Rückgänge bei Bestandskunden');
  applyPlus('Upsell', upsell, 'Mehrvolumen bei Bestandskunden');
  applyPlus('New Business', newBusiness, 'Neukundenumsatz');

  steps.push({
    name: 'Ende',
    base: 0,
    value: endValue,
    type: 'end',
    displayValue: formatDisplay(endValue),
    description: 'Aktueller Forecast',
  });

  return {
    startValue,
    churn,
    downsell,
    upsell,
    newBusiness,
    endValue,
    steps,
  };
};

// ============================================================================
// KUNDENERFÜLLUNGSGRAD
// ============================================================================

export type CustomerFulfillment = {
  customerName: string;
  totalAngebot: number;
  totalFakturiert: number;
  totalPrognose: number;
  openAmount: number;
  fulfillmentPct: number;
  projectCount: number;
};

export const calculateCustomerFulfillment = (projects: Project[]): CustomerFulfillment[] => {
  const grouped = new Map<string, { angebot: number; fakturiert: number; prognose: number; count: number }>();

  projects.forEach((p) => {
    const client = getClientName(p.jobname);
    const existing = grouped.get(client) ?? { angebot: 0, fakturiert: 0, prognose: 0, count: 0 };
    existing.angebot += p.angebot;
    existing.fakturiert += p.ausgangsrechnungen;
    existing.prognose += p.prognose;
    existing.count += 1;
    grouped.set(client, existing);
  });

  return Array.from(grouped.entries())
    .map(([customerName, data]) => ({
      customerName,
      totalAngebot: data.angebot,
      totalFakturiert: data.fakturiert,
      totalPrognose: data.prognose,
      openAmount: Math.max(0, data.angebot - data.fakturiert),
      fulfillmentPct: data.angebot > 0 ? Math.min(100, (data.fakturiert / data.angebot) * 100) : 0,
      projectCount: data.count,
    }))
    .sort((a, b) => b.totalAngebot - a.totalAngebot);
};

// ============================================================================
// OFFENE ANGEBOTE - RISK ALERTS
// ============================================================================

export type OpenOfferAlert = {
  customerName: string;
  openAmount: number;
  totalAngebot: number;
  fulfillmentPct: number;
  level: 'warning' | 'critical';
  message: string;
};

export const getOpenOfferAlerts = (projects: Project[]): OpenOfferAlert[] => {
  const now = new Date();
  const currentMonth = now.getMonth(); // 0-11
  const yearProgress = (currentMonth + 1) / 12; // wie weit im Jahr wir sind (0.08 - 1.0)

  const fulfillments = calculateCustomerFulfillment(projects);
  const alerts: OpenOfferAlert[] = [];

  fulfillments.forEach((cf) => {
    if (cf.totalAngebot < 10000) return; // Kleine Angebote ignorieren

    const openPct = 100 - cf.fulfillmentPct;
    const formatter = new Intl.NumberFormat('de-DE', {
      style: 'currency', currency: 'EUR', maximumFractionDigits: 0,
    });

    // Critical: Wir sind in Q4 (>75% des Jahres) und noch >50% offen
    if (yearProgress > 0.75 && openPct > 50) {
      alerts.push({
        customerName: cf.customerName,
        openAmount: cf.openAmount,
        totalAngebot: cf.totalAngebot,
        fulfillmentPct: cf.fulfillmentPct,
        level: 'critical',
        message: `Noch ${formatter.format(cf.openAmount)} offen (${Math.round(openPct)}%) – Q4 und kaum fakturiert`,
      });
      return;
    }

    // Warning: Wir sind nach H1 (>50% des Jahres) und noch >60% offen
    if (yearProgress > 0.5 && openPct > 60) {
      alerts.push({
        customerName: cf.customerName,
        openAmount: cf.openAmount,
        totalAngebot: cf.totalAngebot,
        fulfillmentPct: cf.fulfillmentPct,
        level: 'warning',
        message: `Noch ${formatter.format(cf.openAmount)} offen (${Math.round(openPct)}%) – Angebotspotenzial prüfen`,
      });
      return;
    }

    // Warning: Hoher offener Betrag absolut (>100k offen)
    if (cf.openAmount > 100000 && openPct > 40) {
      alerts.push({
        customerName: cf.customerName,
        openAmount: cf.openAmount,
        totalAngebot: cf.totalAngebot,
        fulfillmentPct: cf.fulfillmentPct,
        level: 'warning',
        message: `${formatter.format(cf.openAmount)} noch offen – hohes offenes Volumen`,
      });
    }
  });

  return alerts.sort((a, b) => {
    if (a.level === 'critical' && b.level !== 'critical') return -1;
    if (a.level !== 'critical' && b.level === 'critical') return 1;
    return b.openAmount - a.openAmount;
  });
};

// ============================================================================
// HISTORISCHE ABRECHNUNGSMUSTER
// ============================================================================

import { historicalRevenueData, type HistoricalRevenueEntry } from '@/data/mockData';

const MONTH_KEYS_HIST: (keyof HistoricalRevenueEntry['monthly'])[] = [
  'jan', 'feb', 'mar', 'apr', 'mai', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dez',
];

export type CustomerBillingPattern = {
  customerName: string;
  /** Normalisierte Verteilung (0-1) pro Monat, Summe = 1 */
  normalizedDistribution: number[];
  /** Durchschnittlicher Jahresumsatz */
  avgYearlyRevenue: number;
  /** Verfügbare Jahre */
  years: number[];
  /** Jahresweise Rohdaten */
  yearlyData: { year: number; monthly: number[] }[];
  /** Peak-Monat (0-11) */
  peakMonth: number;
  /** Beschreibung des Musters */
  patternDescription: string;
};

export const getCustomerBillingPatterns = (): CustomerBillingPattern[] => {
  const grouped = new Map<string, HistoricalRevenueEntry[]>();
  historicalRevenueData.forEach((entry) => {
    const existing = grouped.get(entry.customerName) ?? [];
    existing.push(entry);
    grouped.set(entry.customerName, existing);
  });

  return Array.from(grouped.entries()).map(([customerName, entries]) => {
    const years = entries.map((e) => e.year).sort();
    const yearlyData = entries.map((e) => ({
      year: e.year,
      monthly: MONTH_KEYS_HIST.map((k) => e.monthly[k]),
    }));

    // Durchschnitt pro Monat über alle Jahre
    const avgMonthly = MONTH_KEYS_HIST.map((_, idx) => {
      const values = yearlyData.map((yd) => yd.monthly[idx]);
      return values.reduce((sum, v) => sum + v, 0) / values.length;
    });

    const totalAvg = avgMonthly.reduce((sum, v) => sum + v, 0);
    const normalizedDistribution = totalAvg > 0
      ? avgMonthly.map((v) => v / totalAvg)
      : avgMonthly.map(() => 1 / 12);

    const peakMonth = avgMonthly.indexOf(Math.max(...avgMonthly));
    const peakPct = Math.round(normalizedDistribution[peakMonth] * 100);

    const monthNames = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];

    // Beschreibung ableiten
    const h1Share = normalizedDistribution.slice(0, 6).reduce((s, v) => s + v, 0);
    let patternDescription: string;
    if (h1Share > 0.65) {
      patternDescription = `H1-lastig, Peak in ${monthNames[peakMonth]} (${peakPct}%)`;
    } else if (h1Share < 0.35) {
      patternDescription = `H2-lastig, Peak in ${monthNames[peakMonth]} (${peakPct}%)`;
    } else {
      patternDescription = `Ausgeglichen, Peak in ${monthNames[peakMonth]} (${peakPct}%)`;
    }

    return {
      customerName,
      normalizedDistribution,
      avgYearlyRevenue: totalAvg,
      years,
      yearlyData,
      peakMonth,
      patternDescription,
    };
  });
};

export type ForecastWithHistoricalOverlay = {
  month: string;
  forecast: number;
  historicalAvg: number;
  historicalScaled: number;
  year2023: number;
  year2024: number;
  year2025: number;
};

export const getHistoricalOverlayData = (
  customerName: string,
  currentForecastTotal: number,
): ForecastWithHistoricalOverlay[] => {
  const patterns = getCustomerBillingPatterns();
  const pattern = patterns.find((p) => p.customerName === customerName);
  const monthNames = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];

  if (!pattern) {
    return monthNames.map((m) => ({
      month: m, forecast: currentForecastTotal / 12,
      historicalAvg: 0, historicalScaled: 0, year2023: 0, year2024: 0, year2025: 0,
    }));
  }

  return monthNames.map((month, idx) => {
    const y2023 = pattern.yearlyData.find((y) => y.year === 2023)?.monthly[idx] ?? 0;
    const y2024 = pattern.yearlyData.find((y) => y.year === 2024)?.monthly[idx] ?? 0;
    const y2025 = pattern.yearlyData.find((y) => y.year === 2025)?.monthly[idx] ?? 0;

    return {
      month,
      forecast: currentForecastTotal / 12, // gleichverteilt als Baseline
      historicalAvg: pattern.avgYearlyRevenue * pattern.normalizedDistribution[idx],
      historicalScaled: currentForecastTotal * pattern.normalizedDistribution[idx],
      year2023: y2023,
      year2024: y2024,
      year2025: y2025,
    };
  });
};
