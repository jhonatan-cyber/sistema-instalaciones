import { render, screen } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import userEvent from "@testing-library/user-event";
import type { ModuleStats } from "@/hooks/use-adaptive-dashboard";
import { AdaptiveDashboard } from "./adaptive-dashboard";

const refreshStats = vi.fn();

vi.mock("@/hooks/use-adaptive-dashboard", () => ({
  useAdaptiveDashboard: vi.fn(() => ({
    dashboardData: {},
    isLoading: false,
    isRefreshing: false,
    error: null,
    availableModules: [],
    refreshStats,
  })),
}));

vi.mock("@/hooks/use-dashboard-alerts", () => ({
  useDashboardAlerts: vi.fn(() => ({
    alerts: [],
    isLoading: false,
    isRefreshing: false,
  })),
}));

vi.mock("@/components/dashboard/task-center", () => ({
  TaskCenter: ({ alerts }: { alerts: unknown[] }) => (
    <div data-testid="task-center">Task Center ({alerts.length})</div>
  ),
}));

import { useAdaptiveDashboard } from "@/hooks/use-adaptive-dashboard";

const mockUseAdaptiveDashboard = vi.mocked(useAdaptiveDashboard);

function mockHook(overrides: Partial<ReturnType<typeof useAdaptiveDashboard>>) {
  mockUseAdaptiveDashboard.mockReturnValue({
    dashboardData: {},
    isLoading: false,
    isRefreshing: false,
    error: null,
    availableModules: [],
    refreshStats,
    ...overrides,
  });
}

describe("AdaptiveDashboard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockHook({});
  });

  it("renders error alert with retry button that refreshes", async () => {
    const user = userEvent.setup();
    mockHook({ error: "Error al cargar dashboard" });
    render(<AdaptiveDashboard />);

    expect(screen.getByText("Error al cargar dashboard")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /reintentar/i }));
    expect(refreshStats).toHaveBeenCalled();
  });

  it("renders skeletons while loading", () => {
    mockHook({ isLoading: true });
    const { container } = render(<AdaptiveDashboard />);
    // 4 + 3 skeletons
    expect(container.querySelectorAll(".animate-pulse").length).toBeGreaterThanOrEqual(7);
  });

  it("renders no-permissions alert when no modules available", () => {
    render(<AdaptiveDashboard />);
    expect(
      screen.getByText(/No tienes permisos para ver ningún módulo del dashboard/i)
    ).toBeInTheDocument();
  });

  it("renders a refresh button that forces a refetch", async () => {
    const user = userEvent.setup();
    mockHook({
      availableModules: ["sales"],
      dashboardData: {
        sales: { todayTotal: 100, todayCount: 1, monthTotal: 500, monthCount: 3 },
      } as ModuleStats,
    });
    render(<AdaptiveDashboard />);

    await user.click(screen.getByRole("button", { name: "Actualizar" }));
    expect(refreshStats).toHaveBeenCalledTimes(1);
  });

  it("disables the refresh button and shows spinner while refreshing", () => {
    mockHook({
      availableModules: ["sales"],
      dashboardData: {
        sales: { todayTotal: 100, todayCount: 1, monthTotal: 500, monthCount: 3 },
      } as ModuleStats,
      isRefreshing: true,
    });
    render(<AdaptiveDashboard />);

    const button = screen.getByRole("button", { name: "Actualizando..." });
    expect(button).toBeDisabled();
    expect(button.querySelector("svg.animate-spin")).toBeTruthy();
  });

  it("muestra el indicador de última actualización cuando hay módulos cargados", () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date(2026, 7, 11, 13, 45));
      mockHook({
        availableModules: ["sales"],
        dashboardData: {
          sales: { todayTotal: 100, todayCount: 1, monthTotal: 500, monthCount: 3 },
        } as ModuleStats,
      });
      render(<AdaptiveDashboard />);

      expect(
        screen.getByText(/Última actualización: \d{1,2}:\d{2}/)
      ).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it("mantiene la hora durante el refetch y la refresca al terminar", () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date(2026, 7, 11, 13, 45));
      mockHook({
        availableModules: ["sales"],
        dashboardData: {
          sales: { todayTotal: 100, todayCount: 1, monthTotal: 500, monthCount: 3 },
        } as ModuleStats,
      });
      const { rerender } = render(<AdaptiveDashboard />);

      const first = screen.getByText(/Última actualización:/).textContent;
      expect(first).toMatch(/Última actualización: \d{1,2}:\d{2}/);

      // Refetch en curso: se mantiene el último valor conocido
      mockHook({
        availableModules: ["sales"],
        dashboardData: {
          sales: { todayTotal: 100, todayCount: 1, monthTotal: 500, monthCount: 3 },
        } as ModuleStats,
        isRefreshing: true,
      });
      rerender(<AdaptiveDashboard />);
      expect(screen.getByText(/Última actualización:/).textContent).toBe(first);

      // Termina el refetch 5 min después → la hora se actualiza
      vi.setSystemTime(new Date(2026, 7, 11, 13, 50));
      mockHook({
        availableModules: ["sales"],
        dashboardData: {
          sales: { todayTotal: 100, todayCount: 1, monthTotal: 500, monthCount: 3 },
        } as ModuleStats,
        isRefreshing: false,
      });
      rerender(<AdaptiveDashboard />);
      expect(screen.getByText(/Última actualización:/).textContent).not.toBe(first);
    } finally {
      vi.useRealTimers();
    }
  });

  it("no muestra el indicador de última actualización sin módulos disponibles", () => {
    render(<AdaptiveDashboard />);

    expect(screen.queryByText(/Última actualización:/)).not.toBeInTheDocument();
  });

  it("renders primary and secondary module widgets with module names footer", () => {
    mockHook({
      availableModules: ["sales", "inventory", "cash", "clients"],
      dashboardData: {
        sales: { todayTotal: 100, todayCount: 1, monthTotal: 500, monthCount: 3 },
        inventory: { totalProducts: 42, lowStockCount: 5, totalValue: 0, categories: 3 },
        cash: { openBoxes: 1, todayIncome: 100, todayExpenses: 0, balance: 100 },
        clients: { totalActive: 20, newThisMonth: 3, topSpenders: 2, avgPurchase: 150 },
      } as ModuleStats,
    });
    render(<AdaptiveDashboard />);

    // sales + inventory are primary (priority), cash + clients secondary
    expect(screen.getByText("Ventas de Hoy")).toBeInTheDocument();
    expect(screen.getByText("Productos en Stock")).toBeInTheDocument();
    expect(screen.getByText("Cajas Abiertas")).toBeInTheDocument();
    expect(screen.getByText("Clientes Activos")).toBeInTheDocument();

    expect(
      screen.getByText(/Mostrando datos de 4 módulos:/)
    ).toBeInTheDocument();
    expect(screen.getByText(/Ventas, Inventario, Caja, Clientes/)).toBeInTheDocument();
  });

  it("handles singular 'módulo' in footer and maps names", () => {
    mockHook({
      availableModules: ["expenses"],
      dashboardData: {
        expenses: { monthTotal: 300, monthCount: 7, todayTotal: 0, categories: 2 },
      } as ModuleStats,
    });
    render(<AdaptiveDashboard />);
    expect(screen.getByText(/Mostrando datos de 1 módulo:/)).toBeInTheDocument();
    // La etiqueta del footer es exactamente "Gastos" (no confundir con el
    // título del widget "Gastos del Mes")
    expect(screen.getByText(/^Gastos$/)).toBeInTheDocument();
  });

  it("renders unknown module names as-is in footer", () => {
    mockHook({
      availableModules: ["custom-module"],
      dashboardData: {},
    });
    render(<AdaptiveDashboard />);
    expect(screen.getByText(/Mostrando datos de 1 módulo:/)).toBeInTheDocument();
    expect(screen.getByText(/custom-module/)).toBeInTheDocument();
  });
});
