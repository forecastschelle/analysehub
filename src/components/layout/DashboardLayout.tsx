import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { AppLayout } from "@/components/layout/AppLayout";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useWorkspace, type ViewFilter } from "@/contexts/WorkspaceContext";
import { useData } from "@/contexts/DataContext";
import { useAuth } from "@/contexts/AuthContext";

const tabs = [
  { label: "Overview", value: "/dashboard" },
  { label: "Growth & YoY", value: "/analysis/yoy" },
  { label: "Risk Radar", value: "/analysis/risk" },
  { label: "Client Insights", value: "/analysis/clients" },
];

export const DashboardLayout = () => {
  const { viewFilter, setViewFilter, viewLabel } = useWorkspace();
  const { dataMode, switchDataMode } = useData();
  const { role } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const activeTab = location.pathname.startsWith("/analysis/")
    ? location.pathname
    : "/dashboard";

  const hideTabs = location.pathname.includes("/simulator");

  return (
    <AppLayout title="Dashboard" subtitle={viewLabel} showGlobalFilter={false}>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 border-b border-border pb-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="min-w-[180px]">
              <Select value={viewFilter} onValueChange={(value) => setViewFilter(value as ViewFilter)}>
                <SelectTrigger className="h-9 text-sm bg-white dark:bg-slate-950">
                  <SelectValue placeholder="Filter wählen" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="global">Global (Alles)</SelectItem>
                  <SelectItem value="client-hub">Client Hub</SelectItem>
                  <SelectItem value="teamx">Team x</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {role === "Global Admin" && (
              <div className="flex items-center rounded-md border border-border bg-muted/30 p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => switchDataMode("real")}
                  className={`px-2 py-1 rounded ${dataMode === "real" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
                >
                  Echte Daten
                </button>
                <button
                  type="button"
                  onClick={() => switchDataMode("mock")}
                  className={`px-2 py-1 rounded ${dataMode === "mock" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
                >
                  Mock Daten
                </button>
              </div>
            )}
          </div>

          {!hideTabs && (
            <Tabs value={activeTab} onValueChange={(value) => navigate(value)}>
              <TabsList className="w-full justify-start">
                {tabs.map((tab) => (
                  <TabsTrigger key={tab.value} value={tab.value}>
                    {tab.label}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
          )}
        </div>

        <Outlet />
      </div>
    </AppLayout>
  );
};
