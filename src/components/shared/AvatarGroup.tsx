import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

interface AvatarGroupProps {
  people: Array<{
    name: string;
    initials: string;
  }>;
  max?: number;
  size?: 'sm' | 'md';
}

export const AvatarGroup = ({ people, max = 3, size = 'sm' }: AvatarGroupProps) => {
  const visible = people.slice(0, max);
  const remaining = people.length - max;

  return (
    <div className="flex -space-x-2">
      {visible.map((person, index) => (
        <Tooltip key={index} delayDuration={0}>
          <TooltipTrigger asChild>
            <Avatar
              className={cn(
                'ring-2 ring-card',
                size === 'sm' ? 'w-7 h-7' : 'w-8 h-8'
              )}
            >
              <AvatarFallback
                className={cn(
                  'text-xs font-medium',
                  index % 2 === 0
                    ? 'bg-primary/20 text-primary'
                    : 'bg-info/20 text-info'
                )}
              >
                {person.initials}
              </AvatarFallback>
            </Avatar>
          </TooltipTrigger>
          <TooltipContent>
            <p className="text-xs">{person.name}</p>
          </TooltipContent>
        </Tooltip>
      ))}
      {remaining > 0 && (
        <Avatar className={cn('ring-2 ring-card', size === 'sm' ? 'w-7 h-7' : 'w-8 h-8')}>
          <AvatarFallback className="text-xs font-medium bg-muted text-muted-foreground">
            +{remaining}
          </AvatarFallback>
        </Avatar>
      )}
    </div>
  );
};
