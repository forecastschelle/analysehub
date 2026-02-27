import { useState } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { PrognoseGrid } from '@/components/grid/PrognoseGrid';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { useAuth } from '@/contexts/AuthContext';
import { ExportModal } from '@/components/export/ExportModal';

const Projects = () => {
  const { viewLabel } = useWorkspace();
  const { role } = useAuth();
  const [exportOpen, setExportOpen] = useState(false);
  const canExport = role !== 'Team Lead';

  return (
    <AppLayout title="Projekte" subtitle={`Projektübersicht ${viewLabel}`}>
      <PrognoseGrid
        showExport={canExport}
        onExportClick={() => setExportOpen(true)}
      />
      <ExportModal open={exportOpen} onOpenChange={setExportOpen} />
    </AppLayout>
  );
};

export default Projects;
