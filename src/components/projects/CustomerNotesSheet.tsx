import { useState } from 'react';
import { Send, StickyNote } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useData } from '@/contexts/DataContext';
import { useAuth } from '@/contexts/AuthContext';

interface CustomerNotesSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  customerName: string | null;
}

export const CustomerNotesSheet = ({ open, onOpenChange, customerName }: CustomerNotesSheetProps) => {
  const { customerNotes, addCustomerNote } = useData();
  const { role } = useAuth();
  const [text, setText] = useState('');

  const notes = customerName ? (customerNotes[customerName] ?? []) : [];

  const handleSend = () => {
    if (!customerName) return;
    addCustomerNote(customerName, text);
    setText('');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey && text.trim().length > 0) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-full sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <StickyNote className="w-5 h-5" />
            Kundennotizen – {customerName ?? 'Kunde'}
          </DialogTitle>
        </DialogHeader>

        <div className="mt-4 flex h-[60vh] flex-col gap-3">
          <div className="flex-1 overflow-auto rounded-lg border border-border p-3 space-y-3 bg-muted/20">
            {notes.length === 0 && (
              <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
                <StickyNote className="w-8 h-8 mb-2 opacity-50" />
                <p className="text-sm">Noch keine Notizen für diesen Kunden.</p>
                <p className="text-xs mt-1">Notizen bleiben auch nach Import bestehen.</p>
              </div>
            )}
            {notes.map((note) => (
              <div key={note.id} className="rounded-md bg-background p-3 shadow-sm border border-border">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>{note.author}</span>
                  <span>{new Date(note.timestamp).toLocaleString('de-DE')}</span>
                </div>
                <p className="mt-1 text-sm text-foreground whitespace-pre-wrap">{note.text}</p>
              </div>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <Input
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={role === 'Team Lead' ? 'Nur Lese-Zugriff' : 'Notiz hinzufügen...'}
              disabled={role === 'Team Lead'}
            />
            <Button
              onClick={handleSend}
              disabled={role === 'Team Lead' || text.trim().length === 0}
              className="gap-2"
            >
              <Send className="w-4 h-4" />
              Senden
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
