import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Settings as SettingsIcon, Database, Shield, Bell, Palette, Globe, HardDrive, Download, Upload, CheckCircle2, AlertTriangle, Users } from 'lucide-react';
import { AppLayout } from '@/components/layout/AppLayout';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { useData } from '@/contexts/DataContext';
import type { DatabaseSchema } from '@/contexts/DataContext';
import { useAuth } from '@/contexts/AuthContext';
import type { UserRole } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';
import { isElectron } from '@/utils/storage';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';

const Settings = () => {
  const { resetToEmptyData, resetToMockData, switchDataMode, dataMode, exportData, importData } = useData();
  const { role, setRole, userName, setUserName } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [profileName, setProfileName] = useState(userName);
  const [importPreview, setImportPreview] = useState<{
    data: DatabaseSchema;
    projects: number;
    teamMembers: number;
    snapshots: number;
    fileName: string;
  } | null>(null);
  const [importSuccess, setImportSuccess] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [dataDir, setDataDir] = useState<string | null>(null);

  const isElectronApp = useMemo(() => isElectron(), []);

  useEffect(() => {
    setProfileName(userName);
  }, [userName]);

  useEffect(() => {
    if (!isElectronApp) return;
    window.electronAPI?.db.getDataDir().then((dir) => setDataDir(dir)).catch(() => setDataDir(null));
  }, [isElectronApp]);

  const handleExport = () => {
    const data = exportData();
    const json = JSON.stringify(data, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const date = new Date().toISOString().slice(0, 10);
    const a = document.createElement('a');
    a.href = url;
    a.download = `forecast-analyse-backup-${date}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError(null);
    setImportSuccess(false);

    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(ev.target?.result as string);
        // Validate schema
        if (!parsed.projects || !Array.isArray(parsed.projects)) {
          setImportError('Ungültige Datei: "projects"-Array fehlt.');
          return;
        }
        if (!parsed.settings?.version) {
          setImportError('Ungültige Datei: Versions-Information fehlt.');
          return;
        }
        setImportPreview({
          data: parsed as DatabaseSchema,
          projects: parsed.projects.length,
          teamMembers: parsed.teamMembers?.length ?? 0,
          snapshots: parsed.snapshots?.length ?? 0,
          fileName: file.name,
        });
      } catch {
        setImportError('Datei konnte nicht gelesen werden. Bitte eine gültige JSON-Datei wählen.');
      }
    };
    reader.readAsText(file);
    // Reset input so the same file can be selected again
    e.target.value = '';
  };

  const confirmImport = () => {
    if (!importPreview) return;
    importData(importPreview.data);
    setImportPreview(null);
    setImportSuccess(true);
    setTimeout(() => setImportSuccess(false), 4000);
  };

  const openDataFolder = async () => {
    if (!isElectronApp) return;
    try {
      await window.electronAPI?.db.openDataDir?.();
    } catch {
      // ignore
    }
  };

  const saveProfile = () => {
    setUserName(profileName);
  };

  const settingSections = [
    {
      icon: Database,
      title: 'Datenbank',
      description: 'Lokale Datenspeicherung und Backup-Einstellungen',
      items: [
        { label: 'Auto-Backup aktivieren', description: 'Tägliche Sicherung aller Projektdaten', enabled: true },
        { label: 'Komprimierung', description: 'Platzsparende Speicherung', enabled: false },
      ],
    },
    {
      icon: Shield,
      title: 'Sicherheit',
      description: 'Zugriff und Verschlüsselung',
      items: [
        { label: 'Daten verschlüsseln', description: 'AES-256 Verschlüsselung für sensible Daten', enabled: true },
        { label: 'Audit-Log', description: 'Alle Änderungen protokollieren', enabled: true },
      ],
    },
    {
      icon: Bell,
      title: 'Benachrichtigungen',
      description: 'System- und Import-Benachrichtigungen',
      items: [
        { label: 'Import-Benachrichtigungen', description: 'Bei erfolgreichem Datenimport', enabled: true },
        { label: 'Warnungen', description: 'Bei kritischen Änderungen', enabled: true },
      ],
    },
    {
      icon: Palette,
      title: 'Darstellung',
      description: 'Visuelle Einstellungen',
      items: [
        { label: 'Kompakte Ansicht', description: 'Mehr Daten auf einen Blick', enabled: false },
        { label: 'Animationen', description: 'Sanfte Übergänge und Effekte', enabled: true },
      ],
    },
  ];

  return (
    <AppLayout title="Einstellungen" subtitle="System- und Anwendungskonfiguration">
      <div className="max-w-3xl space-y-6">
        {/* System Info */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-xl border border-border bg-card p-6"
        >
          <div className="flex items-center gap-4 mb-4">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary to-info flex items-center justify-center">
              <HardDrive className="w-6 h-6 text-primary-foreground" />
            </div>
            <div>
              <h3 className="font-semibold text-foreground">Forecast Analyse</h3>
              <p className="text-sm text-muted-foreground">Version 1.0.0 · Local-First Desktop</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4 p-4 rounded-lg bg-muted/50">
            <div className="text-center">
              <p className="text-xs text-muted-foreground mb-1">Modus</p>
              <Badge variant="secondary" className="bg-success/20 text-success border-success/30">
                Lokal
              </Badge>
            </div>
            <div className="text-center">
              <p className="text-xs text-muted-foreground mb-1">Speicher</p>
              <Badge variant="secondary">localStorage</Badge>
            </div>
          </div>
        </motion.div>

        {/* Profil */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.03 }}
          className="rounded-xl border border-border bg-card p-6"
        >
          <div className="space-y-4">
            <div>
              <h3 className="font-medium text-foreground">Profil</h3>
              <p className="text-sm text-muted-foreground">Name und Rolle für die App.</p>
            </div>
            <div className="flex items-center gap-2">
              <Input
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
                placeholder="Vor- und Nachname"
              />
              <Button onClick={saveProfile} disabled={profileName.trim().length < 3}>
                Speichern
              </Button>
            </div>
            <Separator />
            <div className="space-y-2">
              <p className="text-sm font-medium text-foreground">Rolle (Demo)</p>
              <div className="grid grid-cols-2 gap-2">
                {([
                  { value: 'Global Admin' as UserRole, icon: Shield, desc: 'Voller Zugriff' },
                  { value: 'Team Lead' as UserRole, icon: Users, desc: 'Kein Import/Export, Finanzdaten ausgeblendet' },
                ]).map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setRole(opt.value)}
                    className={cn(
                      'flex items-center gap-3 rounded-lg border p-3 text-left text-sm transition-all',
                      role === opt.value
                        ? 'border-primary bg-primary/10 text-primary shadow-sm'
                        : 'border-border text-muted-foreground hover:border-primary/40 hover:text-foreground'
                    )}
                  >
                    <opt.icon className="w-5 h-5 shrink-0" />
                    <div className="min-w-0">
                      <p className="font-medium text-sm">{opt.value}</p>
                      <p className="text-[11px] text-muted-foreground truncate">{opt.desc}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </motion.div>

        {/* Setting Sections */}
        {settingSections.map((section, sectionIndex) => {
          const Icon = section.icon;
          return (
            <motion.div
              key={section.title}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: sectionIndex * 0.05 }}
              className="rounded-xl border border-border bg-card overflow-hidden"
            >
              <div className="px-6 py-4 border-b border-border flex items-center gap-3">
                <Icon className="w-5 h-5 text-muted-foreground" />
                <div>
                  <h3 className="font-medium text-foreground">{section.title}</h3>
                  <p className="text-sm text-muted-foreground">{section.description}</p>
                </div>
              </div>
              <div className="divide-y divide-border">
                {section.items.map((item, itemIndex) => (
                  <div
                    key={item.label}
                    className="px-6 py-4 flex items-center justify-between"
                  >
                    <div>
                      <Label className="text-foreground">{item.label}</Label>
                      <p className="text-sm text-muted-foreground">{item.description}</p>
                    </div>
                    <Switch defaultChecked={item.enabled} />
                  </div>
                ))}
              </div>
            </motion.div>
          );
        })}

        {/* Datensicherung */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.22 }}
          className="rounded-xl border border-border bg-card overflow-hidden"
        >
          <div className="px-6 py-4 border-b border-border flex items-center gap-3">
            <HardDrive className="w-5 h-5 text-muted-foreground" />
            <div>
              <h3 className="font-medium text-foreground">Datensicherung</h3>
              <p className="text-sm text-muted-foreground">Daten exportieren oder aus einer Sicherung wiederherstellen</p>
            </div>
          </div>
          <div className="px-6 py-4 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label className="text-foreground">Vollständiges Backup</Label>
                <p className="text-sm text-muted-foreground">Alle Daten inkl. Notizen und Kommentare als JSON</p>
              </div>
              <Button variant="outline" className="gap-2" onClick={handleExport}>
                <Download className="w-4 h-4" />
                Backup laden
              </Button>
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <div>
                <Label className="text-foreground">Import</Label>
                <p className="text-sm text-muted-foreground">Daten aus einer JSON-Sicherung laden</p>
              </div>
              <Button variant="outline" className="gap-2" onClick={() => fileInputRef.current?.click()}>
                <Upload className="w-4 h-4" />
                Importieren
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json"
                className="hidden"
                onChange={handleFileSelect}
              />
            </div>
            {isElectronApp && (
              <div className="rounded-lg border border-border bg-muted/20 p-3 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-foreground">Lokaler Datenordner (Electron)</p>
                    <p className="text-xs text-muted-foreground truncate">
                      {dataDir ?? '—'}
                    </p>
                    <p className="text-[11px] text-muted-foreground mt-1">
                      Vor einem JSON-Import wird automatisch ein Backup im Datenordner angelegt.
                    </p>
                  </div>
                  <Button variant="outline" size="sm" className="shrink-0" onClick={openDataFolder}>
                    Ordner öffnen
                  </Button>
                </div>
              </div>
            )}
            {importError && (
              <div className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                {importError}
              </div>
            )}
            {importSuccess && (
              <div className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-600">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                Daten erfolgreich importiert.
              </div>
            )}
          </div>
        </motion.div>

        {/* Import Confirmation Dialog */}
        <AlertDialog open={!!importPreview} onOpenChange={(open) => { if (!open) setImportPreview(null); }}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Daten importieren?</AlertDialogTitle>
              <AlertDialogDescription asChild>
                <div className="space-y-3">
                  <p>Die aktuelle Datenbank wird mit den importierten Daten überschrieben.</p>
                  {importPreview && (
                    <div className="rounded-lg bg-muted/50 p-3 space-y-1 text-sm">
                      <p>Datei: <span className="font-mono text-foreground">{importPreview.fileName}</span></p>
                      <p>Projekte: <span className="font-mono text-foreground">{importPreview.projects}</span></p>
                      <p>Team-Mitglieder: <span className="font-mono text-foreground">{importPreview.teamMembers}</span></p>
                      <p>Snapshots: <span className="font-mono text-foreground">{importPreview.snapshots}</span></p>
                    </div>
                  )}
                </div>
              </AlertDialogDescription>
            </AlertDialogHeader>
            <div className="flex justify-end gap-2">
              <AlertDialogCancel>Abbrechen</AlertDialogCancel>
              <AlertDialogAction onClick={confirmImport}>
                Importieren
              </AlertDialogAction>
            </div>
          </AlertDialogContent>
        </AlertDialog>

        {/* Data Mode */}
        {role === 'Global Admin' && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25 }}
            className="rounded-xl border border-border bg-card p-6"
          >
            <div className="flex items-center gap-3 mb-4">
              <Database className="w-5 h-5 text-muted-foreground" />
              <div>
                <h3 className="font-medium text-foreground">Datenmodus</h3>
                <p className="text-sm text-muted-foreground">Wechsle zwischen Mock- und echten Daten.</p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Button
                variant={dataMode === 'real' ? 'default' : 'outline'}
                className="justify-center"
                onClick={() => switchDataMode('real')}
              >
                Echte Daten
              </Button>
              <Button
                variant={dataMode === 'mock' ? 'default' : 'outline'}
                className="justify-center"
                onClick={() => switchDataMode('mock')}
              >
                Mock Daten
              </Button>
            </div>
          </motion.div>
        )}

        {/* Actions */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="flex items-center gap-3"
        >
          <Button variant="outline" className="gap-2">
            <Globe className="w-4 h-4" />
            Sprache ändern
          </Button>
          {role === 'Global Admin' && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="outline" className="gap-2 text-destructive hover:text-destructive">
                  Daten zurücksetzen
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Daten wirklich löschen?</AlertDialogTitle>
                  <AlertDialogDescription>
                    {dataMode === 'mock'
                      ? 'Alle lokalen Mock-Daten werden neu erzeugt.'
                      : 'Alle lokalen Daten werden entfernt. Es werden keine Mock-Daten neu angelegt.'}
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <div className="flex justify-end gap-2">
                  <AlertDialogCancel>Abbrechen</AlertDialogCancel>
                  <AlertDialogAction
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    onClick={dataMode === 'mock' ? resetToMockData : resetToEmptyData}
                  >
                    Löschen
                  </AlertDialogAction>
                </div>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </motion.div>
      </div>
    </AppLayout>
  );
};

export default Settings;
