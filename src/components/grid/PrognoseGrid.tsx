import { useMemo, useRef, useState } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import {
  Search, Filter, ChevronDown, ChevronRight, X, Download,
  Globe, Building2, Layers, StickyNote, MessageSquare,
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuCheckboxItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { type Project } from '@/data/mockData';
import { formatCurrencyEUR, formatDateDE } from '@/utils/formatters';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { AvatarGroup } from '@/components/shared/AvatarGroup';
import { ProjectDetailsDrawer } from './ProjectDetailsDrawer';
import { useWorkspace, ViewFilter } from '@/contexts/WorkspaceContext';
import { cn } from '@/lib/utils';
import { useData } from '@/contexts/DataContext';
import { ProjectCommentsSheet } from '@/components/projects/ProjectCommentsSheet';
import { CustomerNotesSheet } from '@/components/projects/CustomerNotesSheet';
import { getClientName } from '@/utils/analyticsEngine';

const MONTHS = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
const MONTH_KEYS: Array<keyof Project['monthly']> = ['jan', 'feb', 'mar', 'apr', 'mai', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dez'];

const GRID_COLS = 'grid-cols-[280px_90px_100px_120px_90px_180px_140px_140px_repeat(12,70px)]';

const viewOptions: { id: ViewFilter; label: string; icon: typeof Globe }[] = [
  { id: 'global', label: 'Alle', icon: Globe },
  { id: 'client-hub', label: 'Client Hub', icon: Building2 },
  { id: 'teamx', label: 'team x', icon: Layers },
];

interface CustomerGroup {
  name: string;
  projects: Project[];
  totalPrognose: number;
  totalAngebot: number;
  statusCounts: { sicher: number; wahrscheinlich: number; fraglich: number; kundenpotenzial: number };
}

type VirtualRow =
  | { type: 'group'; key: string; group: CustomerGroup }
  | { type: 'project'; key: string; project: Project };

const CUSTOMER_ROW_HEIGHT = 50;
const PROJECT_ROW_HEIGHT = 58;

interface PrognoseGridProps {
  onExportClick?: () => void;
  showExport?: boolean;
}

export const PrognoseGrid = ({ onExportClick, showExport = false }: PrognoseGridProps) => {
  const { viewFilter, setViewFilter } = useWorkspace();
  const {
    globalSearchQuery, setGlobalSearchQuery, getFilteredProjects,
    clearGlobalSearch, isProjectRisky, comments, customerNotes,
  } = useData();
  const [statusFilter, setStatusFilter] = useState<string[]>([]);
  const [pmFilter, setPmFilter] = useState<string[]>([]);
  const [controllerFilter, setControllerFilter] = useState<string[]>([]);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [collapsedCustomers, setCollapsedCustomers] = useState<Set<string>>(new Set());
  const [customerNotesOpen, setCustomerNotesOpen] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<string | null>(null);

  // Filter projects by view filter first
  const departmentFilteredProjects = useMemo(() => {
    return getFilteredProjects(viewFilter);
  }, [getFilteredProjects, viewFilter]);

  const uniquePMs = useMemo(() => [...new Set(departmentFilteredProjects.map((p) => p.projektManager))], [departmentFilteredProjects]);
  const uniqueControllers = useMemo(() => [...new Set(departmentFilteredProjects.map((p) => p.controller))], [departmentFilteredProjects]);

  const derivedMonthlyMap = useMemo(() => {
    const map = new Map<string, number[]>();
    departmentFilteredProjects.forEach((project) => {
      const baseValues = MONTH_KEYS.map((key) => project.monthly[key] ?? 0);
      const total = baseValues.reduce((sum, value) => sum + value, 0);
      if (total > 0) {
        map.set(project.id, baseValues);
        return;
      }
      const start = new Date(project.starttermin);
      const end = new Date(project.endtermin);
      if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
        map.set(project.id, baseValues);
        return;
      }
      const startIndex = start.getMonth();
      const endIndex = end.getMonth();
      if (endIndex < startIndex) {
        map.set(project.id, baseValues);
        return;
      }
      const activeMonths = Math.max(1, endIndex - startIndex + 1);
      const perMonth = project.prognose / activeMonths;
      const derived = MONTH_KEYS.map((_, idx) => (idx >= startIndex && idx <= endIndex ? perMonth : 0));
      map.set(project.id, derived);
    });
    return map;
  }, [departmentFilteredProjects]);

  const maxMonthlyValue = useMemo(() => {
    const values = Array.from(derivedMonthlyMap.values()).flat();
    return Math.max(1, ...values);
  }, [derivedMonthlyMap]);

  const filteredProjects = useMemo(() => {
    return departmentFilteredProjects.filter((project) => {
      const matchesSearch =
        globalSearchQuery.trim() === '' ||
        project.jobname.toLowerCase().includes(globalSearchQuery.toLowerCase()) ||
        project.jobnummer.toLowerCase().includes(globalSearchQuery.toLowerCase()) ||
        project.projektManager.toLowerCase().includes(globalSearchQuery.toLowerCase()) ||
        project.controller.toLowerCase().includes(globalSearchQuery.toLowerCase());

      const matchesStatus =
        statusFilter.length === 0 || statusFilter.includes(project.status);

      const matchesPM =
        pmFilter.length === 0 || pmFilter.includes(project.projektManager);

      const matchesController =
        controllerFilter.length === 0 || controllerFilter.includes(project.controller);

      return matchesSearch && matchesStatus && matchesPM && matchesController;
    });
  }, [departmentFilteredProjects, globalSearchQuery, statusFilter, pmFilter, controllerFilter]);

  // Group projects by customer
  const customerGroups = useMemo((): CustomerGroup[] => {
    const groupMap = new Map<string, Project[]>();
    filteredProjects.forEach((project) => {
      const clientName = getClientName(project.jobname);
      const existing = groupMap.get(clientName) ?? [];
      existing.push(project);
      groupMap.set(clientName, existing);
    });

    return Array.from(groupMap.entries())
      .map(([name, projects]) => ({
        name,
        projects,
        totalPrognose: projects.reduce((sum, p) => sum + p.prognose, 0),
        totalAngebot: projects.reduce((sum, p) => sum + p.angebot, 0),
        statusCounts: {
          sicher: projects.filter((p) => p.status === 'Sicher').length,
          wahrscheinlich: projects.filter((p) => p.status === 'Wahrscheinlich').length,
          fraglich: projects.filter((p) => p.status === 'Fraglich').length,
          kundenpotenzial: projects.filter((p) => p.status === 'Kundenpotenzial').length,
        },
      }))
      .sort((a, b) => b.totalPrognose - a.totalPrognose);
  }, [filteredProjects]);

  const virtualRows = useMemo<VirtualRow[]>(() => {
    const rows: VirtualRow[] = [];
    customerGroups.forEach((group) => {
      rows.push({ type: 'group', key: `group-${group.name}`, group });
      if (!collapsedCustomers.has(group.name)) {
        group.projects.forEach((project) => {
          rows.push({
            type: 'project',
            key: `project-${project.id}`,
            project,
          });
        });
      }
    });
    return rows;
  }, [customerGroups, collapsedCustomers]);

  const verticalScrollRef = useRef<HTMLDivElement | null>(null);
  const rowVirtualizer = useVirtualizer({
    count: virtualRows.length,
    getScrollElement: () => verticalScrollRef.current,
    estimateSize: (index) => (virtualRows[index]?.type === 'group' ? CUSTOMER_ROW_HEIGHT : PROJECT_ROW_HEIGHT),
    overscan: 12,
  });

  const hasActiveFilters =
    globalSearchQuery.trim() !== '' || statusFilter.length > 0 || pmFilter.length > 0 || controllerFilter.length > 0;

  const clearFilters = () => {
    clearGlobalSearch();
    setStatusFilter([]);
    setPmFilter([]);
    setControllerFilter([]);
  };

  const handleRowClick = (project: Project) => {
    setSelectedProject(project);
    setDrawerOpen(true);
  };

  const toggleCustomer = (customerName: string) => {
    setCollapsedCustomers((prev) => {
      const next = new Set(prev);
      if (next.has(customerName)) {
        next.delete(customerName);
      } else {
        next.add(customerName);
      }
      return next;
    });
  };

  const openCustomerNotes = (customerName: string) => {
    setSelectedCustomer(customerName);
    setCustomerNotesOpen(true);
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 flex-1">
          {/* View Switcher */}
          <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-muted/50 border border-border">
            {viewOptions.map((option) => {
              const Icon = option.icon;
              const isActive = viewFilter === option.id;
              return (
                <button
                  key={option.id}
                  onClick={() => setViewFilter(option.id)}
                  className={cn(
                    'flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all',
                    isActive
                      ? 'bg-background text-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  <Icon className={cn(
                    'w-3.5 h-3.5',
                    isActive && option.id === 'global' && 'text-success',
                    isActive && option.id === 'client-hub' && 'text-primary',
                    isActive && option.id === 'teamx' && 'text-purple-500'
                  )} />
                  {option.label}
                </button>
              );
            })}
          </div>

          {/* Search */}
          <div className="relative w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Suchen (global)..."
              value={globalSearchQuery}
              onChange={(e) => setGlobalSearchQuery(e.target.value)}
              className="pl-9 bg-muted/50"
            />
          </div>

          {/* Status Filter */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="gap-2">
                <Filter className="w-4 h-4" />
                Status
                {statusFilter.length > 0 && (
                  <span className="ml-1 px-1.5 py-0.5 rounded bg-primary/20 text-primary text-xs">
                    {statusFilter.length}
                  </span>
                )}
                <ChevronDown className="w-3 h-3 opacity-50" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuLabel>Status filtern</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {['Sicher', 'Wahrscheinlich', 'Fraglich', 'Kundenpotenzial'].map((status) => (
                <DropdownMenuCheckboxItem
                  key={status}
                  checked={statusFilter.includes(status)}
                  onCheckedChange={(checked) => {
                    setStatusFilter(
                      checked
                        ? [...statusFilter, status]
                        : statusFilter.filter((s) => s !== status)
                    );
                  }}
                >
                  {status}
                </DropdownMenuCheckboxItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* PM Filter */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="gap-2">
                Projekt Manager
                {pmFilter.length > 0 && (
                  <span className="ml-1 px-1.5 py-0.5 rounded bg-primary/20 text-primary text-xs">
                    {pmFilter.length}
                  </span>
                )}
                <ChevronDown className="w-3 h-3 opacity-50" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuLabel>PM filtern</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {uniquePMs.map((pm) => (
                <DropdownMenuCheckboxItem
                  key={pm}
                  checked={pmFilter.includes(pm)}
                  onCheckedChange={(checked) => {
                    setPmFilter(
                      checked ? [...pmFilter, pm] : pmFilter.filter((p) => p !== pm)
                    );
                  }}
                >
                  {pm}
                </DropdownMenuCheckboxItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Controller Filter */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="gap-2">
                Controller
                {controllerFilter.length > 0 && (
                  <span className="ml-1 px-1.5 py-0.5 rounded bg-primary/20 text-primary text-xs">
                    {controllerFilter.length}
                  </span>
                )}
                <ChevronDown className="w-3 h-3 opacity-50" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuLabel>Controller filtern</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {uniqueControllers.map((controller) => (
                <DropdownMenuCheckboxItem
                  key={controller}
                  checked={controllerFilter.includes(controller)}
                  onCheckedChange={(checked) => {
                    setControllerFilter(
                      checked
                        ? [...controllerFilter, controller]
                        : controllerFilter.filter((c) => c !== controller)
                    );
                  }}
                >
                  {controller}
                </DropdownMenuCheckboxItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Clear Filters */}
          {hasActiveFilters && (
            <Button variant="ghost" size="sm" onClick={clearFilters} className="gap-1 text-muted-foreground">
              <X className="w-3 h-3" />
              Filter zurücksetzen
            </Button>
          )}

          {/* Export */}
          {showExport && onExportClick && (
            <Button variant="outline" size="sm" className="gap-2 ml-auto" onClick={onExportClick}>
              <StickyNote className="w-4 h-4 hidden" />
              <Download className="w-4 h-4" />
              Exportieren
            </Button>
          )}
        </div>

      </div>

      {/* Data Grid */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <ScrollArea className="w-full">
          <div className="min-w-[1700px]">
            {/* Header */}
            <div className="sticky top-0 z-20 bg-muted/50 border-b border-border">
              <div className={cn('grid text-xs font-medium text-muted-foreground', GRID_COLS)}>
                <div className="sticky left-0 z-30 bg-muted/50 px-4 py-3 border-r border-border">
                  Projekt
                </div>
                <div className="px-3 py-3">Abteilung</div>
                <div className="px-3 py-3">Team</div>
                <div className="px-3 py-3">Status</div>
                <div className="px-3 py-3">Notizen</div>
                <div className="px-3 py-3">Zeitraum</div>
                <div className="px-3 py-3 text-right">Prognose</div>
                <div className="px-3 py-3 text-right border-r border-border">Angebot</div>
                {MONTHS.map((month) => (
                  <div key={month} className="px-2 py-3 text-center">
                    {month}
                  </div>
                ))}
              </div>
            </div>

            {/* Body - Virtualized (Customer groups + projects) */}
            <div ref={verticalScrollRef} className="max-h-[68vh] overflow-y-auto">
              <div
                className="relative"
                style={{ height: `${rowVirtualizer.getTotalSize()}px` }}
              >
                {rowVirtualizer.getVirtualItems().map((virtualRow) => {
                  const row = virtualRows[virtualRow.index];
                  if (!row) return null;

                  if (row.type === 'group') {
                    const { group } = row;
                    const isCollapsed = collapsedCustomers.has(group.name);
                    const noteCount = customerNotes[group.name]?.length ?? 0;
                    const latestNotes = (customerNotes[group.name] ?? []).slice(0, 3);

                    return (
                      <div
                        key={row.key}
                        style={{
                          position: 'absolute',
                          top: 0,
                          left: 0,
                          width: '100%',
                          height: `${virtualRow.size}px`,
                          transform: `translateY(${virtualRow.start}px)`,
                        }}
                      >
                        <div
                          className="sticky left-0 z-10 flex h-[50px] items-center gap-3 px-4 py-2.5 bg-muted/70 border-y border-border cursor-pointer hover:bg-muted/90 transition-colors"
                          onClick={() => toggleCustomer(group.name)}
                        >
                          {isCollapsed ? (
                            <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-muted-foreground shrink-0" />
                          )}

                          <span className="text-sm font-semibold text-foreground">
                            {group.name}
                          </span>
                          {noteCount > 0 && (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <button
                                  type="button"
                                  onClick={(event) => event.stopPropagation()}
                                  className="inline-flex h-6 w-6 items-center justify-center rounded-md text-amber-600 hover:bg-amber-500/15"
                                  aria-label="Kundennotizen anzeigen"
                                >
                                  <StickyNote className="w-3.5 h-3.5" />
                                </button>
                              </TooltipTrigger>
                              <TooltipContent side="bottom" align="start" className="max-w-sm">
                                <div className="space-y-1.5 text-xs">
                                  <p className="font-medium text-foreground">Letzte Notizen</p>
                                  {latestNotes.map((note) => (
                                    <div key={note.id} className="rounded border border-border bg-background/80 p-2">
                                      <p className="font-medium text-foreground">{note.author}</p>
                                      <p className="text-muted-foreground line-clamp-2">{note.text}</p>
                                    </div>
                                  ))}
                                </div>
                              </TooltipContent>
                            </Tooltip>
                          )}

                          <Badge variant="secondary" className="text-xs">
                            {group.projects.length} {group.projects.length === 1 ? 'Projekt' : 'Projekte'}
                          </Badge>
                          {noteCount > 0 && (
                            <Badge variant="outline" className="text-xs border-amber-500/40 bg-amber-500/10 text-amber-600">
                              {noteCount} Notiz{noteCount === 1 ? '' : 'en'}
                            </Badge>
                          )}

                          {group.statusCounts.sicher > 0 && (
                            <Badge variant="outline" className="text-xs border-emerald-500/50 bg-emerald-500/10 text-emerald-500">
                              {group.statusCounts.sicher} Sicher
                            </Badge>
                          )}
                          {group.statusCounts.wahrscheinlich > 0 && (
                            <Badge variant="outline" className="text-xs border-amber-500/50 bg-amber-500/10 text-amber-500">
                              {group.statusCounts.wahrscheinlich} Wahrsch.
                            </Badge>
                          )}
                          {group.statusCounts.fraglich > 0 && (
                            <Badge variant="outline" className="text-xs border-red-500/50 bg-red-500/10 text-red-500">
                              {group.statusCounts.fraglich} Fraglich
                            </Badge>
                          )}
                          {group.statusCounts.kundenpotenzial > 0 && (
                            <Badge variant="outline" className="text-xs border-blue-500/50 bg-blue-500/10 text-blue-400">
                              {group.statusCounts.kundenpotenzial} Potenzial
                            </Badge>
                          )}

                          <div className="flex-1" />

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openCustomerNotes(group.name);
                            }}
                            className={cn(
                              "inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs border transition-colors",
                              noteCount > 0
                                ? "border-amber-500/30 bg-amber-500/10 text-amber-600 hover:bg-amber-500/20"
                                : "border-border text-muted-foreground hover:text-foreground hover:bg-muted"
                            )}
                          >
                            <StickyNote className="w-3.5 h-3.5" />
                            Notiz hinzufuegen
                          </button>

                          <span className="font-mono text-sm font-semibold text-foreground whitespace-nowrap">
                            {formatCurrencyEUR(group.totalPrognose)}
                          </span>

                          <span className="font-mono text-xs text-muted-foreground whitespace-nowrap">
                            Angebot: {formatCurrencyEUR(group.totalAngebot)}
                          </span>
                        </div>
                      </div>
                    );
                  }

                  const { project } = row;
                  const monthValues = derivedMonthlyMap.get(project.id) ?? MONTH_KEYS.map((key) => project.monthly[key] ?? 0);
                  const commentCount = comments[project.id]?.length ?? 0;

                  return (
                    <div
                      key={row.key}
                      style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        width: '100%',
                        height: `${virtualRow.size}px`,
                        transform: `translateY(${virtualRow.start}px)`,
                      }}
                    >
                      <div
                        onClick={() => handleRowClick(project)}
                        className={cn('grid h-[58px] border-b border-border table-row-interactive', GRID_COLS)}
                      >
                        <div className="sticky left-0 z-10 bg-card px-4 py-3 border-r border-border pl-10">
                          <div className="flex flex-col">
                            <span className="font-mono text-xs text-muted-foreground">
                              {project.jobnummer}
                            </span>
                            <span className="text-sm font-medium text-foreground truncate">
                              {project.jobname}
                            </span>
                          </div>
                        </div>

                        <div className="px-3 py-3 flex items-center">
                          <Badge
                            variant="outline"
                            className={cn(
                              'text-xs font-medium',
                              project.department === 'client-hub'
                                ? 'border-primary/50 bg-primary/10 text-primary'
                                : 'border-purple-500/50 bg-purple-500/10 text-purple-400'
                            )}
                          >
                            {project.department === 'client-hub' ? 'Hub' : 'TMX'}
                          </Badge>
                        </div>

                        <div className="px-3 py-3 flex items-center">
                          <AvatarGroup
                            people={[
                              { name: project.projektManager, initials: project.projektManager.split(' ').map(n => n[0]).join('') },
                              { name: project.controller, initials: project.controller.split(' ').map(n => n[0]).join('') },
                            ]}
                          />
                        </div>

                        <div className="px-3 py-3 flex items-center">
                          <div className="flex items-center gap-2">
                            <StatusBadge status={project.status} size="sm" />
                            {isProjectRisky(project.jobnummer) && (
                              <Badge variant="destructive" className="text-[10px] px-1.5 py-0.5">
                                Risk
                              </Badge>
                            )}
                          </div>
                        </div>

                        <div className="px-3 py-3 flex items-center">
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              setSelectedProject(project);
                              setCommentsOpen(true);
                            }}
                            className={cn(
                              "inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs border",
                              commentCount > 0
                                ? "border-primary/30 bg-primary/10 text-primary"
                                : "border-border text-muted-foreground hover:text-foreground"
                            )}
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                            {commentCount > 0 ? commentCount : '–'}
                          </button>
                        </div>

                        <div className="px-3 py-3 flex items-center">
                          <span className="text-xs text-muted-foreground whitespace-nowrap">
                            {formatDateDE(project.starttermin)} - {formatDateDE(project.endtermin)}
                          </span>
                        </div>

                        <div className="px-3 py-3 flex flex-col items-end justify-center">
                          <span className="font-mono text-sm font-semibold text-foreground whitespace-nowrap">
                            {formatCurrencyEUR(project.prognose)}
                          </span>
                        </div>

                        <div className="px-3 py-3 flex flex-col items-end justify-center border-r border-border">
                          <span className="font-mono text-xs text-muted-foreground">
                            {formatCurrencyEUR(project.angebot)}
                          </span>
                        </div>

                        {monthValues.map((value, idx) => (
                          <div
                            key={idx}
                            className="px-1 py-3 flex items-center justify-center relative"
                          >
                            {value > 0 && (
                              <>
                                <div
                                  className={cn(
                                    "absolute inset-x-1 bottom-1 rounded-sm",
                                    project.department === 'client-hub' ? 'bg-primary/20' : 'bg-purple-500/20'
                                  )}
                                  style={{
                                    height: `${Math.max(4, (value / maxMonthlyValue) * 100)}%`,
                                    maxHeight: 'calc(100% - 8px)',
                                  }}
                                />
                                <span className="relative font-mono text-xs text-foreground">
                                  {(value / 1000).toFixed(0)}k
                                </span>
                              </>
                            )}
                            {value === 0 && (
                              <span className="text-xs text-muted-foreground/50">–</span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Footer Totals */}
            <div className="sticky bottom-0 bg-muted/50 border-t border-border">
              <div className={cn('grid text-xs font-medium', GRID_COLS)}>
                <div className="sticky left-0 z-30 bg-muted/50 px-4 py-3 border-r border-border">
                  <span className="text-muted-foreground">
                    {customerGroups.length} Kunden / {filteredProjects.length} Projekte
                  </span>
                </div>
                <div className="px-3 py-3" />
                <div className="px-3 py-3" />
                <div className="px-3 py-3" />
                <div className="px-3 py-3" />
                <div className="px-3 py-3" />
                <div className="px-3 py-3 text-right">
                  <span className="font-mono font-semibold text-foreground">
                    {formatCurrencyEUR(filteredProjects.reduce((sum, p) => sum + p.prognose, 0))}
                  </span>
                </div>
                <div className="px-3 py-3 text-right border-r border-border">
                  <span className="font-mono text-muted-foreground">
                    {formatCurrencyEUR(filteredProjects.reduce((sum, p) => sum + p.angebot, 0))}
                  </span>
                </div>
                {MONTHS.map((_, idx) => {
                  const total = filteredProjects.reduce((sum, p) => {
                    const values = derivedMonthlyMap.get(p.id);
                    return sum + (values?.[idx] ?? 0);
                  }, 0);
                  return (
                    <div key={idx} className="px-1 py-3 text-center">
                      {total > 0 && (
                        <span className="font-mono text-foreground">
                          {(total / 1000).toFixed(0)}k
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>
      </div>

      {/* Details Drawer */}
      <ProjectDetailsDrawer
        project={selectedProject}
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
      />

      <ProjectCommentsSheet
        open={commentsOpen}
        onOpenChange={setCommentsOpen}
        project={selectedProject}
      />

      <CustomerNotesSheet
        open={customerNotesOpen}
        onOpenChange={setCustomerNotesOpen}
        customerName={selectedCustomer}
      />
    </div>
  );
};
