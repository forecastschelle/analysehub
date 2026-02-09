import { AppLayout } from '@/components/layout/AppLayout';
import { PrognoseGrid } from '@/components/grid/PrognoseGrid';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { useData } from '@/contexts/DataContext';
import { Button } from '@/components/ui/button';
import { Maximize2, Minimize2 } from 'lucide-react';

const Projects = () => {
  const { viewLabel } = useWorkspace();
  const { isFocusMode, toggleFocusMode } = useData();
  
  return (
    <AppLayout title="Projekte" subtitle={`Projektübersicht ${viewLabel}`}>
      <div className="flex flex-wrap items-center justify-end gap-3 pb-3">
        <Button variant="outline" size="sm" className="gap-2" onClick={toggleFocusMode}>
          {isFocusMode ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          {isFocusMode ? 'Focus Mode beenden' : 'Focus Mode'}
        </Button>
      </div>
      <PrognoseGrid />
      {isFocusMode && (
        <Button
          onClick={toggleFocusMode}
          className="fixed top-4 right-4 z-50 shadow-lg"
        >
          Focus Mode beenden
        </Button>
      )}
    </AppLayout>
  );
};

export default Projects;
