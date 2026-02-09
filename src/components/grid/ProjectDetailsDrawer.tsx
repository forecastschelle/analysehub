import { useState } from 'react';
import { motion } from 'framer-motion';
import { X, Send, MessageSquare, TrendingUp, FileText, Users } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { type Project, formatCurrency, formatDate } from '@/data/mockData';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { AvatarGroup } from '@/components/shared/AvatarGroup';
import { cn } from '@/lib/utils';

interface ProjectDetailsDrawerProps {
  project: Project | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

export const ProjectDetailsDrawer = ({
  project,
  open,
  onOpenChange,
}: ProjectDetailsDrawerProps) => {
  const [chatInput, setChatInput] = useState('');
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      id: '1',
      role: 'assistant',
      content: 'Frag mich etwas über dieses Projekt!',
    },
  ]);

  if (!project) return null;

  const handleSendChat = () => {
    if (!chatInput.trim()) return;

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: chatInput,
    };

    setChatMessages((prev) => [...prev, userMessage]);
    setChatInput('');

    // Simulate response
    setTimeout(() => {
      const response: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: `Für "${project.jobname}": Die aktuelle Prognose liegt bei ${formatCurrency(project.prognose)}. Das Projekt läuft bis ${formatDate(project.endtermin)}.`,
      };
      setChatMessages((prev) => [...prev, response]);
    }, 800);
  };

  const financials = [
    { label: 'Angebot', value: project.angebot, color: 'text-info' },
    { label: 'Prognose', value: project.prognose, color: 'text-primary' },
    { label: 'Aufwand', value: project.aufwand, color: 'text-warning' },
    { label: 'Rechnungen', value: project.ausgangsrechnungen, color: 'text-success' },
  ];

  const margin = project.prognose - project.aufwand;
  const marginPercent = ((margin / project.prognose) * 100).toFixed(0);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-full sm:max-w-3xl p-0 bg-card max-h-[85vh] overflow-hidden">
        <DialogHeader className="px-6 py-4 border-b border-border">
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs text-muted-foreground">
                  {project.jobnummer}
                </span>
                <StatusBadge status={project.status} size="sm" />
              </div>
              <DialogTitle className="text-lg font-semibold">
                {project.jobname}
              </DialogTitle>
            </div>
          </div>
        </DialogHeader>

        <Tabs defaultValue="overview" className="flex-1">
          <TabsList className="w-full justify-start px-6 pt-4 bg-transparent border-b border-border rounded-none h-auto pb-0">
            <TabsTrigger
              value="overview"
              className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent pb-3"
            >
              <TrendingUp className="w-4 h-4 mr-2" />
              Übersicht
            </TabsTrigger>
            <TabsTrigger
              value="ai"
              className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent pb-3"
            >
              <MessageSquare className="w-4 h-4 mr-2" />
              KI-Assistent
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="mt-0 p-6 space-y-6">
            {/* Team */}
            <div className="space-y-3">
              <h4 className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <Users className="w-4 h-4" />
                Team
              </h4>
              <div className="flex items-center gap-4">
                <AvatarGroup
                  people={[
                    {
                      name: project.projektManager,
                      initials: project.projektManager.split(' ').map((n) => n[0]).join(''),
                    },
                    {
                      name: project.controller,
                      initials: project.controller.split(' ').map((n) => n[0]).join(''),
                    },
                  ]}
                  size="md"
                />
                <div className="text-sm">
                  <p className="text-foreground">{project.projektManager} (PM)</p>
                  <p className="text-muted-foreground">{project.controller} (Controller)</p>
                </div>
              </div>
            </div>

            <Separator />

            {/* Timeline */}
            <div className="space-y-3">
              <h4 className="text-sm font-medium text-muted-foreground">Zeitraum</h4>
              <div className="flex items-center gap-3">
                <div className="flex-1 text-center p-3 rounded-lg bg-muted/50">
                  <p className="text-xs text-muted-foreground mb-1">Start</p>
                  <p className="font-mono text-sm">{formatDate(project.starttermin)}</p>
                </div>
                <div className="w-8 h-px bg-border" />
                <div className="flex-1 text-center p-3 rounded-lg bg-muted/50">
                  <p className="text-xs text-muted-foreground mb-1">Ende</p>
                  <p className="font-mono text-sm">{formatDate(project.endtermin)}</p>
                </div>
              </div>
            </div>

            <Separator />

            {/* Financials Grid */}
            <div className="space-y-3">
              <h4 className="text-sm font-medium text-muted-foreground">Finanzen</h4>
              <div className="grid grid-cols-2 gap-3">
                {financials.map((item) => (
                  <div
                    key={item.label}
                    className="p-3 rounded-lg bg-muted/50 border border-border"
                  >
                    <p className="text-xs text-muted-foreground mb-1">{item.label}</p>
                    <p className={cn('font-mono text-lg font-semibold', item.color)}>
                      {formatCurrency(item.value)}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Margin */}
            <div className="p-4 rounded-lg bg-gradient-to-br from-success/10 to-transparent border border-success/20">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Marge</p>
                  <p className="font-mono text-xl font-semibold text-success">
                    {formatCurrency(margin)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-muted-foreground">Quote</p>
                  <p className="font-mono text-xl font-semibold text-success">
                    {marginPercent}%
                  </p>
                </div>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="ai" className="mt-0 flex flex-col h-[calc(100vh-180px)]">
            <ScrollArea className="flex-1 px-6 py-4">
              <div className="space-y-4">
                {chatMessages.map((message) => (
                  <div
                    key={message.id}
                    className={cn(
                      'flex',
                      message.role === 'user' ? 'justify-end' : 'justify-start'
                    )}
                  >
                    <div
                      className={cn(
                        'max-w-[85%] px-3 py-2 rounded-xl text-sm',
                        message.role === 'user'
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-muted text-foreground'
                      )}
                    >
                      {message.content}
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
            <div className="p-4 border-t border-border">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendChat();
                }}
                className="flex items-center gap-2"
              >
                <Input
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Über dieses Projekt fragen..."
                  className="flex-1 bg-muted/50"
                />
                <Button type="submit" size="icon">
                  <Send className="w-4 h-4" />
                </Button>
              </form>
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};
