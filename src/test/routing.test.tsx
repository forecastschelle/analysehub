import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { HashRouter, MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import App from "../App";

// ─── Mock heavy page components to isolate routing ────────────────────────────

vi.mock("../pages/DashboardGlobal", () => ({
  default: () => <div data-testid="page-dashboard">Dashboard</div>,
}));
vi.mock("../pages/Projects", () => ({
  default: () => <div data-testid="page-projects">Projects</div>,
}));
vi.mock("../pages/Team", () => ({
  default: () => <div data-testid="page-team">Team</div>,
}));
vi.mock("../pages/DataHistory", () => ({
  default: () => <div data-testid="page-data-history">DataHistory</div>,
}));
vi.mock("../pages/Settings", () => ({
  default: () => <div data-testid="page-settings">Settings</div>,
}));
vi.mock("../pages/analysis/YearOverYear", () => ({
  default: () => <div data-testid="page-yoy">YearOverYear</div>,
}));
vi.mock("../pages/analysis/RiskRadar", () => ({
  default: () => <div data-testid="page-risk">RiskRadar</div>,
}));
vi.mock("../pages/analysis/ClientInsights", () => ({
  default: () => <div data-testid="page-clients">ClientInsights</div>,
}));
vi.mock("../pages/analysis/ScenarioSimulator", () => ({
  default: () => <div data-testid="page-simulator">ScenarioSimulator</div>,
}));
vi.mock("../pages/NotFound", () => ({
  default: () => <div data-testid="page-not-found">NotFound</div>,
}));

// Mock DashboardLayout to just render children (Outlet)
vi.mock("../components/layout/DashboardLayout", () => ({
  DashboardLayout: () => {
    const { Outlet } = require("react-router-dom");
    return (
      <div data-testid="dashboard-layout">
        <Outlet />
      </div>
    );
  },
}));

// Mock Auth to simulate logged-in user
vi.mock("../contexts/AuthContext", () => ({
  useAuth: () => ({
    isReady: true,
    userName: "TestUser",
    role: "Global Admin",
    setUserName: vi.fn(),
    setRole: vi.fn(),
  }),
}));

// Mock sonner/toaster to avoid rendering issues
vi.mock("@/components/ui/toaster", () => ({
  Toaster: () => null,
}));
vi.mock("@/components/ui/sonner", () => ({
  Toaster: () => null,
}));

// ─── Test helper ──────────────────────────────────────────────────────────────

function renderWithRoute(initialPath: string) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialPath]}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

// ─── Tests ────────────────────────────────────────────────────────────────────

describe("App Routing", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("/ redirects to /dashboard", async () => {
    renderWithRoute("/");
    await waitFor(() => {
      expect(screen.getByTestId("page-dashboard")).toBeInTheDocument();
    });
  });

  it("/dashboard renders Dashboard page", async () => {
    renderWithRoute("/dashboard");
    await waitFor(() => {
      expect(screen.getByTestId("page-dashboard")).toBeInTheDocument();
    });
  });

  it("/projects renders Projects page", async () => {
    renderWithRoute("/projects");
    await waitFor(() => {
      expect(screen.getByTestId("page-projects")).toBeInTheDocument();
    });
  });

  it("/team renders Team page", async () => {
    renderWithRoute("/team");
    await waitFor(() => {
      expect(screen.getByTestId("page-team")).toBeInTheDocument();
    });
  });

  it("/data-history renders DataHistory page", async () => {
    renderWithRoute("/data-history");
    await waitFor(() => {
      expect(screen.getByTestId("page-data-history")).toBeInTheDocument();
    });
  });

  it("/settings renders Settings page", async () => {
    renderWithRoute("/settings");
    await waitFor(() => {
      expect(screen.getByTestId("page-settings")).toBeInTheDocument();
    });
  });

  it("/analysis/yoy renders YearOverYear page", async () => {
    renderWithRoute("/analysis/yoy");
    await waitFor(() => {
      expect(screen.getByTestId("page-yoy")).toBeInTheDocument();
    });
  });

  it("/analysis/risk renders RiskRadar page", async () => {
    renderWithRoute("/analysis/risk");
    await waitFor(() => {
      expect(screen.getByTestId("page-risk")).toBeInTheDocument();
    });
  });

  it("/analysis/clients renders ClientInsights page", async () => {
    renderWithRoute("/analysis/clients");
    await waitFor(() => {
      expect(screen.getByTestId("page-clients")).toBeInTheDocument();
    });
  });

  it("/analysis/simulator renders ScenarioSimulator page", async () => {
    renderWithRoute("/analysis/simulator");
    await waitFor(() => {
      expect(screen.getByTestId("page-simulator")).toBeInTheDocument();
    });
  });

  it("unknown route renders NotFound page", async () => {
    renderWithRoute("/does-not-exist");
    await waitFor(() => {
      expect(screen.getByTestId("page-not-found")).toBeInTheDocument();
    });
  });

  it("deeply nested unknown route renders NotFound page", async () => {
    renderWithRoute("/some/deep/unknown/path");
    await waitFor(() => {
      expect(screen.getByTestId("page-not-found")).toBeInTheDocument();
    });
  });
});

describe("HashRouter integration", () => {
  it("main.tsx uses HashRouter (not BrowserRouter)", async () => {
    // This test verifies that the app entry point uses HashRouter,
    // which is required for Electron file:// protocol to work.
    const mainModule = await import("../main.tsx?raw");
    const source = mainModule.default;

    expect(source).toContain("HashRouter");
    expect(source).not.toContain("BrowserRouter");
  });
});

describe("Electron SPA routing protection", () => {
  it("electron/main.cts has will-navigate handler", async () => {
    // Verify the Electron main process has SPA routing protection
    const fs = await import("fs");
    const path = await import("path");
    const electronMain = fs.readFileSync(
      path.resolve(__dirname, "../../electron/main.cts"),
      "utf-8"
    );

    expect(electronMain).toContain("will-navigate");
    expect(electronMain).toContain("did-fail-load");
    expect(electronMain).toContain("event.preventDefault()");
  });
});
