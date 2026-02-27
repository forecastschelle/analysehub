import { motion } from 'framer-motion';
import { Users, Briefcase, TrendingUp, Calendar } from 'lucide-react';
import { AppLayout } from '@/components/layout/AppLayout';
import { KPICard } from '@/components/shared/KPICard';
import { teamMembers, formatCurrency } from '@/data/mockData';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';

const Teamx = () => {
  const totalProjects = teamMembers.reduce((sum, m) => sum + m.projectCount, 0);
  const totalRevenue = teamMembers.reduce((sum, m) => sum + m.totalRevenue, 0);
  const avgCapacity = 72; // Mock capacity

  return (
    <AppLayout title="team x" subtitle="Ressourcen und Kapazitäten">
      <div className="space-y-6">
        {/* KPIs */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <KPICard
            title="Teammitglieder"
            value={teamMembers.length.toString()}
            subtitle="PMs und Controller"
            icon={<Users className="w-5 h-5" />}
            variant="primary"
          />
          <KPICard
            title="Aktive Projekte"
            value={totalProjects.toString()}
            subtitle="Über alle Mitarbeiter"
            icon={<Briefcase className="w-5 h-5" />}
          />
          <KPICard
            title="Gesamtvolumen"
            value={formatCurrency(totalRevenue)}
            subtitle="Zugewiesene Prognosen"
            icon={<TrendingUp className="w-5 h-5" />}
            variant="success"
          />
          <KPICard
            title={
              <span className="flex items-center gap-1.5">
                Ø Auslastung
                <span className="text-[10px] font-normal text-muted-foreground/70 bg-muted px-1.5 py-0.5 rounded">
                  Beispiel
                </span>
              </span>
            }
            value={`${avgCapacity}%`}
            subtitle="Team-Durchschnitt"
            icon={<Calendar className="w-5 h-5" />}
            variant="warning"
          />
        </div>

        {/* Team Grid */}
        <div className="rounded-xl border border-border bg-card">
          <div className="px-6 py-4 border-b border-border">
            <h3 className="font-semibold text-foreground">Teamübersicht</h3>
          </div>
          <div className="divide-y divide-border">
            {teamMembers.map((member, index) => {
              const capacity = 50 + Math.random() * 40; // Mock capacity per person
              return (
                <motion.div
                  key={member.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="px-6 py-4 flex items-center gap-6 hover:bg-accent/50 transition-colors cursor-pointer"
                >
                  {/* Avatar */}
                  <Avatar className="w-12 h-12">
                    <AvatarFallback className="bg-primary/20 text-primary font-medium">
                      {member.initials}
                    </AvatarFallback>
                  </Avatar>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-foreground">{member.name}</span>
                      <Badge variant="secondary" className="text-xs">
                        {member.role}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {member.projectCount} Projekte · {formatCurrency(member.totalRevenue)}
                    </p>
                  </div>

                  {/* Capacity */}
                  <div className="w-48">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs text-muted-foreground">Auslastung</span>
                      <span className="text-xs font-medium font-mono">{capacity.toFixed(0)}%</span>
                    </div>
                    <Progress
                      value={capacity}
                      className="h-2"
                    />
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>
    </AppLayout>
  );
};

export default Teamx;
