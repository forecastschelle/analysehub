import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Routes, Route, Navigate } from "react-router-dom";
import DashboardGlobal from "./pages/DashboardGlobal";
import Projects from "./pages/Projects";
import Team from "./pages/Team";
import DataHistory from "./pages/DataHistory";
import Settings from "./pages/Settings";
import NotFound from "./pages/NotFound";
import Chat from "./pages/Chat";
import YearOverYear from "./pages/analysis/YearOverYear";
import RiskRadar from "./pages/analysis/RiskRadar";
import ClientInsights from "./pages/analysis/ClientInsights";
import ScenarioSimulator from "./pages/analysis/ScenarioSimulator";
import { DashboardLayout } from "./components/layout/DashboardLayout";
import { LoginScreen } from "./components/auth/LoginScreen";
import { useAuth } from "./hooks/useAuth";

const App = () => {
  const { isAuthenticated, isReady, login } = useAuth();

  if (!isReady) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-slate-900">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-500 border-t-transparent" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <LoginScreen onLogin={login} />;
  }

  return (
    <>
      <Toaster />
      <Sonner />
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route element={<DashboardLayout />}>
          <Route path="/dashboard" element={<DashboardGlobal />} />
          <Route path="/analysis/yoy" element={<YearOverYear />} />
          <Route path="/analysis/risk" element={<RiskRadar />} />
          <Route path="/analysis/clients" element={<ClientInsights />} />
          <Route path="/analysis/simulator" element={<ScenarioSimulator />} />
        </Route>
        <Route path="/projects" element={<Projects />} />
        <Route path="/team" element={<Team />} />
        <Route path="/data-history" element={<DataHistory />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/chat" element={<Chat />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  );
};

export default App;
