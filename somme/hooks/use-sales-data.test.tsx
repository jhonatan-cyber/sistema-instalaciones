import { renderHook, waitFor, act } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { QueryClient } from "@tanstack/react-query"
import { useSalesData } from "./use-sales-data"
import { apiFetchJson } from "@/lib/api-config"
import { toast } from "sonner"
import type { Branch, Sale } from "@/lib/types"
import { createQueryClient, createQueryWrapper } from "../test/hooks-test-utils"

vi.mock("@/lib/api-config", () => ({
  apiFetchJson: vi.fn(),
}))

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))

const sale = (id: string, overrides: Partial<Sale> = {}): Sale =>
  ({
    id,
    total: 10,
    clientName: `Cliente ${id}`,
    status: "completada",
    ...overrides,
  }) as unknown as Sale

const sales = [sale("s1", { clientName: "Ana Gómez" }), sale("s2", { clientName: "Luis Pérez" })]

const branches: Branch[] = [{ id: "b1", name: "Sucursal Centro" }] as unknown as Branch[]

describe("useSalesData", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(apiFetchJson).mockImplementation((url) => {
      if (url.startsWith("/api/branches")) return Promise.resolve(branches)
      return Promise.resolve(sales)
    })
  })

  it("carga ventas y sucursales con la URL correcta", async () => {
    const client = createQueryClient()
    const { result } = renderHook(() => useSalesData({ search: "ana" }), {
      wrapper: createQueryWrapper(client),
    })

    await waitFor(() => expect(result.current.isLoading).toBe(false))

    expect(result.current.sales).toHaveLength(2)
    expect(result.current.branches).toHaveLength(1)
    expect(apiFetchJson).toHaveBeenCalledWith("/api/sales?search=ana", expect.objectContaining({ signal: expect.any(Object) }))
    expect(apiFetchJson).toHaveBeenCalledWith("/api/branches?type=branch")
  })

  it("omite los filtros 'all' y arma el resto de parámetros", async () => {
    const client = createQueryClient()
    const { result } = renderHook(
      () =>
        useSalesData({
          search: "",
          status: "all",
          paymentMethod: "efectivo",
          dateFilter: "all",
          branchId: "b1",
          startDate: "2026-08-01",
          endDate: "2026-08-05",
          installerId: "i1",
          date: "2026-08-01",
        }),
      { wrapper: createQueryWrapper(client) },
    )

    await waitFor(() => expect(result.current.isLoading).toBe(false))

    expect(apiFetchJson).toHaveBeenCalledWith(
      "/api/sales?paymentMethod=efectivo&startDate=2026-08-01&endDate=2026-08-05&branchId=b1&installerId=i1&date=2026-08-01",
      expect.objectContaining({ signal: expect.any(Object) }),
    )
  })

  it("devuelve arrays vacíos si la API responde algo que no es array", async () => {
    vi.mocked(apiFetchJson).mockResolvedValue({ notAnArray: true })
    const client = createQueryClient()
    const { result } = renderHook(() => useSalesData({}), {
      wrapper: createQueryWrapper(client),
    })

    await waitFor(() => expect(result.current.isLoading).toBe(false))

    expect(result.current.sales).toEqual([])
    expect(result.current.branches).toEqual([])
  })

  it("deleteSale hace DELETE, muestra toast e invalida la lista", async () => {
    const client = createQueryClient()
    const invalidateSpy = vi.spyOn(client, "invalidateQueries")
    const { result } = renderHook(() => useSalesData({}), {
      wrapper: createQueryWrapper(client),
    })
    await waitFor(() => expect(result.current.isLoading).toBe(false))

    vi.mocked(apiFetchJson).mockClear()
    vi.mocked(apiFetchJson).mockResolvedValue({ success: true })

    await act(async () => {
      await result.current.deleteSale("s1")
    })

    expect(apiFetchJson).toHaveBeenCalledWith("/api/sales/s1", { method: "DELETE" })
    expect(toast.success).toHaveBeenCalledWith("Venta eliminada correctamente")
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: expect.arrayContaining(["sales", "list"]) })
  })

  it("cancelSale hace PATCH con status cancelada y muestra toast", async () => {
    const client = createQueryClient()
    const invalidateSpy = vi.spyOn(client, "invalidateQueries")
    const { result } = renderHook(() => useSalesData({}), {
      wrapper: createQueryWrapper(client),
    })
    await waitFor(() => expect(result.current.isLoading).toBe(false))

    vi.mocked(apiFetchJson).mockClear()
    vi.mocked(apiFetchJson).mockResolvedValue({ success: true })

    await act(async () => {
      await result.current.cancelSale("s1")
    })

    expect(apiFetchJson).toHaveBeenCalledWith("/api/sales/s1", {
      method: "PATCH",
      body: JSON.stringify({ status: "cancelada", refundMethod: "efectivo" }),
    })
    expect(toast.success).toHaveBeenCalledWith(
      "Venta anulada correctamente. Stock devuelto y registrado en caja.",
    )
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: expect.arrayContaining(["sales", "list"]) })
  })

  it("propaga los errores de deleteSale y cancelSale", async () => {
    vi.mocked(apiFetchJson).mockResolvedValue(sales)
    const client = createQueryClient()
    const { result } = renderHook(() => useSalesData({}), {
      wrapper: createQueryWrapper(client),
    })
    await waitFor(() => expect(result.current.isLoading).toBe(false))

    vi.mocked(apiFetchJson).mockRejectedValue(new Error("Sin permisos"))

    await expect(result.current.deleteSale("s1")).rejects.toThrow("Sin permisos")
    await expect(result.current.cancelSale("s1")).rejects.toThrow("Sin permisos")
  })
})
