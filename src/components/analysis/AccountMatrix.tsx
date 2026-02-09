import { useMemo } from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { formatCurrency, type Project } from '@/data/mockData';
import { categorizeProject } from '@/utils/topicExtractor';
import { getClientName } from '@/utils/analyticsEngine';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface AccountMatrixProps {
  projects: Project[];
  onClientSelect?: (clientName: string) => void;
}

const MIN_REVENUE = 5000;

export const AccountMatrix = ({ projects, onClientSelect }: AccountMatrixProps) => {
  const filtered = useMemo(
    () => projects.filter((project) => (Number(project.prognose) || 0) >= MIN_REVENUE),
    [projects],
  );

  const categories = useMemo(() => {
    const set = new Set<string>();
    filtered.forEach((project) => set.add(categorizeProject(project.jobname)));
    return Array.from(set).sort();
  }, [filtered]);

  const clientTotals = useMemo(() => {
    const totals = new Map<string, number>();
    filtered.forEach((project) => {
      const client = getClientName(project.jobname);
      totals.set(client, (totals.get(client) ?? 0) + (Number(project.prognose) || 0));
    });
    return Array.from(totals.entries()).sort((a, b) => b[1] - a[1]).slice(0, 10);
  }, [filtered]);

  const matrix = useMemo(() => {
    const result = new Map<string, Map<string, { total: number; projects: Project[] }>>();
    clientTotals.forEach(([client]) => result.set(client, new Map()));
    filtered.forEach((project) => {
      const client = getClientName(project.jobname);
      if (!result.has(client)) return;
      const category = categorizeProject(project.jobname);
      const row = result.get(client)!;
      const entry = row.get(category) ?? { total: 0, projects: [] };
      entry.total += Number(project.prognose) || 0;
      entry.projects.push(project);
      row.set(category, entry);
    });
    return result;
  }, [clientTotals, filtered]);

  return (
    <Card className="border-border shadow-sm">
      <CardHeader className="border-b pb-3 mb-4 flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-100">
        <div>
          <CardTitle>Account Development Matrix</CardTitle>
          <p className="text-xs text-muted-foreground mt-1">
            Management Summary: Top 10 Kunden nach Umsatz, verteilt auf Leistungsthemen (White Space Analyse).
          </p>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex items-center justify-between mb-3 text-xs text-muted-foreground">
          <span>Top 10 Kunden</span>
          <span>Nur Projekte ≥ 5.000 €</span>
        </div>
        <div className="w-full overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-48">Kunde</TableHead>
                {categories.map((category) => (
                  <TableHead key={category}>{category}</TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {clientTotals.map(([client]) => {
                const row = matrix.get(client) ?? new Map();
                return (
                  <TableRow
                    key={client}
                    className="cursor-pointer hover:bg-muted/30"
                    onClick={() => onClientSelect?.(client)}
                  >
                    <TableCell className="font-medium text-foreground">{client}</TableCell>
                    {categories.map((category) => {
                      const entry = row.get(category);
                      const value = entry?.total ?? 0;
                      const cellClass = value > 0 ? 'bg-emerald-50 text-emerald-700' : 'text-muted-foreground';
                      return (
                        <TableCell key={category} className={cellClass}>
                          {value > 0 ? (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <span className="cursor-help">
                                  {formatCurrency(value)}
                                </span>
                              </TooltipTrigger>
                              <TooltipContent className="max-w-xs text-xs">
                                {entry?.projects.map((project) => project.jobname).join(' · ')}
                              </TooltipContent>
                            </Tooltip>
                          ) : (
                            '—'
                          )}
                        </TableCell>
                      );
                    })}
                  </TableRow>
                );
              })}
              {clientTotals.length === 0 && (
                <TableRow>
                  <TableCell colSpan={categories.length + 1} className="text-sm text-muted-foreground">
                    Keine relevanten Kunden/Projekte gefunden.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
};
