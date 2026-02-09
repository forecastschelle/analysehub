import { motion } from 'framer-motion';
import { Settings as SettingsIcon, Database, Shield, Bell, Palette, Globe, HardDrive } from 'lucide-react';
import { AppLayout } from '@/components/layout/AppLayout';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useData } from '@/contexts/DataContext';
import { useAuth } from '@/contexts/AuthContext';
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
  const { resetToEmptyData, resetToMockData, switchDataMode, dataMode } = useData();
  const { role } = useAuth();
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
              <h3 className="font-semibold text-foreground">ClientManager AI</h3>
              <p className="text-sm text-muted-foreground">Version 1.0.0 · Local-First Desktop</p>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-4 p-4 rounded-lg bg-muted/50">
            <div className="text-center">
              <p className="text-xs text-muted-foreground mb-1">Modus</p>
              <Badge variant="secondary" className="bg-success/20 text-success border-success/30">
                Lokal
              </Badge>
            </div>
            <div className="text-center">
              <p className="text-xs text-muted-foreground mb-1">KI-Engine</p>
              <Badge variant="secondary">Ollama</Badge>
            </div>
            <div className="text-center">
              <p className="text-xs text-muted-foreground mb-1">Speicher</p>
              <Badge variant="secondary">1.2 GB</Badge>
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
