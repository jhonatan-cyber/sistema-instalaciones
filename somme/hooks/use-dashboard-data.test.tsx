import { renderHook, waitFor } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import {
  useDashboardStats,
  useDashboardCharts,
  useDashboardBranches,
  useDashboardFinancial,
} from "./use-dashboard-data"
import { apiFetchJson } from "@/lib/api-config"
import { createQueryClient, createQueryWrapper } from "../test/hooks-test-utils"

vi.mock("@/lib/api-config", () => ({
  apiFetchJson: vi.fn(),
}))

const stats = {
  todaySalesTotal: 1250,
  todaySalesCount: 3,
  salesByBranch: [{ branch: "Centro", total: 1250, count: 3 }],
  totalProducts: 50,
  lowStockCount: 2,
  pendingCommissionsTotal: 0,
  pendingCommissionsCount: 0,
  recentSales: [],
  lowStockProducts: [],
  operationalAlerts: [],
}

const charts = {
  salesByDay: [{ date: "2026-08-11", total: 1250 }],
  topProducts: [],
  salesByCategory: [],
  paymentMethods: [{ method: "efectivo", count: 3 }],
}

const branches = [{ id: "b1", name: "Sucursal Centro" }]

const financial = {
  expenses: { total: 100, count: 1 },
  inventory: { totalProducts: 50, totalInvestment: 5000 },
  sales: { totalSales: 1250, totalInvestment: 800, profit: 450, profitPercentage: 56.25 },
}

describe("use-dashboard-data", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(apiFetchJson).mockImplementation((url: string) => {
      if (url.startsWith("/api/dashboard/stats")) return Promise.resolve(stats)
      if (url.startsWith("/api/dashboard/charts")) return Promise.resolve(charts)
      if (url.startsWith("/api/branches")) return Promise.resolve(branches)
      return Promise.resolve(financial)
    })
  })

  it("stats se carga con la URL correcta y polling de 60s", async () => {
    vi.useFakeTimers()
    try {
      const client = createQueryClient()
      const { result } = renderHook(() => useDashboardStats(true), {
        wrapper: createQueryWrapper(client),
      })

      await vi.waitFor(() => expect(result.current.isSuccess).toBe(true))

      expect(result.current.data?.todaySalesTotal).toBe(1250)
      expect(apiFetchJson).toHaveBeenCalledWith("/api/dashboard/stats")
      expect(apiFetchJson).toHaveBeenCalledTimes(1)

      // Polling: a los 60s re-fetcha en background sin intervención manual
      vi.mocked(apiFetchJson).mockClear()
      await vi.advanceTimersByTimeAsync(60_000)
      await vi.waitFor(() =>
        expect(apiFetchJson).toHaveBeenCalledWith("/api/dashboard/stats"),
      )
      expect(result.current.data?.todaySalesTotal).toBe(1250)
    } finally {
      vi.useRealTimers()
    }
  })

  it("charts y branches se cargan con sus URLs", async () => {
    const client = createQueryClient()
    const { result: chartsResult } = renderHook(() => useDashboardCharts("7days", true), {
      wrapper: createQueryWrapper(client),
    })
    const { result: branchesResult } = renderHook(() => useDashboardBranches(true), {
      wrapper: createQueryWrapper(client),
    })

    await waitFor(() => expect(chartsResult.current.isSuccess).toBe(true))
    await waitFor(() => expect(branchesResult.current.isSuccess).toBe(true))

    expect(apiFetchJson).toHaveBeenCalledWith("/api/dashboard/charts?period=7days")
    expect(apiFetchJson).toHaveBeenCalledWith("/api/branches")
    expect(chartsResult.current.data?.paymentMethods).toEqual([{ method: "efectivo", count: 3 }])
    expect(branchesResult.current.data).toHaveLength(1)
  })

  it("con enabled=false no se hace ningún fetch", async () => {
    const client = createQueryClient()
    const { result } = renderHook(() => useDashboardStats(false), {
      wrapper: createQueryWrapper(client),
    })

    await waitFor(() => expect(result.current.isPending).toBe(true))

    expect(apiFetchJson).not.toHaveBeenCalled()
  })

  it("financial hace fetch solo después del debounce de 300ms", async () => {
    vi.useFakeTimers()
    try {
      const client = createQueryClient()
      const { result, rerender } = renderHook(
        ({ params, enabled }) => useDashboardFinancial(params, enabled),
        {
          initialProps: { params: "expensesStart=2026-08-01&expensesEnd=2026-08-11", enabled: true },
          wrapper: createQueryWrapper(client),
        },
      )

      await vi.waitFor(() => expect(result.current.isSuccess).toBe(true))
      expect(apiFetchJson).toHaveBeenCalledWith(
        "/api/dashboard/financial?expensesStart=2026-08-01&expensesEnd=2026-08-11",
      )

      vi.mocked(apiFetchJson).mockClear()

      rerender({ params: "expensesStart=2026-08-01&expensesEnd=2026-08-15", enabled: true })
      // Con el debounce pendiente el query está deshabilitado: no debe fetchar
      expect(apiFetchJson).not.toHaveBeenCalled()

      await vi.advanceTimersByTimeAsync(300)
      await vi.waitFor(() =>
        expect(apiFetchJson).toHaveBeenCalledWith(
          "/api/dashboard/financial?expensesStart=2026-08-01&expensesEnd=2026-08-15",
        ),
      )
    } finally {
      vi.useRealTimers()
    }
  })

  it("financial devuelve null con enabled=false", async () => {
    const client = createQueryClient()
    const { result } = renderHook(() => useDashboardFinancial("a=1", false), {
      wrapper: createQueryWrapper(client),
    })

    await waitFor(() => expect(result.current.isPending).toBe(true))

    expect(apiFetchJson).not.toHaveBeenCalled()
    expect(result.current.data).toBeUndefined()
  })

  it("branches devuelve [] si la API no responde un array", async () => {
    vi.mocked(apiFetchJson).mockResolvedValue({ notAnArray: true })
    const client = createQueryClient()
    const { result } = renderHook(() => useDashboardBranches(true), {
      wrapper: createQueryWrapper(client),
    })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(result.current.data).toEqual([])
  })

  it("propaga los errores de la API", async () => {
    vi.mocked(apiFetchJson).mockRejectedValue(new Error("Sin permisos"))
    const client = createQueryClient()
    const { result } = renderHook(() => useDashboardStats(true), {
      wrapper: createQueryWrapper(client),
    })

    await waitFor(() => expect(result.current.isError).toBe(true))

    expect(result.current.error).toBeInstanceOf(Error)
    expect((result.current.error as Error).message).toBe("Sin permisos")
  })
})
