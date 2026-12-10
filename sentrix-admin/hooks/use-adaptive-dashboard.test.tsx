import { renderHook, waitFor, act } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { useAdaptiveDashboard } from "./use-adaptive-dashboard"
import { apiFetchJson } from "@/lib/api-config"
import { createQueryClient, createQueryWrapper } from "../test/hooks-test-utils"

const { hasPermissionMock } = vi.hoisted(() => ({
  hasPermissionMock: vi.fn(),
}))

vi.mock("@/hooks/use-permissions", () => ({
  usePermissions: () => ({ hasPermission: hasPermissionMock }),
}))

vi.mock("@/lib/api-config", () => ({
  apiFetchJson: vi.fn(),
}))

const dashboardData = {
  sales: { todayTotal: 1250, todayCount: 3, monthTotal: 10000, monthCount: 30 },
  cash: { openBoxes: 1, todayIncome: 1250, todayExpenses: 100, balance: 1150 },
}

describe("useAdaptiveDashboard", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    hasPermissionMock.mockReturnValue(true)
    vi.mocked(apiFetchJson).mockResolvedValue(dashboardData)
  })

  it("carga los módulos permitidos con la URL correcta", async () => {
    const client = createQueryClient()
    const { result } = renderHook(() => useAdaptiveDashboard(), {
      wrapper: createQueryWrapper(client),
    })

    await waitFor(() => expect(result.current.isLoading).toBe(false))

    // URLSearchParams codifica la coma como %2C
    expect(apiFetchJson).toHaveBeenCalledWith(
      "/api/dashboard/adaptive?modules=sales%2Cinventory%2Cexpenses%2Cattendance%2Ccommissions%2Cinstallations%2Cquotations%2Ccash%2Cclients%2Csuppliers%2Cvehiculos",
    )
    expect(result.current.dashboardData.sales?.todayTotal).toBe(1250)
    expect(result.current.dashboardData.cash?.openBoxes).toBe(1)
    expect(result.current.availableModules).toHaveLength(11)
    expect(result.current.error).toBeNull()
  })

  it("filtra availableModules por permisos y arma el parámetro modules", async () => {
    hasPermissionMock.mockImplementation((module: string) =>
      module === "sales" || module === "cash",
    )
    const client = createQueryClient()
    const { result } = renderHook(() => useAdaptiveDashboard(), {
      wrapper: createQueryWrapper(client),
    })

    await waitFor(() => expect(result.current.isLoading).toBe(false))

    expect(result.current.availableModules).toEqual(["sales", "cash"])
    expect(apiFetchJson).toHaveBeenCalledWith(
      "/api/dashboard/adaptive?modules=sales%2Ccash",
    )
  })

  it("sin módulos permitidos no hace fetch y devuelve datos vacíos", async () => {
    hasPermissionMock.mockReturnValue(false)
    const client = createQueryClient()
    const { result } = renderHook(() => useAdaptiveDashboard(), {
      wrapper: createQueryWrapper(client),
    })

    await waitFor(() => expect(result.current.availableModules).toHaveLength(0))

    expect(apiFetchJson).not.toHaveBeenCalled()
    expect(result.current.dashboardData).toEqual({})
    expect(result.current.isLoading).toBe(false)
    expect(result.current.error).toBeNull()
  })

  it("propaga el error de la API como string", async () => {
    vi.mocked(apiFetchJson).mockRejectedValue(new Error("Sin permisos"))
    const client = createQueryClient()
    const { result } = renderHook(() => useAdaptiveDashboard(), {
      wrapper: createQueryWrapper(client),
    })

    await waitFor(() => expect(result.current.error).toBe("Sin permisos"))
    expect(result.current.dashboardData).toEqual({})
  })

  it("re-fetcha con polling de 60s", async () => {
    vi.useFakeTimers()
    try {
      const client = createQueryClient()
      const { result } = renderHook(() => useAdaptiveDashboard(), {
        wrapper: createQueryWrapper(client),
      })

      await vi.waitFor(() => expect(result.current.isLoading).toBe(false))
      expect(apiFetchJson).toHaveBeenCalledTimes(1)

      vi.mocked(apiFetchJson).mockClear()
      await vi.advanceTimersByTimeAsync(60_000)
      await vi.waitFor(() => expect(apiFetchJson).toHaveBeenCalledTimes(1))
      expect(result.current.dashboardData.sales?.todayTotal).toBe(1250)
    } finally {
      vi.useRealTimers()
    }
  })

  it("isRefreshing es true mientras el fetch está en curso y false al terminar", async () => {
    const client = createQueryClient()
    const { result } = renderHook(() => useAdaptiveDashboard(), {
      wrapper: createQueryWrapper(client),
    })

    // Fetch inicial en curso (query pendiente)
    expect(result.current.isRefreshing).toBe(true)

    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(result.current.isRefreshing).toBe(false)
  })

  it("refreshStats fuerza un refetch", async () => {
    const client = createQueryClient()
    const { result } = renderHook(() => useAdaptiveDashboard(), {
      wrapper: createQueryWrapper(client),
    })

    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(apiFetchJson).toHaveBeenCalledTimes(1)

    vi.mocked(apiFetchJson).mockClear()
    await act(async () => {
      await result.current.refreshStats()
    })

    expect(apiFetchJson).toHaveBeenCalledTimes(1)
    expect(apiFetchJson).toHaveBeenCalledWith(
      expect.stringContaining("/api/dashboard/adaptive?modules="),
    )
  })
})
