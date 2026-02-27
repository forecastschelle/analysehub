import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, FileSpreadsheet, Check, Plus, RefreshCw, Trash2, Building2, Layers, AlertCircle, Clock } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { ScrollArea } from '@/components/ui/scroll-area';
import { formatCurrency } from '@/data/mockData';
import { cn } from '@/lib/utils';
import { useData } from '@/contexts/DataContext';
import { parseExcelFile, calculateChanges, type ImportChange } from '@/utils/excelParser';
import { parseHistoricalRevenueFile, type HistoricalParseResult } from '@/utils/historicalRevenueParser';

interface ImportModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

type ImportStep = 'source' | 'upload' | 'changes' | 'complete';
type ImportSource = 'client-hub' | 'teamx' | 'historical';

interface ImportSummary {
  added: number;
  updated: number;
  unchanged: number;
  total: number;
}

export const ImportModal = ({ open, onOpenChange }: ImportModalProps) => {
  const { projects, importProjects, importHistoricalRevenue } = useData();

  const [step, setStep] = useState<ImportStep>('source');
  const [source, setSource] = useState<ImportSource | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Parsed data (project import)
  const [parsedProjects, setParsedProjects] = useState<any[]>([]);
  const [changes, setChanges] = useState<ImportChange[]>([]);
  const [fileName, setFileName] = useState<string>('');
  const [importSummary, setImportSummary] = useState<ImportSummary | null>(null);
  const [metadataYear, setMetadataYear] = useState<string | undefined>(undefined);

  // Parsed data (historical revenue import)
  const [historicalResult, setHistoricalResult] = useState<HistoricalParseResult | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = async (file: File) => {
    if (!source) return;

    setError(null);
    setUploading(true);
    setUploadProgress(0);
    setFileName(file.name);

    // Progress animation
    const progressInterval = setInterval(() => {
      setUploadProgress((prev) => Math.min(prev + 15, 90));
    }, 100);

    try {
      if (source === 'historical') {
        const result = await parseHistoricalRevenueFile(file);
        clearInterval(progressInterval);
        setUploadProgress(100);
        setHistoricalResult(result);

        if (result.rows.length === 0) {
          setError('Keine Umsatzdaten gefunden. Stelle sicher, dass die Sheets nach Jahreszahl benannt sind (z.B. "2024").');
          setUploading(false);
          setUploadProgress(0);
          return;
        }

        setTimeout(() => {
          setUploading(false);
          setStep('changes');
        }, 300);
      } else {
        // Parse Excel file (project import)
        const result = await parseExcelFile(file, source);

        clearInterval(progressInterval);
        setUploadProgress(100);

        setParsedProjects(result.projects);
        setMetadataYear(result.metadata.year);

        // Calculate changes compared to existing projects
        const filteredExisting = projects.filter(p => p.department === source);
        const detectedChanges = calculateChanges(result.projects, filteredExisting);

        // Filter out unchanged for display
        const relevantChanges = detectedChanges.filter(c => c.type !== 'unchanged');
        setChanges(relevantChanges);

        // Summary
        const summary: ImportSummary = {
          added: detectedChanges.filter(c => c.type === 'new').length,
          updated: detectedChanges.filter(c => c.type === 'updated').length,
          unchanged: detectedChanges.filter(c => c.type === 'unchanged').length,
          total: result.projects.length,
        };
        setImportSummary(summary);

        setTimeout(() => {
          setUploading(false);
          setStep('changes');
        }, 300);
      }
    } catch (err: any) {
      clearInterval(progressInterval);
      setUploading(false);
      setUploadProgress(0);
      setError(err.message || 'Fehler beim Verarbeiten der Datei');
      console.error('Parse error:', err);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file && (file.name.endsWith('.xlsx') || file.name.endsWith('.xls'))) {
      handleFileSelect(file);
    } else {
      setError('Bitte nur .xlsx oder .xls Dateien verwenden');
    }
  };

  const handleConfirmImport = () => {
    if (source === 'historical' && historicalResult) {
      importHistoricalRevenue(historicalResult.rows);
      setStep('complete');
      setTimeout(() => {
        onOpenChange(false);
        resetModal();
      }, 2500);
      return;
    }

    if (!source || source === 'historical' || parsedProjects.length === 0) return;

    // Import durchführen
    const result = importProjects(parsedProjects, source, fileName, metadataYear);
    setImportSummary(result);

    setStep('complete');
    setTimeout(() => {
      onOpenChange(false);
      resetModal();
    }, 2500);
  };

  const resetModal = () => {
    setStep('source');
    setSource(null);
    setUploadProgress(0);
    setUploading(false);
    setError(null);
    setParsedProjects([]);
    setChanges([]);
    setFileName('');
    setImportSummary(null);
    setMetadataYear(undefined);
    setHistoricalResult(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const sourceLabel = source === 'client-hub' ? 'Client Hub' : source === 'historical' ? 'Umsatzdaten' : 'team x';

  return (
    <Dialog open={open} onOpenChange={(isOpen) => {
      onOpenChange(isOpen);
      if (!isOpen) resetModal();
    }}>
      <DialogContent className="sm:max-w-3xl w-full max-h-[85vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Upload className="w-5 h-5 text-primary" />
            Daten importieren
            {source && step !== 'source' && (
              <span className={cn(
                "ml-2 px-2 py-0.5 rounded text-xs font-medium",
                source === 'client-hub'
                  ? 'bg-primary/20 text-primary'
                  : source === 'historical'
                    ? 'bg-amber-500/20 text-amber-600'
                    : 'bg-purple-500/20 text-purple-400'
              )}>
                {sourceLabel}
              </span>
            )}
          </DialogTitle>
        </DialogHeader>

        {/* Hidden file input */}
        <input
          ref={fileInputRef}
          type="file"
          accept=".xlsx,.xls"
          className="hidden"
          onChange={handleFileInputChange}
        />

        <AnimatePresence mode="wait">
          {/* Step 1: Source Selection */}
          {step === 'source' && (
            <motion.div
              key="source"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="space-y-4"
            >
              <p className="text-sm text-muted-foreground">
                Für welche Abteilung möchtest du Daten importieren?
              </p>

              <div className="grid grid-cols-3 gap-4">
                <button
                  onClick={() => setSource('client-hub')}
                  className={cn(
                    'p-6 rounded-xl border-2 transition-all text-left',
                    source === 'client-hub'
                      ? 'border-primary bg-primary/10'
                      : 'border-border hover:border-primary/50 hover:bg-muted/50'
                  )}
                >
                  <div className="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center mb-4">
                    <Building2 className="w-6 h-6 text-primary" />
                  </div>
                  <h4 className="font-semibold text-foreground mb-1">Client Hub</h4>
                  <p className="text-xs text-muted-foreground">
                    Projektdaten mit Jobnummer, Prognose und monatlicher Verteilung
                  </p>
                </button>

                <button
                  onClick={() => setSource('teamx')}
                  className={cn(
                    'p-6 rounded-xl border-2 transition-all text-left',
                    source === 'teamx'
                      ? 'border-purple-500 bg-purple-500/10'
                      : 'border-border hover:border-purple-500/50 hover:bg-muted/50'
                  )}
                >
                  <div className="w-12 h-12 rounded-xl bg-purple-500/20 flex items-center justify-center mb-4">
                    <Layers className="w-6 h-6 text-purple-400" />
                  </div>
                  <h4 className="font-semibold text-foreground mb-1">team x</h4>
                  <p className="text-xs text-muted-foreground">
                    Projektdaten (IDs werden mit TMX- prefixiert)
                  </p>
                </button>

                <button
                  onClick={() => setSource('historical')}
                  className={cn(
                    'p-6 rounded-xl border-2 transition-all text-left',
                    source === 'historical'
                      ? 'border-amber-500 bg-amber-500/10'
                      : 'border-border hover:border-amber-500/50 hover:bg-muted/50'
                  )}
                >
                  <div className="w-12 h-12 rounded-xl bg-amber-500/20 flex items-center justify-center mb-4">
                    <Clock className="w-6 h-6 text-amber-500" />
                  </div>
                  <h4 className="font-semibold text-foreground mb-1">Umsatzdaten Vorjahre</h4>
                  <p className="text-xs text-muted-foreground">
                    Historische Abrechnungsdaten pro Kunde und Jahr
                  </p>
                </button>
              </div>

              <button
                type="button"
                className="w-full h-11 px-4 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                onClick={() => setStep('upload')}
                disabled={!source}
              >
                Weiter
              </button>
            </motion.div>
          )}

          {/* Step 2: File Upload */}
          {step === 'upload' && (
            <motion.div
              key="upload"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="space-y-4"
            >
              {source === 'historical' && (
                <div className="rounded-lg bg-amber-500/10 border border-amber-500/20 p-3 text-sm text-amber-700 dark:text-amber-400">
                  Excel-Datei mit Sheets pro Jahr (z.B. "2024", "2025"). Spalte A = Kunde, Spalten C-N = Monate 1-12, Spalte O = Gesamt.
                </div>
              )}
              <div
                onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={cn(
                  'border-2 border-dashed rounded-xl p-12 text-center cursor-pointer transition-all',
                  dragOver
                    ? source === 'client-hub'
                      ? 'border-primary bg-primary/5'
                      : source === 'historical'
                        ? 'border-amber-500 bg-amber-500/5'
                        : 'border-purple-500 bg-purple-500/5'
                    : 'border-border hover:border-muted-foreground'
                )}
              >
                {uploading ? (
                  <div className="space-y-4">
                    <FileSpreadsheet className={cn(
                      "w-12 h-12 mx-auto animate-pulse",
                      source === 'client-hub' ? 'text-primary' : source === 'historical' ? 'text-amber-500' : 'text-purple-400'
                    )} />
                    <Progress value={uploadProgress} className="w-48 mx-auto" />
                    <p className="text-sm text-muted-foreground">
                      {uploadProgress < 90 ? 'Verarbeite Datei...' : 'Analysiere Daten...'}
                    </p>
                  </div>
                ) : (
                  <>
                    <FileSpreadsheet className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                    <p className="font-medium text-foreground mb-1">
                      .xlsx Datei hierher ziehen
                    </p>
                    <p className="text-sm text-muted-foreground">
                      oder klicken zum Auswählen
                    </p>
                  </>
                )}
              </div>

              {/* Error Message */}
              {error && (
                <div className="flex items-center gap-2 p-3 rounded-lg bg-destructive/10 text-destructive">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <p className="text-sm">{error}</p>
                </div>
              )}

              <Button
                type="button"
                variant="outline"
                className="w-full h-11"
                onClick={() => {
                  setStep('source');
                  setError(null);
                }}
              >
                Zurück
              </Button>
            </motion.div>
          )}

          {/* Step 3: Changes Review */}
          {step === 'changes' && source === 'historical' && historicalResult && (
            <motion.div
              key="changes-historical"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="space-y-4 min-h-0 flex flex-col"
            >
              <div>
                <p className="text-sm font-medium text-foreground">{fileName}</p>
                <p className="text-xs text-muted-foreground">
                  {historicalResult.customerCount} Kunden über {historicalResult.years.length} Jahre importiert
                </p>
              </div>

              <div className="rounded-lg bg-muted/50 p-4 space-y-2 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Jahre</span>
                  <span className="font-mono text-foreground">{historicalResult.years.join(', ')}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Kunden</span>
                  <span className="font-mono text-foreground">{historicalResult.customerCount}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Datensätze</span>
                  <span className="font-mono text-foreground">{historicalResult.rows.length}</span>
                </div>
              </div>

              <ScrollArea className="flex-1 min-h-0 rounded-lg border border-border max-h-60">
                <div className="p-2 pr-3 space-y-1">
                  {Array.from(new Set(historicalResult.rows.map(r => r.customerName))).map(name => {
                    const rows = historicalResult.rows.filter(r => r.customerName === name);
                    const totalSum = rows.reduce((s, r) => s + r.total, 0);
                    return (
                      <div key={name} className="flex items-center justify-between p-2 rounded-lg bg-amber-500/5">
                        <div>
                          <span className="text-sm font-medium text-foreground">{name}</span>
                          <span className="text-xs text-muted-foreground ml-2">
                            ({rows.map(r => r.year).join(', ')})
                          </span>
                        </div>
                        <span className="text-xs font-mono text-muted-foreground">
                          {formatCurrency(totalSum)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </ScrollArea>

              <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-border mt-4">
                <Button
                  type="button"
                  variant="outline"
                  className="w-full sm:flex-1 h-11"
                  onClick={() => {
                    setStep('upload');
                    setHistoricalResult(null);
                  }}
                >
                  Zurück
                </Button>
                <Button
                  type="button"
                  className="w-full sm:flex-1 h-11 bg-emerald-500 hover:bg-emerald-600 text-white flex items-center justify-center gap-2 text-sm"
                  onClick={handleConfirmImport}
                >
                  <Check className="w-4 h-4" />
                  {historicalResult.rows.length} Einträge importieren
                </Button>
              </div>
            </motion.div>
          )}

          {step === 'changes' && source !== 'historical' && (
            <motion.div
              key="changes"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="space-y-4 min-h-0 flex flex-col"
            >
              {/* Summary Header */}
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-foreground">
                    {fileName}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {importSummary?.total} Projekte gefunden
                  </p>
                </div>
                <div className="flex items-center gap-3 text-xs">
                  <span className="flex items-center gap-1">
                    <div className="w-2 h-2 rounded-full bg-success" />
                    <span className="text-muted-foreground">Neu ({importSummary?.added})</span>
                  </span>
                  <span className="flex items-center gap-1">
                    <div className={cn(
                      "w-2 h-2 rounded-full",
                      source === 'client-hub' ? 'bg-primary' : 'bg-purple-500'
                    )} />
                    <span className="text-muted-foreground">Update ({importSummary?.updated})</span>
                  </span>
                </div>
              </div>

              {/* Changes List */}
              <ScrollArea className="flex-1 min-h-0 rounded-lg border border-border">
                <div className="p-2 pr-3 space-y-2">
                  {changes.length === 0 ? (
                    <div className="p-8 text-center text-muted-foreground">
                      <Check className="w-8 h-8 mx-auto mb-2 text-success" />
                      <p className="text-sm">Keine Änderungen erkannt</p>
                      <p className="text-xs mt-1">Alle Projekte sind bereits aktuell</p>
                    </div>
                  ) : (
                    changes.map((change) => (
                      <div
                        key={change.id}
                        className={cn(
                          'flex items-center gap-3 p-3 rounded-lg',
                          change.type === 'new'
                            ? 'bg-success/10'
                            : source === 'client-hub'
                              ? 'bg-primary/10'
                              : 'bg-purple-500/10'
                        )}
                      >
                        <div className={cn(
                          'w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0',
                          change.type === 'new'
                            ? 'bg-success/20'
                            : source === 'client-hub'
                              ? 'bg-primary/20'
                              : 'bg-purple-500/20'
                        )}>
                          {change.type === 'new' ? (
                            <Plus className="w-4 h-4 text-success" />
                          ) : (
                            <RefreshCw className={cn(
                              "w-4 h-4",
                              source === 'client-hub' ? 'text-primary' : 'text-purple-400'
                            )} />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs text-muted-foreground">
                              {change.jobnummer}
                            </span>
                            <span className="text-sm font-medium truncate">
                              {change.jobname}
                            </span>
                          </div>
                          {change.field && (
                            <p className="text-xs text-muted-foreground mt-0.5">
                              {change.field}:{' '}
                              <span className="text-destructive line-through">
                                {typeof change.oldValue === 'number'
                                  ? formatCurrency(change.oldValue)
                                  : change.oldValue}
                              </span>
                              {' → '}
                              <span className="text-success font-medium">
                                {typeof change.newValue === 'number'
                                  ? formatCurrency(change.newValue)
                                  : change.newValue}
                              </span>
                            </p>
                          )}
                          {change.type === 'new' && (
                            <p className="text-xs text-success mt-0.5">
                              Neues Projekt wird hinzugefügt
                            </p>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </ScrollArea>

              <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-border mt-4">
                <Button
                  type="button"
                  variant="outline"
                  className="w-full sm:flex-1 h-11"
                  onClick={() => {
                    setStep('upload');
                    setParsedProjects([]);
                    setChanges([]);
                  }}
                >
                  Zurück
                </Button>
                <Button
                  type="button"
                  className="w-full sm:flex-1 h-11 bg-emerald-500 hover:bg-emerald-600 text-white disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-sm"
                  onClick={handleConfirmImport}
                  disabled={changes.length === 0}
                >
                  <Check className="w-4 h-4" />
                  {changes.length} Änderungen importieren
                </Button>
              </div>
            </motion.div>
          )}

          {/* Step 4: Complete */}
          {step === 'complete' && (
            <motion.div
              key="complete"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="py-8 text-center"
            >
              <div className={cn(
                "w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4",
                source === 'client-hub' ? 'bg-primary/20' : source === 'historical' ? 'bg-amber-500/20' : 'bg-purple-500/20'
              )}>
                <Check className={cn(
                  "w-8 h-8",
                  source === 'client-hub' ? 'text-primary' : source === 'historical' ? 'text-amber-500' : 'text-purple-400'
                )} />
              </div>
              <h3 className="font-semibold text-lg mb-1">Import erfolgreich!</h3>
              {source === 'historical' && historicalResult ? (
                <p className="text-sm text-muted-foreground">
                  {historicalResult.customerCount} Kunden über {historicalResult.years.length} Jahre importiert
                </p>
              ) : (
                <>
                  <p className="text-sm text-muted-foreground">
                    {importSummary?.added} neu, {importSummary?.updated} aktualisiert
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    in {sourceLabel}
                  </p>
                  <p className="text-xs text-amber-600 mt-2">
                    Kundennotizen bleiben erhalten und werden nicht ueberschrieben.
                  </p>
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </DialogContent>
    </Dialog>
  );
};
