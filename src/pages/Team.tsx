import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Users, TrendingUp, Calendar, Briefcase, Globe, Building2, Layers, Search, X } from 'lucide-react';
import { AppLayout } from '@/components/layout/AppLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { formatCurrency } from '@/data/mockData';
import { useWorkspace, type ViewFilter } from '@/contexts/WorkspaceContext';
import { useData } from '@/contexts/DataContext';
import { useAuth } from '@/contexts/AuthContext';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import type { TeamMember } from '@/data/mockData';
import { TeamMemberDetail } from '@/components/team/TeamMemberDetail';

const Team = () => {
  const { viewFilter, setViewFilter, viewLabel } = useWorkspace();
  const { getFilteredTeamMembers, getFilteredProjects } = useData();
  const { role } = useAuth();
  const [teamSearchQuery, setTeamSearchQuery] = useState('');
  const [selectedMember, setSelectedMember] = useState<TeamMember | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);

  const baseTeamMembers = getFilteredTeamMembers(viewFilter);
  const teamMembers = useMemo(() => {
    const q = teamSearchQuery.trim().toLowerCase();
    if (!q) return baseTeamMembers;
    return baseTeamMembers.filter((m) => {
      const haystack = `${m.name} ${m.initials} ${m.role}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [baseTeamMembers, teamSearchQuery]);

  const projectsForDetail = useMemo(() => getFilteredProjects(viewFilter), [getFilteredProjects, viewFilter]);

  const openMemberDetails = (member: TeamMember) => {
    setSelectedMember(member);
    setDetailsOpen(true);
  };

  const totalRevenue = teamMembers.reduce((sum, m) => sum + m.totalRevenue, 0);
  const totalProjects = teamMembers.reduce((sum, m) => sum + m.projectCount, 0);
  const pmCount = teamMembers.filter((m) => m.role === 'PM').length;
  const controllerCount = teamMembers.filter((m) => m.role === 'Controller').length;
  const canViewRevenue = role === 'Global Admin';

  return (
    <AppLayout title="Team" subtitle={`Ressourcenübersicht ${viewLabel}`}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center gap-3 md:justify-between">
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">Ansicht:</span>
            <div className="w-48">
              <Select value={viewFilter} onValueChange={(v) => setViewFilter(v as ViewFilter)}>
                <SelectTrigger className="h-9">
                  <SelectValue placeholder="Filter wählen" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="global">
                    <span className="inline-flex items-center gap-2">
                      <Globe className="w-4 h-4 text-success" />
                      Alle
                    </span>
                  </SelectItem>
                  <SelectItem value="client-hub">
                    <span className="inline-flex items-center gap-2">
                      <Building2 className="w-4 h-4 text-primary" />
                      Client Hub
                    </span>
                  </SelectItem>
                  <SelectItem value="teamx">
                    <span className="inline-flex items-center gap-2">
                      <Layers className="w-4 h-4 text-purple-500" />
                      Team x
                    </span>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Team Search (extra inside Team view) */}
          <div className="relative w-full md:w-80">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              value={teamSearchQuery}
              onChange={(e) => setTeamSearchQuery(e.target.value)}
              placeholder="Team durchsuchen..."
              className="h-9 pl-9 pr-9 bg-muted/50"
            />
            {teamSearchQuery.trim().length > 0 && (
              <button
                type="button"
                aria-label="Teamsuche löschen"
                onClick={() => setTeamSearchQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground hover:bg-muted"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {!canViewRevenue && (
          <div className="rounded-xl border border-border bg-warning/10 text-warning px-4 py-3 text-sm">
            Finanzdaten in dieser Ansicht ausgeblendet (Berechtigung fehlt).
          </div>
        )}

        {/* Summary Cards */}
        <div className={`grid grid-cols-1 md:grid-cols-${canViewRevenue ? '4' : '3'} gap-4`}>
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-4 rounded-xl border border-border bg-card"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary/20 flex items-center justify-center">
                <Users className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-semibold text-foreground">{teamMembers.length}</p>
                <p className="text-sm text-muted-foreground">Teammitglieder</p>
              </div>
            </div>
          </motion.div>
          {canViewRevenue ? (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 }}
              className="p-4 rounded-xl border border-border bg-card"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-success/20 flex items-center justify-center">
                  <TrendingUp className="w-5 h-5 text-success" />
                </div>
                <div>
                  <p className="text-2xl font-semibold text-foreground">{formatCurrency(totalRevenue)}</p>
                  <p className="text-sm text-muted-foreground">Gesamtumsatz</p>
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 }}
              className="p-4 rounded-xl border border-border bg-card"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-success/20 flex items-center justify-center">
                  <TrendingUp className="w-5 h-5 text-success" />
                </div>
                <div>
                  <p className="text-2xl font-semibold text-foreground">Stabil</p>
                  <p className="text-sm text-muted-foreground">Health-Status</p>
                </div>
              </div>
            </motion.div>
          )}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="p-4 rounded-xl border border-border bg-card"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-info/20 flex items-center justify-center">
                <Briefcase className="w-5 h-5 text-info" />
              </div>
              <div>
                <p className="text-2xl font-semibold text-foreground">{totalProjects}</p>
                <p className="text-sm text-muted-foreground">Projekte gesamt</p>
              </div>
            </div>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="p-4 rounded-xl border border-border bg-card"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-warning/20 flex items-center justify-center">
                <Calendar className="w-5 h-5 text-warning" />
              </div>
              <div>
                <p className="text-2xl font-semibold text-foreground">{pmCount} PM / {controllerCount} C</p>
                <p className="text-sm text-muted-foreground">Rollenverteilung</p>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Team Table */}
        <div className="rounded-xl border border-border bg-card overflow-hidden">
          <div
            className={`hidden md:grid ${canViewRevenue
              ? 'grid-cols-[minmax(200px,1fr)_140px_140px_140px_140px]'
              : 'grid-cols-[minmax(200px,1fr)_140px_140px_140px]'} bg-muted/40 text-xs font-medium text-muted-foreground px-4 py-2`}
          >
            <div>Name</div>
            <div>Rolle</div>
            <div>Department</div>
            <div className="text-right">Projekte</div>
            {canViewRevenue && <div className="text-right">Umsatz</div>}
          </div>
          <div className="divide-y divide-border">
            {teamMembers.map((member, index) => (
              <motion.div
                key={member.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.03 }}
                className={`grid grid-cols-1 md:${canViewRevenue
                  ? 'grid-cols-[minmax(200px,1fr)_140px_140px_140px_140px]'
                  : 'grid-cols-[minmax(200px,1fr)_140px_140px_140px]'} gap-2 px-4 py-3 hover:bg-muted/40 cursor-pointer`}
                onClick={() => openMemberDetails(member)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') openMemberDetails(member);
                }}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar className="w-10 h-10">
                    <AvatarFallback className="bg-primary/20 text-primary font-medium">
                      {member.initials}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <div className="truncate font-medium text-foreground">{member.name}</div>
                    <div className="text-xs text-muted-foreground">{member.initials}</div>
                  </div>
                </div>
                <div className="flex items-center">
                  <Badge variant={member.role === 'PM' ? 'default' : 'secondary'} className="text-xs">
                    {member.role === 'PM' ? 'Projekt Manager' : 'Controller'}
                  </Badge>
                </div>
                <div className="flex items-center">
                  <Badge
                    variant="outline"
                    className={member.department === 'client-hub'
                      ? 'border-primary/40 bg-primary/10 text-primary'
                      : 'border-purple-500/40 bg-purple-500/10 text-purple-500'}
                  >
                    {member.department === 'client-hub' ? 'Client Hub' : 'Team x'}
                  </Badge>
                </div>
                <div className="md:text-right text-sm text-foreground">{member.projectCount}</div>
                {canViewRevenue && (
                  <div className="md:text-right text-sm font-mono text-foreground">
                    {formatCurrency(member.totalRevenue)}
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        </div>

        <TeamMemberDetail
          open={detailsOpen}
          onOpenChange={setDetailsOpen}
          member={selectedMember}
          projects={projectsForDetail}
        />
      </div>
    </AppLayout>
  );
};

export default Team;
