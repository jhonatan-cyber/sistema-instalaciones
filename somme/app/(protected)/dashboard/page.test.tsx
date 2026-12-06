import { render, screen, fireEvent, waitFor } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import Dashboard from "./page"

const { mocks, toastMocks } = vi.hoisted(() => ({
  toastMocks: {
    success: vi.fn(),
    info: vi.fn(),
  },
  mocks: {
    isAdmin: true,
    hasPermission: true,
    statsLoading: false,
    statsIsFetching: false,
    statsRefetch: vi.fn(),
    chartsRefetch: vi.fn(),
    financialRefetch: vi.fn(),
    branchesRefetch: vi.fn(),
    stats: {
      todaySalesTotal: 1250,
      todaySalesCount: 3,
      salesByBranch: [],
      totalProducts: 50,
      lowStockCount: 2,
      pendingCommissionsTotal: 0,
      pendingCommissionsCount: 0,
      recentSales: [],
      lowStockProducts: [],
      operationalAlerts: [],
    },
    charts: {
      salesByDay: [],
      topProducts: [],
      salesByCategory: [],
      paymentMethods: [],
    },
    financial: {
      expenses: { total: 0, count: 0 },
      inventory: { totalProducts: 0, totalInvestment: 0 },
      sales: { totalSales: 0, totalInvestment: 0, profit: 0, profitPercentage: 0 },
    },
  },
}))

vi.mock("sonner", () => ({
  toast: {
    success: toastMocks.success,
    info: toastMocks.info,
  },
}))

vi.mock("@/hooks/use-permissions", () => ({
  usePermissions: () => ({
    isAdmin: () => mocks.isAdmin,
    hasPermission: () => mocks.hasPermission,
  }),
}))

vi.mock("@/hooks/use-dashboard-data", () => ({
  useDashboardStats: () => ({
    data: mocks.statsLoading ? undefined : mocks.stats,
    isLoading: mocks.statsLoading,
    isFetching: mocks.statsIsFetching,
    error: null,
    refetch: mocks.statsRefetch,
  }),
  useDashboardCharts: () => ({
    data: mocks.charts,
    isLoading: false,
    isFetching: false,
    error: null,
    refetch: mocks.chartsRefetch,
  }),
  useDashboardBranches: () => ({
    data: [],
    isLoading: false,
    isFetching: false,
    error: null,
    refetch: mocks.branchesRefetch,
  }),
  useDashboardFinancial: () => ({
    data: mocks.financial,
    isLoading: false,
    isFetching: false,
    error: null,
    refetch: mocks.financialRefetch,
  }),
}))

// Stubs de los componentes hijos: el test se enfoca en la lógica del page
// (botón de refrescar), no en el render de los widgets.
vi.mock("@/components/dashboard/dashboard-stats", () => ({
  DashboardStats: () => <div data-testid="dashboard-stats" />,
}))
vi.mock("@/components/dashboard/dashboard-charts", () => ({
  DashboardCharts: () => <div data-testid="dashboard-charts" />,
}))
vi.mock("@/components/dashboard/financial-card", () => ({
  FinancialCard: () => <div data-testid="financial-card" />,
}))
vi.mock("@/components/dashboard/dashboard-alerts", () => ({
  DashboardAlerts: () => <div data-testid="dashboard-alerts" />,
}))
vi.mock("@/components/dashboard/adaptive-dashboard", () => ({
  AdaptiveDashboard: () => <div data-testid="adaptive-dashboard" />,
}))

describe("Dashboard page", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.isAdmin = true
    mocks.hasPermission = true
    mocks.statsLoading = false
    mocks.statsIsFetching = false
  })

  it("muestra el botón Actualizar y al hacer click fuerza el refetch de stats, charts, financial y sucursales", async () => {
    render(<Dashboard />)

    const button = screen.getByRole("button", { name: "Actualizar" })
    expect(screen.getByText("Panel de control completo y estadísticas detalladas")).toBeInTheDocument()
    expect(screen.getByTestId("dashboard-stats")).toBeInTheDocument()
    expect(screen.getByTestId("dashboard-charts")).toBeInTheDocument()

    fireEvent.click(button)

    await waitFor(() => {
      expect(mocks.statsRefetch).toHaveBeenCalledTimes(1)
      expect(mocks.chartsRefetch).toHaveBeenCalledTimes(1)
      expect(mocks.financialRefetch).toHaveBeenCalledTimes(1)
      expect(mocks.branchesRefetch).toHaveBeenCalledTimes(1)
    })
  })

  it("muestra el spinner y deshabilita el botón mientras refresca", () => {
    mocks.statsIsFetching = true

    render(<Dashboard />)

    const button = screen.getByRole("button", { name: "Actualizando..." })
    expect(button).toBeDisabled()
    expect(button.querySelector("svg.animate-spin")).toBeTruthy()
  })

  it("muestra un toast de confirmación cuando el refetch manual detecta cambios en los datos", () => {
    const { rerender } = render(<Dashboard />)

    fireEvent.click(screen.getByRole("button", { name: "Actualizar" }))

    // Refetch en curso…
    mocks.statsIsFetching = true
    rerender(<Dashboard />)
    // …y mientras tanto los datos cambian en el servidor
    mocks.stats.todaySalesTotal = 1300
    mocks.statsIsFetching = false
    rerender(<Dashboard />)

    expect(toastMocks.success).toHaveBeenCalledTimes(1)
    expect(toastMocks.success).toHaveBeenCalledWith(
      "Datos actualizados",
      expect.objectContaining({ description: expect.any(String) }),
    )
    expect(toastMocks.info).not.toHaveBeenCalled()
  })

  it("muestra toast de sin cambios cuando el refetch manual no detecta cambios", () => {
    const { rerender } = render(<Dashboard />)

    fireEvent.click(screen.getByRole("button", { name: "Actualizar" }))

    mocks.statsIsFetching = true
    rerender(<Dashboard />)
    mocks.statsIsFetching = false
    rerender(<Dashboard />)

    expect(toastMocks.success).not.toHaveBeenCalled()
    expect(toastMocks.info).toHaveBeenCalledTimes(1)
    expect(toastMocks.info).toHaveBeenCalledWith(
      "Sin cambios",
      expect.objectContaining({ description: expect.any(String) }),
    )
  })

  it("no dispara toast cuando el refetch viene del polling (sin click previo)", () => {
    const { rerender } = render(<Dashboard />)

    // Ciclo de polling de 60s sin haber tocado el botón
    mocks.statsIsFetching = true
    rerender(<Dashboard />)
    mocks.statsIsFetching = false
    rerender(<Dashboard />)

    expect(toastMocks.success).not.toHaveBeenCalled()
    expect(toastMocks.info).not.toHaveBeenCalled()
  })

  it("muestra la hora de última actualización y la refresca al terminar un refetch", () => {
    vi.useFakeTimers()
    try {
      vi.setSystemTime(new Date(2026, 7, 11, 13, 45))
      mocks.statsIsFetching = false
      const { rerender } = render(<Dashboard />)

      const first = screen.getByText(/Última actualización:/).textContent
      expect(first).toMatch(/Última actualización: \d{1,2}:\d{2}/)

      // Refetch en curso: se mantiene el último valor conocido
      mocks.statsIsFetching = true
      rerender(<Dashboard />)
      expect(screen.getByText(/Última actualización:/).textContent).toBe(first)

      // Termina el refetch 5 min después → la hora se actualiza
      vi.setSystemTime(new Date(2026, 7, 11, 13, 50))
      mocks.statsIsFetching = false
      rerender(<Dashboard />)
      expect(screen.getByText(/Última actualización:/).textContent).not.toBe(first)
    } finally {
      vi.useRealTimers()
    }
  })

  it("muestra skeletons mientras cargan los datos", () => {
    mocks.statsLoading = true

    const { container } = render(<Dashboard />)

    expect(screen.queryByRole("button", { name: "Actualizar" })).not.toBeInTheDocument()
    expect(container.querySelectorAll(".animate-pulse").length).toBeGreaterThan(0)
  })

  it("sin permisos muestra el alert de acceso denegado", () => {
    mocks.hasPermission = false

    render(<Dashboard />)

    expect(
      screen.getByText(/No tienes permisos para acceder al dashboard/i),
    ).toBeInTheDocument()
  })

  it("un usuario no admin ve el dashboard adaptativo", () => {
    mocks.isAdmin = false

    render(<Dashboard />)

    expect(screen.getByTestId("adaptive-dashboard")).toBeInTheDocument()
  })
})
