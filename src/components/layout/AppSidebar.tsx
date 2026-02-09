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
  MessageSquare,
  Moon,
  Sun,
  Sparkles,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { useAuth, type UserRole } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';

const navItems = [
  { icon: LayoutDashboard, label: 'Dashboard', path: '/dashboard' },
  { icon: Sparkles, label: 'Simulator', path: '/analysis/simulator' },
  { icon: FolderKanban, label: 'Projekte', path: '/projects' },
  { icon: Users, label: 'Team', path: '/team' },
  { icon: History, label: 'Datenhistorie', path: '/data-history' },
  { icon: MessageSquare, label: 'Chat', path: '/chat' },
  { icon: Settings, label: 'Einstellungen', path: '/settings' },
];

export const AppSidebar = () => {
  const { theme, toggleTheme } = useTheme();
  const { role, setRole } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const location = useLocation();
  const isOnline = true; // Mock status

  return (
    <motion.aside
      initial={false}
      animate={{ width: collapsed ? 72 : 240 }}
      transition={{ duration: 0.2, ease: 'easeInOut' }}
      className="flex flex-col h-screen bg-background border-r border-border"
    >
      {/* Logo */}
      <div className="flex items-center h-16 px-4 border-b border-border">
        <div className="flex items-center gap-3 overflow-hidden">
          <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-info flex items-center justify-center">
            <span className="text-primary-foreground font-bold text-sm">CM</span>
          </div>
          {!collapsed && (
            <motion.span
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="font-semibold text-foreground whitespace-nowrap"
            >
              ClientManager
            </motion.span>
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
              PM
            </AvatarFallback>
          </Avatar>
          {!collapsed && (
            <div className="overflow-hidden">
              <p className="text-sm font-medium text-foreground truncate">Peter M.</p>
            <p className="text-xs text-muted-foreground truncate">{role}</p>
            </div>
          )}
        </div>

        {!collapsed && (
          <div className="px-2">
            <p className="text-xs text-muted-foreground mb-1">Rolle simulieren</p>
            <Select value={role} onValueChange={(value) => setRole(value as UserRole)}>
              <SelectTrigger className="h-8 text-xs">
                <SelectValue placeholder="Rolle wählen" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Global Admin">Global Admin</SelectItem>
                <SelectItem value="Client Hub Lead">Client Hub Lead</SelectItem>
                <SelectItem value="Team Lead">Team Lead</SelectItem>
              </SelectContent>
            </Select>
          </div>
        )}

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
