import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  LayoutDashboard,
  FolderKanban,
  Users,
  Settings,
  ChevronLeft,
  ChevronRight,
  Wifi,
  WifiOff,
  History,
  Moon,
  Sun,
  Sparkles,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Switch } from '@/components/ui/switch';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { useWorkspace, type ViewFilter } from '@/contexts/WorkspaceContext';

const workspaceLogos: Record<ViewFilter, { light: string; dark: string }> = {
  global: { light: './assets/osk-logo.svg', dark: './assets/osk-logo-red.svg' },
  'client-hub': { light: './assets/hub-logo.svg', dark: './assets/hub-logo.svg' },
  teamx: { light: './assets/teamx-logo-light.svg', dark: './assets/teamx-logo-dark.svg' },
};

const workspaceLabels: Record<ViewFilter, string> = {
  global: 'Global',
  'client-hub': 'Hub',
  teamx: 'team x',
};

const navItems = [
  { icon: LayoutDashboard, label: 'Dashboard', path: '/dashboard' },
  { icon: Sparkles, label: 'Historische Muster', path: '/analysis/simulator' },
  { icon: FolderKanban, label: 'Projekte', path: '/projects' },
  { icon: Users, label: 'Team', path: '/team' },
  { icon: History, label: 'Datenhistorie', path: '/data-history' },
  { icon: Settings, label: 'Einstellungen', path: '/settings' },
];

export const AppSidebar = () => {
  const { theme, toggleTheme } = useTheme();
  const { role, userName } = useAuth();
  const { viewFilter, setViewFilter } = useWorkspace();
  const [collapsed, setCollapsed] = useState(false);
  const location = useLocation();
  const isOnline = true;
  const initials = userName
    .split(' ')
    .map((part) => part[0] ?? '')
    .join('')
    .toUpperCase()
    .slice(0, 2) || 'U';

  const currentLogo = workspaceLogos[viewFilter][theme === 'dark' ? 'dark' : 'light'];

  return (
    <motion.aside
      initial={false}
      animate={{ width: collapsed ? 72 : 240 }}
      transition={{ duration: 0.2, ease: 'easeInOut' }}
      className="flex flex-col h-screen bg-background border-r border-border"
    >
      {/* Logo & Workspace Switcher */}
      <div className={cn('px-4 border-b border-border', collapsed ? 'h-20' : 'py-5')}>
        <div className={cn(collapsed ? 'h-full flex items-center justify-center' : 'flex flex-col items-center gap-3')}>
          <motion.img
            key={currentLogo}
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.2 }}
            src={currentLogo}
            alt={`${workspaceLabels[viewFilter]} Logo`}
            className={cn(
              'object-contain flex-shrink-0',
              collapsed ? 'h-10 w-10' : 'h-12 w-auto max-w-[140px]'
            )}
          />
          {!collapsed && (
            <>
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-[11px] uppercase tracking-[0.18em] font-medium text-muted-foreground"
              >
                Forecast Analyse
              </motion.p>

              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="w-full flex rounded-lg border border-border bg-muted/30 p-0.5"
              >
                {(['global', 'client-hub', 'teamx'] as ViewFilter[]).map((filter) => (
                  <button
                    key={filter}
                    onClick={() => setViewFilter(filter)}
                    className={cn(
                      'flex-1 px-2 py-1.5 text-xs font-medium rounded-md transition-all',
                      viewFilter === filter
                        ? 'bg-card text-foreground shadow-sm'
                        : 'text-muted-foreground hover:text-foreground'
                    )}
                  >
                    {workspaceLabels[filter]}
                  </button>
                ))}
              </motion.div>
            </>
          )}
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-4 px-3 space-y-1">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path;
          const Icon = item.icon;

          const linkContent = (
            <Link
              key={item.path}
              to={item.path}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-150',
                'hover:bg-muted/70 hover:text-foreground',
                isActive && 'bg-muted text-foreground ring-1 ring-border shadow-sm',
                !isActive && 'text-muted-foreground'
              )}
            >
              <Icon className={cn('w-5 h-5 flex-shrink-0', isActive && 'text-primary')} />
              {!collapsed && (
                <motion.span
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="text-sm font-medium whitespace-nowrap"
                >
                  {item.label}
                </motion.span>
              )}
            </Link>
          );

          return collapsed ? (
            <Tooltip key={item.path} delayDuration={0}>
              <TooltipTrigger asChild>{linkContent}</TooltipTrigger>
              <TooltipContent side="right" className="font-medium">
                {item.label}
              </TooltipContent>
            </Tooltip>
          ) : (
            linkContent
          );
        })}
      </nav>

      {/* Footer */}
      <div className="p-3 border-t border-border space-y-3">
        {/* System Status */}
        <div
          className={cn(
            'flex items-center gap-3 px-3 py-2 rounded-lg',
            collapsed ? 'justify-center' : ''
          )}
        >
          {isOnline ? (
            <Wifi className="w-4 h-4 text-success flex-shrink-0" />
          ) : (
            <WifiOff className="w-4 h-4 text-muted-foreground flex-shrink-0" />
          )}
          {!collapsed && (
            <span className="text-xs text-muted-foreground">
              System: <span className="text-success">Lokal</span>
            </span>
          )}
        </div>

        {/* User Profile */}
        <div
          className={cn(
            'flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-muted/70 transition-colors cursor-pointer',
            collapsed ? 'justify-center' : ''
          )}
        >
          <Avatar className="w-8 h-8 flex-shrink-0">
            <AvatarFallback className="bg-primary/20 text-primary text-xs font-medium">
              {initials}
            </AvatarFallback>
          </Avatar>
          {!collapsed && (
            <div className="overflow-hidden">
              <p className="text-sm font-medium text-foreground truncate">{userName}</p>
            <p className="text-xs text-muted-foreground truncate">{role}</p>
            </div>
          )}
        </div>

        {!collapsed && (
          <div className="px-2">
            <p className="text-xs text-muted-foreground mb-1">Theme</p>
            <div className="flex items-center justify-between rounded-md border border-border px-2 py-1">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                {theme === 'dark' ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
                {theme === 'dark' ? 'Dark' : 'Light'}
              </div>
              <Switch checked={theme === 'dark'} onCheckedChange={toggleTheme} />
            </div>
          </div>
        )}

        {/* Collapse Toggle */}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="flex items-center justify-center w-full py-2 rounded-lg hover:bg-muted/70 transition-colors text-muted-foreground hover:text-foreground"
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>
    </motion.aside>
  );
};
