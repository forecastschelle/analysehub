import { useMemo, useState } from 'react';
import { Send } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useData } from '@/contexts/DataContext';
import type { Project } from '@/data/mockData';
import { cn } from '@/lib/utils';
import { useAuth } from '@/contexts/AuthContext';

interface ProjectCommentsSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  project: Project | null;
}

export const ProjectCommentsSheet = ({ open, onOpenChange, project }: ProjectCommentsSheetProps) => {
  const { comments, addComment } = useData();
  const { role } = useAuth();
  const [text, setText] = useState('');

  const projectComments = useMemo(() => {
    if (!project) return [];
    return comments[project.id] ?? [];
  }, [comments, project]);

  const handleSend = () => {
    if (!project) return;
    addComment(project.id, text);
    setText('');
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-full sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Notizen – {project?.jobname ?? 'Projekt'}</DialogTitle>
        </DialogHeader>

        <div className="mt-4 flex h-[60vh] flex-col gap-3">
          <div className="flex-1 overflow-auto rounded-lg border border-border p-3 space-y-3 bg-muted/20">
            {projectComments.length === 0 && (
              <div className="text-sm text-muted-foreground">Noch keine Kommentare.</div>
            )}
            {projectComments.map((comment) => (
              <div key={comment.id} className="rounded-md bg-background p-3 shadow-sm border border-border">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>{comment.author}</span>
                  <span>{new Date(comment.timestamp).toLocaleString('de-DE')}</span>
                </div>
                <p className="mt-1 text-sm text-foreground">{comment.text}</p>
              </div>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <Input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={role === 'Viewer' ? 'Viewer darf keine Kommentare hinzufügen' : 'Kommentar hinzufügen...'}
              disabled={role === 'Viewer'}
            />
            <Button onClick={handleSend} disabled={role === 'Viewer' || text.trim().length === 0} className="gap-2">
              <Send className="w-4 h-4" />
              Senden
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
