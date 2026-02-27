import { createContext, useContext, useState, ReactNode } from 'react';

export type ViewFilter = 'global' | 'client-hub' | 'teamx';

interface WorkspaceContextType {
  viewFilter: ViewFilter;
  setViewFilter: (filter: ViewFilter) => void;
  viewLabel: string;
}

const WorkspaceContext = createContext<WorkspaceContextType | null>(null);

export const useWorkspace = () => {
  const context = useContext(WorkspaceContext);
  if (!context) {
    throw new Error('useWorkspace must be used within a WorkspaceProvider');
  }
  return context;
};

interface WorkspaceProviderProps {
  children: ReactNode;
}

export const WorkspaceProvider = ({ children }: WorkspaceProviderProps) => {
  const [viewFilter, setViewFilter] = useState<ViewFilter>('global');

  const viewLabel = viewFilter === 'global' 
    ? 'Global Overview' 
    : viewFilter === 'client-hub' 
      ? 'Client Hub' 
    : 'team x';

  return (
    <WorkspaceContext.Provider value={{ viewFilter, setViewFilter, viewLabel }}>
      {children}
    </WorkspaceContext.Provider>
  );
};
