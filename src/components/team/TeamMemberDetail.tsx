import { useMemo } from 'react';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { formatCurrency, type Project, type TeamMember } from '@/data/mockData';

interface TeamMemberDetailProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  member: TeamMember | null;
  projects: Project[];
}

const CONSULTANTS_POOL = [
  'Alex P.',
  'Mila R.',
  'Jonas K.',
  'Lea M.',
  'David S.',
  'Nora T.',
  'Sam W.',
  'Eva L.',
];

const pickConsultants = (seed: string, count: number) => {
  const hash = seed.split('').reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
  const rotated = [...CONSULTANTS_POOL.slice(hash % CONSULTANTS_POOL.length), ...CONSULTANTS_POOL];
  return rotated.slice(0, count);
};

const getUtilization = (seed: string) => {
  const hash = seed.split('').reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
  return 55 + (hash % 40);
};

export const TeamMemberDetail = ({ open, onOpenChange, member, projects }: TeamMemberDetailProps) => {
  const relatedProjects = useMemo(() => {
    if (!member) return [];
    return projects.filter(
      (p) => p.projektManager === member.name || p.controller === member.name,
    );
  }, [member, projects]);

  const totalForecast = relatedProjects.reduce((sum, p) => sum + p.prognose, 0);
  const utilization = member ? getUtilization(member.name) : 0;
  const consultants = member && member.role === 'PM' ? pickConsultants(member.name, 3) : [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-full sm:max-w-xl max-h-[85vh] overflow-hidden flex flex-col">
        {member ? (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                {member.name}
                <Badge variant="outline" className="text-xs">
                  {member.role === 'PM' ? 'Projekt Manager' : 'Controller'}
                </Badge>
                <Badge
                  variant="outline"
                  className={cn(
                    "text-xs",
                    member.department === 'client-hub'
                      ? 'border-primary/40 bg-primary/10 text-primary'
                      : 'border-purple-500/40 bg-purple-500/10 text-purple-500',
                  )}
                >
                  {member.department === 'client-hub' ? 'Client Hub' : 'team x'}
                </Badge>
              </DialogTitle>
            </DialogHeader>

            <div className="space-y-6 overflow-auto pr-1 flex-1 min-h-0">
              <div className="rounded-lg border border-border p-4">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-foreground">Aktuelle Auslastung</span>
                  <Badge variant="secondary" className="text-[10px] px-1.5 py-0 font-normal text-muted-foreground">
                    Beispieldaten
                  </Badge>
                </div>
                <div className="mt-2">
                  <Progress value={utilization} className="h-2" />
                  <div className="mt-1 text-xs text-muted-foreground">{utilization}% ausgelastet</div>
                </div>
              </div>

            <div className="space-y-2">
              <div className="text-sm font-medium text-foreground">Zugeordnete Projekte</div>
              <div className="rounded-lg border border-border overflow-hidden">
                <div className="bg-muted/40 px-3 py-2 text-xs font-medium text-muted-foreground">
                  {relatedProjects.length} Projekte · {formatCurrency(totalForecast)} Forecast
                </div>
                <div className="max-h-64 overflow-auto divide-y divide-border">
                  {relatedProjects.length === 0 ? (
                    <div className="p-4 text-sm text-muted-foreground">Keine zugeordneten Projekte gefunden.</div>
                  ) : (
                    relatedProjects.map((p) => (
                      <div key={p.id} className="p-3 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="font-mono text-xs text-muted-foreground">{p.jobnummer}</div>
                          <div className="truncate text-sm font-medium">{p.jobname}</div>
                          <div className="text-xs text-muted-foreground">
                            {p.projektManager} · {p.controller} · {p.status}
                          </div>
                        </div>
                        <div className="shrink-0 text-sm font-mono">{formatCurrency(p.prognose)}</div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

              {member.role === 'PM' && (
                <div className="space-y-2">
                  <div className="text-sm font-medium text-foreground">Team/Consultants</div>
                  <div className="flex flex-wrap gap-2">
                    {consultants.map((name) => (
                      <Badge key={name} variant="secondary">
                        {name}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="text-sm text-muted-foreground">Kein Teammitglied ausgewählt.</div>
        )}
      </DialogContent>
    </Dialog>
  );
};
