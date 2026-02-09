import { AppLayout } from '@/components/layout/AppLayout';
import { PrognoseGrid } from '@/components/grid/PrognoseGrid';

const ClientHub = () => {
  return (
    <AppLayout title="Client Hub" subtitle="Projektübersicht und Prognosen">
      <PrognoseGrid />
    </AppLayout>
  );
};

export default ClientHub;
