import { ReactNode } from 'react';
import { AppSidebar } from './AppSidebar';
import { TopBar } from './TopBar';
import { AIAssistantFAB } from '@/components/ai/AIAssistantFAB';
import { useData } from '@/contexts/DataContext';

interface AppLayoutProps {
  children: ReactNode;
  title: string;
  subtitle?: string;
  showGlobalFilter?: boolean;
}

export const AppLayout = ({ children, title, subtitle, showGlobalFilter = true }: AppLayoutProps) => {
  const { isFocusMode } = useData();
  return (
    <div
      className={
        isFocusMode
          ? "h-screen w-full bg-background overflow-hidden min-h-0"
          : "flex h-screen bg-background overflow-hidden min-h-0"
      }
    >
      {!isFocusMode && <AppSidebar />}
      <div className="flex-1 flex flex-col overflow-hidden min-w-0 min-h-0">
        {!isFocusMode && <TopBar title={title} subtitle={subtitle} showGlobalFilter={showGlobalFilter} />}
        <main
          className={
            isFocusMode
              ? "flex-1 overflow-auto p-4 min-w-0 min-h-0"
              : "flex-1 overflow-auto p-6 min-w-0 min-h-0"
          }
        >
          {children}
        </main>
      </div>
      {!isFocusMode && <AIAssistantFAB />}
    </div>
  );
};
