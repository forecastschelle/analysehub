import { cn } from '@/lib/utils';

interface StatusBadgeProps {
  status: 'Sicher' | 'Wahrscheinlich' | 'Fraglich' | 'Kundenpotenzial';
  size?: 'sm' | 'md';
}

const STATUS_LABELS: Record<string, string> = {
  Sicher: 'Sicher',
  Wahrscheinlich: 'Wahrscheinlich',
  Fraglich: 'Fraglich',
  Kundenpotenzial: 'Potenzial',
};

export const StatusBadge = ({ status, size = 'md' }: StatusBadgeProps) => {
  return (
    <span
      className={cn(
        'inline-flex items-center justify-center rounded-full border font-medium',
        size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-xs',
        status === 'Sicher' && 'status-sicher',
        status === 'Wahrscheinlich' && 'status-wahrscheinlich',
        status === 'Fraglich' && 'status-fraglich',
        status === 'Kundenpotenzial' && 'status-kundenpotenzial'
      )}
    >
      {STATUS_LABELS[status] ?? status}
    </span>
  );
};
