import { useRef, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { AppLayout } from "@/components/layout/AppLayout";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useData } from "@/contexts/DataContext";
import { useAuth } from "@/contexts/AuthContext";
import { exportPageAsPng } from "@/utils/exportUtils";
import { Camera, Loader2 } from "lucide-react";

const tabs = [
  { label: "Overview", value: "/dashboard" },
  { label: "Growth & YoY", value: "/analysis/yoy" },
  { label: "Risk Radar", value: "/analysis/risk" },
  { label: "Client Insights", value: "/analysis/clients" },
];

export const DashboardLayout = () => {
  const { viewLabel } = useWorkspace();
  const { dataMode, switchDataMode } = useData();
  const { role } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const contentRef = useRef<HTMLDivElement>(null);
  const [capturing, setCapturing] = useState(false);

  const activeTab = location.pathname.startsWith("/analysis/")
    ? location.pathname
    : "/dashboard";

  const hideTabs = location.pathname.includes("/simulator");

  const pageLabel = tabs.find(t => t.value === activeTab)?.label ?? "Dashboard";

  const handlePngExport = async () => {
    if (!contentRef.current) return;
    setCapturing(true);
    try {
      const date = new Date().toISOString().slice(0, 10);
      await exportPageAsPng(
        contentRef.current,
        `forecast-${pageLabel.toLowerCase().replace(/\s+/g, '-')}-${date}`
      );
    } finally {
      setCapturing(false);
    }
  };

  return (
    <AppLayout title="Dashboard" subtitle={viewLabel}>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 border-b border-border pb-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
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

            {role === "Global Admin" && !hideTabs && (
              <Button
                variant="outline"
                size="sm"
                className="gap-2 h-8 text-xs"
                onClick={handlePngExport}
                disabled={capturing}
              >
                {capturing ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Camera className="w-3.5 h-3.5" />
                )}
                {capturing ? "Wird erstellt…" : "Als PNG exportieren"}
              </Button>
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

        <div ref={contentRef}>
          <Outlet />
        </div>
      </div>
    </AppLayout>
  );
};
