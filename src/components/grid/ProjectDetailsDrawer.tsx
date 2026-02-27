import { TrendingUp, Users } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { type Project, formatCurrency, formatDate } from '@/data/mockData';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { AvatarGroup } from '@/components/shared/AvatarGroup';
import { cn } from '@/lib/utils';

interface ProjectDetailsDrawerProps {
  project: Project | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const ProjectDetailsDrawer = ({
  project,
  open,
  onOpenChange,
}: ProjectDetailsDrawerProps) => {
  if (!project) return null;

  const financials = [
    { label: 'Angebot', value: project.angebot, color: 'text-info' },
    { label: 'Prognose', value: project.prognose, color: 'text-primary' },
    { label: 'Aufwand', value: project.aufwand, color: 'text-warning' },
    { label: 'Rechnungen', value: project.ausgangsrechnungen, color: 'text-success' },
  ];

  const margin = project.prognose - project.aufwand;
  const marginPercent = ((margin / project.prognose) * 100).toFixed(0);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-full sm:max-w-3xl p-0 bg-card max-h-[85vh] overflow-hidden">
        <DialogHeader className="px-6 py-4 border-b border-border">
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs text-muted-foreground">
                  {project.jobnummer}
                </span>
                <StatusBadge status={project.status} size="sm" />
              </div>
              <DialogTitle className="text-lg font-semibold">
                {project.jobname}
              </DialogTitle>
            </div>
          </div>
        </DialogHeader>

        <div className="p-6 space-y-6">
          <h4 className="text-sm font-medium text-muted-foreground flex items-center gap-2">
            <TrendingUp className="w-4 h-4" />
            Übersicht
          </h4>
            {/* Team */}
            <div className="space-y-3">
              <h4 className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <Users className="w-4 h-4" />
                Team
              </h4>
              <div className="flex items-center gap-4">
                <AvatarGroup
                  people={[
                    {
                      name: project.projektManager,
                      initials: project.projektManager.split(' ').map((n) => n[0]).join(''),
                    },
                    {
                      name: project.controller,
                      initials: project.controller.split(' ').map((n) => n[0]).join(''),
                    },
                  ]}
                  size="md"
                />
                <div className="text-sm">
                  <p className="text-foreground">{project.projektManager} (PM)</p>
                  <p className="text-muted-foreground">{project.controller} (Controller)</p>
                </div>
              </div>
            </div>

            <Separator />

            {/* Timeline */}
            <div className="space-y-3">
              <h4 className="text-sm font-medium text-muted-foreground">Zeitraum</h4>
              <div className="flex items-center gap-3">
                <div className="flex-1 text-center p-3 rounded-lg bg-muted/50">
                  <p className="text-xs text-muted-foreground mb-1">Start</p>
                  <p className="font-mono text-sm">{formatDate(project.starttermin)}</p>
                </div>
                <div className="w-8 h-px bg-border" />
                <div className="flex-1 text-center p-3 rounded-lg bg-muted/50">
                  <p className="text-xs text-muted-foreground mb-1">Ende</p>
                  <p className="font-mono text-sm">{formatDate(project.endtermin)}</p>
                </div>
              </div>
            </div>

            <Separator />

            {/* Financials Grid */}
            <div className="space-y-3">
              <h4 className="text-sm font-medium text-muted-foreground">Finanzen</h4>
              <div className="grid grid-cols-2 gap-3">
                {financials.map((item) => (
                  <div
                    key={item.label}
                    className="p-3 rounded-lg bg-muted/50 border border-border"
                  >
                    <p className="text-xs text-muted-foreground mb-1">{item.label}</p>
                    <p className={cn('font-mono text-lg font-semibold', item.color)}>
                      {formatCurrency(item.value)}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Margin */}
            <div className="p-4 rounded-lg bg-gradient-to-br from-success/10 to-transparent border border-success/20">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Marge</p>
                  <p className="font-mono text-xl font-semibold text-success">
                    {formatCurrency(margin)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-muted-foreground">Quote</p>
                  <p className="font-mono text-xl font-semibold text-success">
                    {marginPercent}%
                  </p>
                </div>
              </div>
            </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
