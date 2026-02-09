import { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

interface KPICardProps {
  title: ReactNode;
  value: string;
  subtitle?: string;
  trend?: {
    value: number;
    label: string;
  };
  icon?: ReactNode;
  variant?: 'default' | 'primary' | 'success' | 'warning';
  onClick?: () => void;
}

export const KPICard = ({
  title,
  value,
  subtitle,
  trend,
  icon,
  variant = 'default',
  onClick,
}: KPICardProps) => {
  const getTrendIcon = () => {
    if (!trend) return null;
    if (trend.value > 0) return <TrendingUp className="w-3 h-3" />;
    if (trend.value < 0) return <TrendingDown className="w-3 h-3" />;
    return <Minus className="w-3 h-3" />;
  };

  const getTrendColor = () => {
    if (!trend) return '';
    if (trend.value > 0) return 'text-success';
    if (trend.value < 0) return 'text-destructive';
    return 'text-muted-foreground';
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        'relative overflow-hidden rounded-xl border p-5',
        'bg-card border-border',
        variant === 'primary' && 'border-primary/30 bg-gradient-to-br from-primary/10 to-transparent',
        variant === 'success' && 'border-success/30 bg-gradient-to-br from-success/10 to-transparent',
        variant === 'warning' && 'border-warning/30 bg-gradient-to-br from-warning/10 to-transparent',
        onClick && 'cursor-pointer hover:shadow-sm hover:border-primary/40 transition-colors'
      )}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={
        onClick
          ? (event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                onClick();
              }
            }
          : undefined
      }
    >
      <div className="flex items-start justify-between">
        <div className="space-y-1.5">
          <p className="text-sm font-medium text-muted-foreground">{title}</p>
          <p className="text-2xl font-semibold font-mono tracking-tight text-foreground">
            {value}
          </p>
          {subtitle && (
            <p className="text-xs text-muted-foreground">{subtitle}</p>
          )}
          {trend && (
            <div className={cn('flex items-center gap-1 text-xs', getTrendColor())}>
              {getTrendIcon()}
              <span className="font-medium">{Math.abs(trend.value)}%</span>
              <span className="text-muted-foreground">{trend.label}</span>
            </div>
          )}
        </div>
        {icon && (
          <div className={cn(
            'w-10 h-10 rounded-lg flex items-center justify-center',
            variant === 'default' && 'bg-muted text-muted-foreground',
            variant === 'primary' && 'bg-primary/20 text-primary',
            variant === 'success' && 'bg-success/20 text-success',
            variant === 'warning' && 'bg-warning/20 text-warning'
          )}>
            {icon}
          </div>
        )}
      </div>
    </motion.div>
  );
};
