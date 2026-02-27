import { ReactNode } from 'react';
import { AppSidebar } from './AppSidebar';
import { TopBar } from './TopBar';

interface AppLayoutProps {
  children: ReactNode;
  title: string;
  subtitle?: string;
}

export const AppLayout = ({ children, title, subtitle }: AppLayoutProps) => {
  return (
    <div className="flex h-screen bg-background overflow-hidden min-h-0">
      <AppSidebar />
      <div className="flex-1 flex flex-col overflow-hidden min-w-0 min-h-0">
        <TopBar title={title} subtitle={subtitle} />
        <main className="flex-1 overflow-auto p-6 min-w-0 min-h-0">
          {children}
        </main>
      </div>
    </div>
  );
};
