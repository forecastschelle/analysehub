import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { HashRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import App from "./App.tsx";
import "./index.css";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { DataProvider } from "@/contexts/DataContext";
import { AuthProvider } from "@/contexts/AuthContext";
import { WorkspaceProvider } from "@/contexts/WorkspaceContext";
import { TooltipProvider } from "@/components/ui/tooltip";

const queryClient = new QueryClient();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ThemeProvider>
      <AuthProvider>
        <DataProvider>
          <WorkspaceProvider>
            <QueryClientProvider client={queryClient}>
              <TooltipProvider>
                <HashRouter>
                  <App />
                </HashRouter>
              </TooltipProvider>
            </QueryClientProvider>
          </WorkspaceProvider>
        </DataProvider>
      </AuthProvider>
    </ThemeProvider>
  </StrictMode>
);
