import { useMemo, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import {
  Download,
  FileJson,
  FileSpreadsheet,
  FileText,
  Globe,
  Building2,
  Layers,
  Check,
  Search,
  X,
  ChevronRight,
  ArrowLeft,
} from 'lucide-react';
import { useData } from '@/contexts/DataContext';
import { getClientName } from '@/utils/analyticsEngine';
import { exportProjects, type ExportFormat } from '@/utils/exportUtils';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import type { Project } from '@/data/mockData';

interface ExportModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

type WorkspaceFilter = 'global' | 'client-hub' | 'teamx';
type StatusFilter = Project['status'] | 'all';
type WizardStep = 'filter' | 'format' | 'done';

const STATUS_OPTIONS: { label: string; value: StatusFilter }[] = [
  { label: 'Alle',             value: 'all' },
  { label: 'Sicher',           value: 'Sicher' },
  { label: 'Wahrscheinlich',   value: 'Wahrscheinlich' },
  { label: 'Fraglich',         value: 'Fraglich' },
  { label: 'Kundenpotenzial',  value: 'Kundenpotenzial' },
];

const FORMAT_OPTIONS: {
  label: string;
  value: ExportFormat;
  icon: typeof FileJson;
  description: string;
  recommended?: boolean;
}[] = [
  {
    label: 'Excel (.xlsx)',
    value: 'xlsx',
    icon: FileSpreadsheet,
    description: 'Formatierte Tabelle, direkt in Excel öffnen',
    recommended: true,
  },
  {
    label: 'PDF',
    value: 'pdf',
    icon: FileText,
    description: 'Druckfertige Tabelle im A4-Querformat',
  },
  {
    label: 'CSV',
    value: 'csv',
    icon: FileText,
    description: 'Universell kompatibel – Excel, Google Sheets, etc.',
  },
  {
    label: 'JSON',
    value: 'json',
    icon: FileJson,
    description: 'Vollständige Rohdaten, re-importierbar',
  },
];

export const ExportModal = ({ open, onOpenChange }: ExportModalProps) => {
  const { projects } = useData();
  const { viewFilter: activeWorkspace } = useWorkspace();

  const [step, setStep] = useState<WizardStep>('filter');
  const [workspaceFilter, setWorkspaceFilter] = useState<WorkspaceFilter>(
    activeWorkspace === 'client-hub' || activeWorkspace === 'teamx' ? activeWorkspace : 'global'
  );
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [selectedClients, setSelectedClients] = useState<Set<string>>(new Set());
  const [clientSearch, setClientSearch] = useState('');
  const [format, setFormat] = useState<ExportFormat>('xlsx');

  // Unique client list — grouped by the same logic as PrognoseGrid
  const allClients = useMemo(() => {
    const base = workspaceFilter === 'global'
      ? projects
      : projects.filter(p => p.department === workspaceFilter);
    const names = new Set<string>();
    base.forEach(p => names.add(getClientName(p.jobname)));
    return Array.from(names).sort((a, b) => a.localeCompare(b, 'de'));
  }, [projects, workspaceFilter]);

  const visibleClients = useMemo(() => {
    const q = clientSearch.trim().toLowerCase();
    return q ? allClients.filter(c => c.toLowerCase().includes(q)) : allClients;
  }, [allClients, clientSearch]);

  // Filtered project set
  const filteredProjects = useMemo(() => {
    return projects.filter(p => {
      if (workspaceFilter !== 'global' && p.department !== workspaceFilter) return false;
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (selectedClients.size > 0 && !selectedClients.has(getClientName(p.jobname))) return false;
      return true;
    });
  }, [projects, workspaceFilter, statusFilter, selectedClients]);

  const toggleClient = (name: string) => {
    setSelectedClients(prev => {
      const next = new Set(prev);
      next.has(name) ? next.delete(name) : next.add(name);
      return next;
    });
  };

  const clearClientFilter = () => {
    setSelectedClients(new Set());
    setClientSearch('');
  };

  const handleExport = () => {
    exportProjects({ projects: filteredProjects, format });
    setStep('done');
    setTimeout(() => {
      onOpenChange(false);
    }, 1800);
  };

  const reset = () => {
    setStep('filter');
    setWorkspaceFilter(
      activeWorkspace === 'client-hub' || activeWorkspace === 'teamx' ? activeWorkspace : 'global'
    );
    setStatusFilter('all');
    setSelectedClients(new Set());
    setClientSearch('');
    setFormat('xlsx');
  };

  const handleClose = () => {
    onOpenChange(false);
    setTimeout(reset, 300);
  };

  // ── STEP: done ──────────────────────────────────────────────────────────────
  if (step === 'done') {
    return (
      <Dialog open={open} onOpenChange={handleClose}>
        <DialogContent className="sm:max-w-md">
          <div className="flex flex-col items-center justify-center py-10 gap-3">
            <div className="w-16 h-16 rounded-full bg-emerald-500/20 flex items-center justify-center">
              <Check className="w-8 h-8 text-emerald-500" />
            </div>
            <p className="font-semibold text-foreground">Export gestartet</p>
            <p className="text-sm text-muted-foreground">
              {filteredProjects.length} Projekte als {format.toUpperCase()}
            </p>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      {/* Match ImportModal sizing/layout to avoid card overlap */}
      <DialogContent className="sm:max-w-3xl w-full max-h-[85vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            {step === 'format' && (
              <button onClick={() => setStep('filter')} className="mr-1 text-muted-foreground hover:text-foreground transition-colors">
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <Download className="w-4 h-4 text-primary" />
            Projekte exportieren
            <span className="ml-auto text-xs font-normal text-muted-foreground">
              {step === 'filter' ? '1 / 2 — Filter' : '2 / 2 — Format'}
            </span>
          </DialogTitle>
        </DialogHeader>

        {/* ── STEP 1: FILTER ─────────────────────────────────────────────────── */}
        {step === 'filter' && (
          <div className="flex flex-col gap-5 min-h-0 overflow-auto pr-1">

            {/* Bereich */}
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Bereich</p>
              <div className="grid grid-cols-3 gap-2">
                {([
                  { value: 'global',     label: 'Global',     icon: Globe },
                  { value: 'client-hub', label: 'Client Hub', icon: Building2 },
                  { value: 'teamx',      label: 'team x',     icon: Layers },
                ] as const).map(opt => (
                  <button
                    key={opt.value}
                    onClick={() => {
                      setWorkspaceFilter(opt.value);
                      setSelectedClients(new Set());
                      setClientSearch('');
                    }}
                    className={cn(
                      'flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-medium border transition-all',
                      workspaceFilter === opt.value
                        ? 'bg-primary/10 border-primary text-primary'
                        : 'border-border text-muted-foreground hover:text-foreground hover:border-muted-foreground'
                    )}
                  >
                    <opt.icon className="w-3.5 h-3.5" />
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Status */}
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Status</p>
              <div className="flex flex-wrap gap-1.5">
                {STATUS_OPTIONS.map(opt => {
                  const isActive = statusFilter === opt.value;
                  return (
                    <button
                      key={opt.value}
                      onClick={() => setStatusFilter(opt.value)}
                      className={cn(
                        'px-3 py-1.5 rounded-lg text-xs font-medium border transition-all',
                        isActive
                          ? 'bg-primary text-primary-foreground border-primary shadow-sm'
                          : 'border-border text-muted-foreground hover:border-foreground/40 hover:text-foreground'
                      )}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Kunden */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Kunden
                </p>
                {selectedClients.size > 0 && (
                  <button
                    onClick={clearClientFilter}
                    className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1 transition-colors"
                  >
                    <X className="w-3 h-3" />
                    Auswahl zurücksetzen
                  </button>
                )}
              </div>

              {/* Search */}
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                <Input
                  value={clientSearch}
                  onChange={e => setClientSearch(e.target.value)}
                  placeholder={`${allClients.length} Kunden durchsuchen…`}
                  className="pl-8 h-8 text-xs"
                />
                {clientSearch && (
                  <button
                    onClick={() => setClientSearch('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <ScrollArea className="h-36 rounded-lg border border-border">
                <div className="p-2 space-y-0.5">
                  {visibleClients.length === 0 ? (
                    <p className="py-4 text-center text-xs text-muted-foreground">Keine Kunden gefunden</p>
                  ) : visibleClients.map(client => {
                    const isSelected = selectedClients.has(client);
                    const projectCount = projects.filter(
                      p => getClientName(p.jobname) === client &&
                        (workspaceFilter === 'global' || p.department === workspaceFilter)
                    ).length;
                    return (
                      <button
                        key={client}
                        onClick={() => toggleClient(client)}
                        className={cn(
                          'w-full flex items-center justify-between px-2 py-1.5 rounded-md text-xs transition-all',
                          isSelected
                            ? 'bg-primary/10 text-primary'
                            : 'text-foreground hover:bg-muted/50'
                        )}
                      >
                        <span className="truncate text-left">{client}</span>
                        <span className={cn('shrink-0 ml-2 text-[10px]', isSelected ? 'text-primary' : 'text-muted-foreground')}>
                          {isSelected ? <Check className="w-3 h-3" /> : `${projectCount} Proj.`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </ScrollArea>

              <p className="text-xs text-muted-foreground">
                {selectedClients.size === 0
                  ? 'Alle Kunden eingeschlossen'
                  : `${selectedClients.size} von ${allClients.length} Kunden ausgewählt`}
              </p>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between pt-2 border-t border-border">
              <div className="flex items-center gap-2">
                <span className="text-2xl font-bold text-foreground">{filteredProjects.length}</span>
                <span className="text-sm text-muted-foreground">Projekte</span>
              </div>
              <Button
                onClick={() => setStep('format')}
                disabled={filteredProjects.length === 0}
                className="gap-2"
              >
                Weiter
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}

        {/* ── STEP 2: FORMAT ─────────────────────────────────────────────────── */}
        {step === 'format' && (
          <div className="flex flex-col gap-5 min-h-0 overflow-auto pr-1">

            {/* Summary badge row */}
            <div className="flex flex-wrap gap-2">
              <Badge variant="secondary" className="gap-1 text-xs">
                {workspaceFilter === 'global' ? 'Global' : workspaceFilter === 'client-hub' ? 'Client Hub' : 'team x'}
              </Badge>
              {statusFilter !== 'all' && (
                <Badge variant="outline" className="text-xs">{statusFilter}</Badge>
              )}
              {selectedClients.size > 0 && (
                <Badge variant="outline" className="text-xs">{selectedClients.size} Kunden</Badge>
              )}
              <Badge className="ml-auto text-xs">{filteredProjects.length} Projekte</Badge>
            </div>

            {/* Format cards */}
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Format wählen</p>
              {/* Use minmax(0,1fr) to prevent grid-item overflow/overlap */}
              <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-2">
                {FORMAT_OPTIONS.map(opt => {
                  const Icon = opt.icon;
                  const isActive = format === opt.value;
                  return (
                    <button
                      key={opt.value}
                      onClick={() => setFormat(opt.value)}
                      className={cn(
                        // IMPORTANT: grid items need min-w-0, otherwise they can overflow and overlap in CSS Grid
                        // Avoid w-full here: percentage widths on grid items can resolve against the grid container.
                        'min-w-0 justify-self-stretch relative flex flex-col gap-2 rounded-xl border p-3 text-left transition-all overflow-hidden',
                        isActive
                          ? 'bg-primary/10 border-primary shadow-sm'
                          : 'border-border hover:border-foreground/30 bg-card'
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <div className={cn(
                          'w-8 h-8 rounded-lg flex items-center justify-center',
                          isActive ? 'bg-primary/20' : 'bg-muted'
                        )}>
                          <Icon className={cn('w-4 h-4', isActive ? 'text-primary' : 'text-muted-foreground')} />
                        </div>
                        {isActive && (
                          <div className="w-4 h-4 rounded-full bg-primary flex items-center justify-center">
                            <Check className="w-2.5 h-2.5 text-primary-foreground" />
                          </div>
                        )}
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                          <span className={cn('font-semibold text-sm min-w-0', isActive ? 'text-primary' : 'text-foreground')}>
                            {opt.label}
                          </span>
                          {opt.recommended && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 font-medium">
                              Empfohlen
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-muted-foreground mt-0.5 leading-tight">{opt.description}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Preview */}
            <div className="rounded-lg border border-border overflow-hidden">
              <div className="bg-muted/40 px-3 py-1.5 flex items-center justify-between">
                <span className="text-xs text-muted-foreground font-medium">
                  Vorschau (erste {Math.min(4, filteredProjects.length)})
                </span>
              </div>
              <div className="divide-y divide-border">
                {filteredProjects.slice(0, 4).map(p => (
                  <div key={p.id} className="flex items-center gap-3 px-3 py-2">
                    <span className="font-mono text-[11px] text-muted-foreground w-28 shrink-0">{p.jobnummer}</span>
                    <span className="text-xs text-foreground truncate flex-1">{p.jobname}</span>
                    <span className={cn('text-[10px] font-medium shrink-0', {
                      'text-emerald-600': p.status === 'Sicher',
                      'text-blue-500': p.status === 'Wahrscheinlich',
                      'text-amber-600': p.status === 'Fraglich',
                      'text-muted-foreground': p.status === 'Kundenpotenzial',
                    })}>
                      {p.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Footer */}
            <div className="flex gap-2 pt-2 border-t border-border">
              <Button variant="outline" onClick={() => setStep('filter')} className="gap-2">
                <ArrowLeft className="w-4 h-4" />
                Zurück
              </Button>
              <Button onClick={handleExport} className="flex-1 gap-2">
                <Download className="w-4 h-4" />
                {filteredProjects.length} Projekte als {format.toUpperCase()} exportieren
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
