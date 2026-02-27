import { useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { BarChart3 } from 'lucide-react';
import { formatCurrency } from '@/data/mockData';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import type { ViewFilter } from '@/contexts/WorkspaceContext';

type RevenueChartProps = {
  data: Array<{ name: string; hub: number; teamx: number; total: number; index: number }>;
  viewFilter: ViewFilter;
  viewLabel: string;
};

export const RevenueChart = ({ data, viewFilter, viewLabel }: RevenueChartProps) => {
  const [timeFilter, setTimeFilter] = useState<'year' | 'quarter' | 'month'>('year');
  const displayData = useMemo(() => {
    if (timeFilter === 'year') return data;
    if (timeFilter === 'month') return data;

    // quarter
    const quarterNames = ['Q1', 'Q2', 'Q3', 'Q4'];
    return [0, 1, 2, 3].map((q) => {
      const start = q * 3;
      const end = start + 3;
      const slice = data.slice(start, end);
      const total = slice.reduce(
        (acc, item) => ({
          name: quarterNames[q],
          hub: acc.hub + item.hub,
          teamx: acc.teamx + item.teamx,
          total: acc.total + item.total,
          index: q,
        }),
        { name: quarterNames[q], hub: 0, teamx: 0, total: 0, index: q },
      );
      return total;
    });
  }, [data, timeFilter]);

  return (
    <div className="rounded-xl border border-border bg-card p-6">
      <div className="flex items-start justify-between gap-4 mb-6">
        <div>
          <h3 className="font-semibold text-foreground">Umsatz über Zeit</h3>
          <p className="text-sm text-muted-foreground">
            {viewFilter === 'global' ? 'Client Hub + team x kombiniert' : `Nur ${viewLabel}`}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <ToggleGroup
            type="single"
            value={timeFilter}
            onValueChange={(value) => value && setTimeFilter(value as 'year' | 'quarter' | 'month')}
            size="sm"
            className="rounded-md border border-border bg-muted/30 px-1"
          >
            <ToggleGroupItem value="year" aria-label="Jahr">
              Jahr
            </ToggleGroupItem>
            <ToggleGroupItem value="quarter" aria-label="Quartal">
              Quartal
            </ToggleGroupItem>
            <ToggleGroupItem value="month" aria-label="Monat">
              Monat
            </ToggleGroupItem>
          </ToggleGroup>
          <BarChart3 className="w-5 h-5 text-muted-foreground" />
        </div>
      </div>

      <ResponsiveContainer width="100%" height={280}>
        {timeFilter === 'year' ? (
          <LineChart data={displayData}>
            <defs>
              <linearGradient id="hubGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="hsl(215 16% 70%)" />
                <stop offset="100%" stopColor="hsl(215 16% 45%)" />
              </linearGradient>
              <linearGradient id="teamxGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="hsl(330 80% 70%)" />
                <stop offset="100%" stopColor="hsl(330 70% 50%)" />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
            <XAxis
              dataKey="name"
              axisLine={false}
              tickLine={false}
              tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
              tickFormatter={(value) => `${(value / 1000).toFixed(0)}k`}
            />
          <Tooltip
            cursor={false}
              contentStyle={{
                backgroundColor: 'hsl(var(--popover))',
                border: '1px solid hsl(var(--border))',
                borderRadius: '8px',
                color: 'hsl(var(--popover-foreground))',
              }}
              formatter={(value: number, name: string) => [
                formatCurrency(value),
                name === 'hub' ? 'Client Hub' : 'team x',
              ]}
            />
            {viewFilter === 'global' && (
              <Legend
                formatter={(value) => (value === 'hub' ? 'Client Hub' : 'team x')}
                wrapperStyle={{ paddingTop: '10px' }}
              />
            )}
            {(viewFilter === 'global' || viewFilter === 'client-hub') && (
              <Line
                type="monotone"
                dataKey="hub"
                stroke="url(#hubGradient)"
                strokeWidth={3}
                dot={false}
                activeDot={{ r: 6, stroke: 'hsl(215 16% 45%)', strokeWidth: 2, fill: '#fff', filter: 'drop-shadow(0 0 6px rgba(0,0,0,0.35))' }}
              />
            )}
            {(viewFilter === 'global' || viewFilter === 'teamx') && (
              <Line
                type="monotone"
                dataKey="teamx"
                stroke="url(#teamxGradient)"
                strokeWidth={3}
                dot={false}
                activeDot={{ r: 6, stroke: 'hsl(330 70% 50%)', strokeWidth: 2, fill: '#fff', filter: 'drop-shadow(0 0 6px rgba(255,105,180,0.45))' }}
              />
            )}
          </LineChart>
        ) : (
          <BarChart data={displayData}>
            <defs>
              <linearGradient id="hubGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="hsl(215 16% 70%)" />
                <stop offset="100%" stopColor="hsl(215 16% 45%)" />
              </linearGradient>
              <linearGradient id="teamxGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="hsl(330 80% 70%)" />
                <stop offset="100%" stopColor="hsl(330 70% 50%)" />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
            <XAxis
              dataKey="name"
              axisLine={false}
              tickLine={false}
              tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
              tickFormatter={(value) => `${(value / 1000).toFixed(0)}k`}
            />
            <Tooltip
              cursor={false}
              contentStyle={{
                backgroundColor: 'hsl(var(--popover))',
                border: '1px solid hsl(var(--border))',
                borderRadius: '8px',
                color: 'hsl(var(--popover-foreground))',
              }}
              formatter={(value: number, name: string) => [
                formatCurrency(value),
                name === 'hub' ? 'Client Hub' : 'team x',
              ]}
            />
            {viewFilter === 'global' && (
              <Legend
                formatter={(value) => (value === 'hub' ? 'Client Hub' : 'team x')}
                wrapperStyle={{ paddingTop: '10px' }}
              />
            )}
            {(viewFilter === 'global' || viewFilter === 'client-hub') && (
              <Bar
                dataKey="hub"
                stackId="revenue"
                fill="url(#hubGradient)"
                radius={[4, 4, 0, 0]}
                activeBar={{ stroke: 'hsl(215 16% 45%)', strokeWidth: 2, filter: 'drop-shadow(0 0 8px rgba(0,0,0,0.35))' }}
              />
            )}
            {(viewFilter === 'global' || viewFilter === 'teamx') && (
              <Bar
                dataKey="teamx"
                stackId="revenue"
                fill="url(#teamxGradient)"
                radius={[4, 4, 0, 0]}
                activeBar={{ stroke: 'hsl(330 70% 50%)', strokeWidth: 2, filter: 'drop-shadow(0 0 10px rgba(255,105,180,0.45))' }}
              />
            )}
          </BarChart>
        )}
      </ResponsiveContainer>
      <div className="mt-2 text-xs text-muted-foreground">
        Zeitfilter: {timeFilter === 'year' ? 'Jahr' : timeFilter === 'quarter' ? 'Quartal' : 'Monat'} (Mock)
      </div>
    </div>
  );
};
