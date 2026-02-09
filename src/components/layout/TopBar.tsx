import { useEffect, useMemo, useRef, useState } from 'react';
import { Search, Bell, Command, Upload, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ImportModal } from '@/components/import/ImportModal';
import { useWorkspace, type ViewFilter } from '@/contexts/WorkspaceContext';
import { useData } from '@/contexts/DataContext';
import { useAuth } from '@/contexts/AuthContext';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useLocation, useNavigate } from 'react-router-dom';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command as CommandListRoot, CommandEmpty, CommandGroup, CommandItem, CommandList, CommandSeparator } from '@/components/ui/command';
import { cn } from '@/lib/utils';

interface TopBarProps {
  title: string;
  subtitle?: string;
  showGlobalFilter?: boolean;
}

export const TopBar = ({ title, subtitle, showGlobalFilter = true }: TopBarProps) => {
  const [importModalOpen, setImportModalOpen] = useState(false);
  const { viewLabel, viewFilter, setViewFilter } = useWorkspace();
  const { globalSearchQuery, setGlobalSearchQuery, clearGlobalSearch, getFilteredProjects, getFilteredTeamMembers, dataMode, switchDataMode } = useData();
  const { role } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchOpen, setSearchOpen] = useState(false);
  const originPathRef = useRef<string>('/');
  const prevQueryRef = useRef<string>('');
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const hasQuery = globalSearchQuery.trim().length > 0;

  useEffect(() => {
    const prev = prevQueryRef.current;
    if (prev.trim().length === 0 && hasQuery) {
      originPathRef.current = location.pathname || '/';
    }
    prevQueryRef.current = globalSearchQuery;
  }, [globalSearchQuery, hasQuery, location.pathname]);

  const projectResults = useMemo(() => {
    if (!hasQuery) return [];
    return getFilteredProjects(viewFilter).slice(0, 6);
  }, [getFilteredProjects, hasQuery, viewFilter]);

  const teamResults = useMemo(() => {
    if (!hasQuery) return [];
    return getFilteredTeamMembers(viewFilter).slice(0, 6);
  }, [getFilteredTeamMembers, hasQuery, viewFilter]);

  const clearAndReturn = () => {
    clearGlobalSearch();
    setSearchOpen(false);
    const origin = originPathRef.current || '/';
    navigate(origin);
    // Keep focus behavior predictable
    requestAnimationFrame(() => searchInputRef.current?.focus());
  };
  
  const notifications = [
    { id: 1, title: 'Import abgeschlossen', message: '12 Projekte aktualisiert', time: 'vor 5 Min.', href: '/data-history' },
    { id: 2, title: 'Neue Prognose', message: 'BMW Kampagne aktualisiert', time: 'vor 1 Std.', href: '/projects' },
  ];

  return (
    <>
      <header className="relative z-30 flex items-start justify-between gap-4 px-6 py-3 border-b border-border bg-background/80 backdrop-blur-sm">
        {/* Left: Title */}
        <div className="flex flex-col gap-2 min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-semibold text-foreground">{title}</h1>
            <Badge variant="outline" className="text-xs font-normal">
              {viewLabel}
            </Badge>
          </div>
          {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
          {showGlobalFilter && (
            <div className="flex flex-wrap items-center gap-3">
              <div className="w-44">
                <Select value={viewFilter} onValueChange={(v) => setViewFilter(v as ViewFilter)}>
                  <SelectTrigger className="h-8 text-xs bg-white dark:bg-slate-950">
                    <SelectValue placeholder="Filter wählen" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="global">Global (Alles)</SelectItem>
                    <SelectItem value="client-hub">Client Hub</SelectItem>
                  <SelectItem value="teamx">Team x</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {role === 'Global Admin' && (
                <div className="flex items-center rounded-md border border-border bg-muted/30 p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => switchDataMode('real')}
                    className={`px-2 py-1 rounded ${dataMode === 'real' ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
                  >
                    Echte Daten
                  </button>
                  <button
                    type="button"
                    onClick={() => switchDataMode('mock')}
                    className={`px-2 py-1 rounded ${dataMode === 'mock' ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
                  >
                    Mock Daten
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-3">
          {/* Global Search */}
          <Popover open={searchOpen && hasQuery} onOpenChange={setSearchOpen} modal={false}>
            <PopoverTrigger asChild>
              <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                ref={searchInputRef}
                placeholder="Suchen (Projekte & Team)..."
                value={globalSearchQuery}
                onChange={(e) => {
                  setGlobalSearchQuery(e.target.value);
                  setSearchOpen(true);
                }}
                onFocus={() => setSearchOpen(true)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && hasQuery) {
                    event.preventDefault();
                    setSearchOpen(true);
                    if (projectResults.length > 0) {
                      navigate('/projects');
                    } else if (teamResults.length > 0) {
                      navigate('/team');
                    } else {
                      navigate('/projects');
                    }
                  }
                }}
                className={cn(
                  "w-72 pl-9 pr-20 h-9 bg-muted/50 border-border focus:bg-card",
                  hasQuery && "rounded-b-none",
                )}
              />

              {/* Clear (X) */}
              {hasQuery && (
                <button
                  type="button"
                  onClick={clearAndReturn}
                  className="absolute right-12 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground hover:bg-muted"
                  aria-label="Suche löschen"
                >
                  <X className="w-4 h-4" />
                </button>
              )}

              {/* Hint */}
              <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-muted text-muted-foreground text-xs">
                <Command className="w-3 h-3" />
                <span>K</span>
              </div>
            </div>
            </PopoverTrigger>

            <PopoverContent
              align="start"
              sideOffset={4}
              className="w-72 p-0"
              onOpenAutoFocus={(e) => e.preventDefault()}
            >
              <CommandListRoot className="rounded-md border-0">
                <CommandList>
                  <CommandEmpty>Keine Treffer</CommandEmpty>

                  <CommandGroup heading={`Projekte (${getFilteredProjects(viewFilter).length})`}>
                    {projectResults.map((p) => (
                      <CommandItem
                        key={p.id}
                        value={`${p.jobnummer} ${p.jobname}`}
                        onSelect={() => {
                          navigate('/projects');
                          setSearchOpen(false);
                        }}
                      >
                        <div className="flex w-full items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="truncate font-mono text-xs text-muted-foreground">{p.jobnummer}</div>
                            <div className="truncate text-sm">{p.jobname}</div>
                          </div>
                          <Badge
                            variant="outline"
                            className={cn(
                              "shrink-0 text-[10px] px-1.5 py-0.5",
                              p.department === 'client-hub'
                                ? 'border-primary/40 bg-primary/10 text-primary'
                                : 'border-purple-500/40 bg-purple-500/10 text-purple-500',
                            )}
                          >
                            {p.department === 'client-hub' ? 'Hub' : 'TMX'}
                          </Badge>
                        </div>
                      </CommandItem>
                    ))}
                  </CommandGroup>

                  <CommandSeparator />

                  <CommandGroup heading={`Team (${getFilteredTeamMembers(viewFilter).length})`}>
                    {teamResults.map((m) => (
                      <CommandItem
                        key={m.id}
                        value={`${m.name} ${m.role}`}
                        onSelect={() => {
                          navigate('/team');
                          setSearchOpen(false);
                        }}
                      >
                        <div className="flex w-full items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="truncate text-sm font-medium">{m.name}</div>
                            <div className="truncate text-xs text-muted-foreground">{m.role}</div>
                          </div>
                          <Badge variant="secondary" className="shrink-0 text-[10px]">
                            {m.department === 'client-hub' ? 'Hub' : 'TMX'}
                          </Badge>
                        </div>
                      </CommandItem>
                    ))}
                  </CommandGroup>
                </CommandList>
              </CommandListRoot>
            </PopoverContent>
          </Popover>

          {/* Primary Import Button - High Contrast */}
          {role !== 'Team Lead' && (
            <Button
              onClick={() => setImportModalOpen(true)}
              className="gap-2 bg-primary hover:bg-primary/90 text-primary-foreground font-medium shadow-md"
            >
              <Upload className="w-4 h-4" />
              Daten importieren
            </Button>
          )}

          {/* Notifications */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="relative">
                <Bell className="w-5 h-5" />
                {notifications.length > 0 && (
                  <span className="absolute top-1 right-1 w-2 h-2 bg-primary rounded-full" />
                )}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-80">
              <DropdownMenuLabel className="flex items-center justify-between">
                Benachrichtigungen
                <Badge variant="secondary" className="text-xs">
                  {notifications.length}
                </Badge>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              {notifications.map((notification) => (
                <DropdownMenuItem
                  key={notification.id}
                  className="flex flex-col items-start gap-1 py-3 cursor-pointer"
                  onSelect={() => navigate(notification.href)}
                >
                  <span className="font-medium text-sm">{notification.title}</span>
                  <span className="text-xs text-muted-foreground">{notification.message}</span>
                  <span className="text-xs text-muted-foreground/70">{notification.time}</span>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      {role !== 'Team Lead' && (
        <ImportModal open={importModalOpen} onOpenChange={setImportModalOpen} />
      )}
    </>
  );
};
