import { render, screen } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import DashboardPage from "./page"

const { sessionMock, dataMock, redirectMock } = vi.hoisted(() => ({
  sessionMock: vi.fn(),
  dataMock: vi.fn(),
  redirectMock: vi.fn((url: string) => {
    throw new Error(`REDIRECT:${url}`)
  }),
}))

vi.mock("next/navigation", () => ({
  redirect: redirectMock,
  usePathname: () => "/dashboard",
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    refresh: vi.fn(),
  }),
  useSearchParams: () => new URLSearchParams(),
}))

vi.mock("@/lib/server/dashboard-session", () => ({
  getDashboardSession: sessionMock,
}))

vi.mock("@/lib/server/dashboard-data", () => ({
  getDashboardInitialData: dataMock,
}))

vi.mock("@/components/dashboard/dashboard-view", () => ({
  DashboardView: () => <div data-testid="dashboard-view" />,
}))

vi.mock("@/components/dashboard/adaptive-dashboard", () => ({
  AdaptiveDashboard: () => <div data-testid="adaptive-dashboard" />,
}))

vi.mock("@/components/common/page-transition", () => ({
  FadeIn: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}))

describe("Dashboard page (server component)", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    dataMock.mockResolvedValue({ stats: null, charts: null, branches: [] })
  })

  it("redirige a /login cuando no hay sesión", async () => {
    sessionMock.mockResolvedValue(null)

    await expect(DashboardPage()).rejects.toThrow("REDIRECT:/login")
    expect(dataMock).not.toHaveBeenCalled()
  })

  it("sin permiso muestra el alert de acceso denegado y no consulta datos", async () => {
    sessionMock.mockResolvedValue({
      userId: "u1",
      isAdmin: false,
      canViewDashboard: false,
    })

    const ui = await DashboardPage()
    render(ui)

    expect(
      screen.getByText(/No tienes permisos para acceder al dashboard/i),
    ).toBeInTheDocument()
    expect(dataMock).not.toHaveBeenCalled()
  })

  it("un usuario no admin ve el dashboard adaptativo sin consultas completas", async () => {
    sessionMock.mockResolvedValue({
      userId: "u1",
      isAdmin: false,
      canViewDashboard: true,
    })

    const ui = await DashboardPage()
    render(ui)

    expect(screen.getByTestId("adaptive-dashboard")).toBeInTheDocument()
    expect(dataMock).not.toHaveBeenCalled()
  })

  it("un admin recibe el dashboard con datos resueltos en servidor", async () => {
    const initial = {
      stats: { todaySalesTotal: 1 },
      charts: { salesByDay: [] },
      branches: [{ id: "b1", name: "Central" }],
    }
    dataMock.mockResolvedValue(initial)
    sessionMock.mockResolvedValue({
      userId: "u1",
      isAdmin: true,
      canViewDashboard: true,
    })

    const ui = await DashboardPage()
    render(ui)

    expect(screen.getByTestId("dashboard-view")).toBeInTheDocument()
    expect(dataMock).toHaveBeenCalledTimes(1)
  })
})
