import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { History, FileSpreadsheet, ChevronRight, Plus, RefreshCw, Trash2, Building2, Layers, User, Calendar, FileText } from 'lucide-react';
import { AppLayout } from '@/components/layout/AppLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { Button } from '@/components/ui/button';
import { formatDateTime, type ImportHistoryEntry, type ImportChange } from '@/data/mockData';
import { cn } from '@/lib/utils';
import { useData } from '@/contexts/DataContext';
import { formatCurrencyEUR } from '@/utils/formatters';

const DataHistory = () => {
  const [selectedImport, setSelectedImport] = useState<ImportHistoryEntry | null>(null);
  const {
    importHistory,
    snapshots,
    historyYear,
    historySnapshotId,
    setHistoryYear,
    setHistorySnapshotId,
    clearHistoryView,
  } = useData();

  const last30DaysCount = useMemo(() => {
    const now = new Date();
    const cutoff = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    return importHistory.filter((entry) => new Date(entry.date) >= cutoff).length;
  }, [importHistory]);

  const mostActiveProject = useMemo(() => {
    const countMap = new Map<string, number>();
    importHistory.forEach((entry) => {
      entry.changes.forEach((change) => {
        const key = change.jobname || change.jobnummer;
        countMap.set(key, (countMap.get(key) ?? 0) + 1);
      });
    });
    const sorted = Array.from(countMap.entries()).sort((a, b) => b[1] - a[1]);
    return sorted[0]?.[0] ?? '–';
  }, [importHistory]);

  const availableYears = useMemo(() => {
    const years = Array.from(new Set(snapshots.map((snapshot) => snapshot.year)));
    return years.sort((a, b) => Number(b) - Number(a));
  }, [snapshots]);

  const uploads = useMemo(() => {
    return [...snapshots].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [snapshots]);

  return (
    <AppLayout title="Datenhistorie" subtitle="Übersicht aller Importe und Änderungen">
      <div className="space-y-6">
        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-4 rounded-xl border border-border bg-card"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-warning/20 flex items-center justify-center">
                <RefreshCw className="w-5 h-5 text-warning" />
              </div>
              <div>
                <p className="text-2xl font-semibold text-foreground">{last30DaysCount}</p>
                <p className="text-sm text-muted-foreground">Änderungen (30 Tage)</p>
              </div>
            </div>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
            className="p-4 rounded-xl border border-border bg-card"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-info/20 flex items-center justify-center">
                <FileText className="w-5 h-5 text-info" />
              </div>
              <div>
                <p className="text-lg font-semibold text-foreground truncate max-w-[240px]">{mostActiveProject}</p>
                <p className="text-sm text-muted-foreground">Aktivstes Projekt</p>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-4 rounded-xl border border-border bg-card"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary/20 flex items-center justify-center">
                <FileSpreadsheet className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-semibold text-foreground">{importHistory.length}</p>
                <p className="text-sm text-muted-foreground">Importe gesamt</p>
              </div>
            </div>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
            className="p-4 rounded-xl border border-border bg-card"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-success/20 flex items-center justify-center">
                <RefreshCw className="w-5 h-5 text-success" />
              </div>
              <div>
                <p className="text-2xl font-semibold text-foreground">
                  {importHistory.reduce((sum, i) => sum + i.changesCount, 0)}
                </p>
                <p className="text-sm text-muted-foreground">Änderungen gesamt</p>
              </div>
            </div>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="p-4 rounded-xl border border-border bg-card"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-info/20 flex items-center justify-center">
                <Calendar className="w-5 h-5 text-info" />
              </div>
              <div>
                <p className="text-2xl font-semibold text-foreground">
                  {formatDateTime(importHistory[0]?.date || '').split(',')[0]}
                </p>
                <p className="text-sm text-muted-foreground">Letzter Import</p>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Data View Controls */}
        <div className="rounded-xl border border-border bg-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-foreground">Datenansicht</h3>
              <p className="text-sm text-muted-foreground">Jahr oder Upload auswählen, um die Dashboards umzuschalten.</p>
            </div>
            {(historyYear || historySnapshotId) && (
              <Button variant="outline" size="sm" onClick={clearHistoryView}>
                Aktuelle Ansicht
              </Button>
            )}
          </div>

          <div className="space-y-3">
            <div className="text-xs uppercase text-muted-foreground">Jahre</div>
            <div className="flex flex-wrap gap-2">
              {availableYears.map((year) => (
                <Button
                  key={year}
                  size="sm"
                  variant={historyYear === year ? 'default' : 'outline'}
                  onClick={() => setHistoryYear(year)}
                >
                  {year}
                </Button>
              ))}
              {availableYears.length === 0 && (
                <span className="text-sm text-muted-foreground">Keine Jahre verfügbar.</span>
              )}
            </div>
          </div>

          <div className="space-y-3">
            <div className="text-xs uppercase text-muted-foreground">Uploads</div>
            <div className="space-y-2">
              {uploads.map((upload) => (
                <button
                  key={upload.id}
                  type="button"
                  onClick={() => setHistorySnapshotId(upload.id)}
                  className={cn(
                    'w-full rounded-lg border px-3 py-2 text-left text-sm transition-colors',
                    historySnapshotId === upload.id
                      ? 'border-primary/50 bg-primary/10 text-primary'
                      : 'border-border hover:bg-muted/50'
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium truncate">{upload.fileName}</span>
                    <span className="text-xs text-muted-foreground">{formatDateTime(upload.date)}</span>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    Jahr {upload.year} · {upload.source === 'client-hub' ? 'Client Hub' : 'team x'}
                  </div>
                </button>
              ))}
              {uploads.length === 0 && (
                <span className="text-sm text-muted-foreground">Noch keine Uploads gespeichert.</span>
              )}
            </div>
          </div>
        </div>

        {/* Import Timeline */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <History className="w-5 h-5 text-muted-foreground" />
              Import-Verlauf
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <ScrollArea className="h-[500px]">
              <div className="divide-y divide-border">
                {importHistory.map((entry, index) => (
                  <motion.button
                    key={entry.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.05 }}
                    onClick={() => setSelectedImport(entry)}
                    className="w-full flex items-center gap-4 p-4 hover:bg-muted/50 transition-colors text-left"
                  >
                    {/* Timeline indicator */}
                    <div className="flex flex-col items-center">
                      <div className={cn(
                        'w-3 h-3 rounded-full',
                        entry.source === 'client-hub' ? 'bg-primary' : 'bg-info'
                      )} />
                      {index < importHistory.length - 1 && (
                        <div className="w-0.5 h-full bg-border mt-1" />
                      )}
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-medium text-foreground truncate">
                          {entry.fileName}
                        </span>
                        <Badge variant={entry.source === 'client-hub' ? 'default' : 'secondary'} className="text-xs">
                          {entry.source === 'client-hub' ? (
                            <><Building2 className="w-3 h-3 mr-1" /> Client Hub</>
                          ) : (
                            <><Layers className="w-3 h-3 mr-1" /> team x</>
                          )}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {formatDateTime(entry.date)}
                        </span>
                        <span className="flex items-center gap-1">
                          <User className="w-3 h-3" />
                          {entry.user}
                        </span>
                        <span className="flex items-center gap-1">
                          <FileText className="w-3 h-3" />
                          {entry.changesCount} Änderungen
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {entry.snapshotId && (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={(event) => {
                            event.stopPropagation();
                            setHistorySnapshotId(entry.snapshotId || null);
                          }}
                        >
                          Datenstand öffnen
                        </Button>
                      )}
                      <ChevronRight className="w-5 h-5 text-muted-foreground flex-shrink-0" />
                    </div>
                  </motion.button>
                ))}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      </div>

      {/* Diff Report Dialog */}
      <Dialog open={!!selectedImport} onOpenChange={() => setSelectedImport(null)}>
        <DialogContent className="w-[500px] sm:max-w-[500px]">
          {selectedImport && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <FileSpreadsheet className="w-5 h-5 text-primary" />
                  Import-Details
                </DialogTitle>
              </DialogHeader>
              
              <div className="mt-6 space-y-6">
                {/* Import Info */}
                <div className="space-y-3">
                  <div className="p-3 rounded-lg bg-muted/50">
                    <p className="text-sm font-medium text-foreground mb-2">
                      {selectedImport.fileName}
                    </p>
                    <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {formatDateTime(selectedImport.date)}
                      </span>
                      <span className="flex items-center gap-1">
                        <User className="w-3 h-3" />
                        {selectedImport.user}
                      </span>
                    </div>
                  </div>
                  <Badge variant={selectedImport.source === 'client-hub' ? 'default' : 'secondary'}>
                    {selectedImport.source === 'client-hub' ? 'Client Hub' : 'team x'}
                  </Badge>
                </div>

                <Separator />

                {/* Changes Legend */}
                <div className="flex items-center gap-4 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <div className="w-2 h-2 rounded-full bg-success" /> Neu
                  </span>
                  <span className="flex items-center gap-1">
                    <div className="w-2 h-2 rounded-full bg-primary" /> Geändert
                  </span>
                  <span className="flex items-center gap-1">
                    <div className="w-2 h-2 rounded-full bg-destructive" /> Gelöscht
                  </span>
                </div>

                {/* Changes List */}
                <ScrollArea className="h-[400px]">
                  <div className="space-y-2">
                    {selectedImport.changes.map((change) => (
                      <ChangeItem key={change.id} change={change} />
                    ))}
                  </div>
                </ScrollArea>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
};

const ChangeItem = ({ change }: { change: ImportChange }) => {
  const getIcon = () => {
    switch (change.type) {
      case 'new':
        return <Plus className="w-4 h-4 text-success" />;
      case 'deleted':
        return <Trash2 className="w-4 h-4 text-destructive" />;
      default:
        return <RefreshCw className="w-4 h-4 text-primary" />;
    }
  };

  const getBgColor = () => {
    switch (change.type) {
      case 'new':
        return 'bg-success/10';
      case 'deleted':
        return 'bg-destructive/10';
      default:
        return 'bg-primary/10';
    }
  };

  const getIconBgColor = () => {
    switch (change.type) {
      case 'new':
        return 'bg-success/20';
      case 'deleted':
        return 'bg-destructive/20';
      default:
        return 'bg-primary/20';
    }
  };

  return (
    <div className={cn('flex items-start gap-3 p-3 rounded-lg', getBgColor())}>
      <div className={cn('w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0', getIconBgColor())}>
        {getIcon()}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs text-muted-foreground">
            {change.jobnummer}
          </span>
        </div>
        <p className="text-sm font-medium truncate mt-0.5">
          {change.jobname}
        </p>
        {change.field && (
          <div className="mt-2 p-2 rounded bg-background/50 text-xs">
            <span className="text-muted-foreground">{change.field}:</span>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-destructive line-through">
                {typeof change.oldValue === 'number' 
                  ? formatCurrencyEUR(change.oldValue) 
                  : change.oldValue}
              </span>
              <span className="text-muted-foreground">→</span>
              <span className="text-success font-medium">
                {typeof change.newValue === 'number' 
                  ? formatCurrencyEUR(change.newValue) 
                  : change.newValue}
              </span>
            </div>
          </div>
        )}
        {change.type === 'new' && !change.field && (
          <p className="text-xs text-success mt-1">Neues Projekt hinzugefügt</p>
        )}
        {change.type === 'deleted' && (
          <p className="text-xs text-destructive mt-1">Projekt entfernt</p>
        )}
      </div>
    </div>
  );
};

export default DataHistory;
