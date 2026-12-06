import { renderHook, waitFor, act } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { useCashManagement } from "./use-cash-management"
import { apiFetchJson } from "@/lib/api-config"
import type { Branch, CashRecord } from "@/lib/types"
import { createQueryClient, createQueryWrapper } from "../test/hooks-test-utils"

vi.mock("@/lib/api-config", () => ({
  apiFetchJson: vi.fn(),
}))

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))

const record = (id: string, overrides: Partial<CashRecord> = {}): CashRecord =>
  ({
    id,
    cashCode: `CAJA-${id}`,
    date: "2026-08-01",
    openingBalance: 100,
    cashIncome: 50,
    qrIncome: 20,
    cardIncome: 10,
    transferIncome: 5,
    cashExpenses: 30,
    closingBalance: 155,
    userId: "u1",
    userName: "Juan Perez",
    branchName: "Sucursal Centro",
    branchId: "b1",
    status: "open",
    metadata: null,
    ...overrides,
  }) as unknown as CashRecord

function setup(records: CashRecord[], branches: Branch[] = []) {
  vi.mocked(apiFetchJson).mockImplementation((url) => {
    if (url.startsWith("/api/branches")) return Promise.resolve(branches)
    return Promise.resolve(records)
  })
  const client = createQueryClient()
  const wrapper = createQueryWrapper(client)
  return { client, wrapper }
}

describe("useCashManagement", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("carga registros y sucursales y calcula las estadísticas", async () => {
    const records = [
      record("r1"),
      record("r2", { closedAt: "2026-08-01T20:00:00", cashIncome: 0, qrIncome: 0, cardIncome: 0, transferIncome: 0 }),
    ]
    const { wrapper } = setup(records, [{ id: "b1", name: "Centro" }] as unknown as Branch[])
    const { result } = renderHook(() => useCashManagement(), { wrapper })

    await waitFor(() => expect(result.current.isLoading).toBe(false))

    expect(result.current.cashRecords).toHaveLength(2)
    expect(result.current.activeBranches).toHaveLength(1)
    expect(apiFetchJson).toHaveBeenCalledWith("/api/cash-records")
    expect(apiFetchJson).toHaveBeenCalledWith("/api/branches")

    expect(result.current.stats.totalRecords).toBe(2)
    expect(result.current.stats.totalIncome).toBe(85) // 50+20+10+5
    expect(result.current.stats.totalExpense).toBe(60)
    expect(result.current.stats.balance).toBe(25)
    expect(result.current.stats.openCashes).toBe(1)
    expect(result.current.stats.closedCashes).toBe(1)
  })

  it("pagina los registros y ajusta la página al cambiar el tamaño", async () => {
    const records = Array.from({ length: 25 }, (_, i) => record(`r${i}`))
    const { wrapper } = setup(records)
    const { result } = renderHook(() => useCashManagement(), { wrapper })

    await waitFor(() => expect(result.current.isLoading).toBe(false))

    expect(result.current.totalPages).toBe(3)
    expect(result.current.paginatedCashRecords).toHaveLength(10)

    act(() => result.current.setCurrentPage(2))
    expect(result.current.paginatedCashRecords[0].id).toBe("r10")

    act(() => result.current.setItemsPerPage(5))
    expect(result.current.totalPages).toBe(5)
    // El efecto reinicia a la página 1 cuando cambian los filtros
    expect(result.current.currentPage).toBe(1)
    expect(result.current.paginatedCashRecords).toHaveLength(5)
  })

  it("limita la página actual al máximo cuando excede totalPages", async () => {
    const records = Array.from({ length: 25 }, (_, i) => record(`r${i}`))
    const { wrapper } = setup(records)
    const { result } = renderHook(() => useCashManagement(), { wrapper })

    await waitFor(() => expect(result.current.isLoading).toBe(false))

    act(() => result.current.setCurrentPage(9))
    expect(result.current.currentPage).toBe(3)
  })

  it("la búsqueda reinicia a la página 1 y propaga el filtro a la API", async () => {
    const records = Array.from({ length: 25 }, (_, i) => record(`r${i}`))
    const { wrapper } = setup(records)
    const { result } = renderHook(() => useCashManagement(), { wrapper })

    await waitFor(() => expect(result.current.isLoading).toBe(false))

    act(() => result.current.setCurrentPage(3))
    vi.mocked(apiFetchJson).mockClear()

    act(() => result.current.setSearch("centro"))

    await waitFor(() =>
      expect(apiFetchJson).toHaveBeenCalledWith("/api/cash-records?search=centro"),
    )
    expect(result.current.currentPage).toBe(1)
  })

  it("calcula emptyMessage según los filtros activos", async () => {
    const { wrapper } = setup([])
    const { result } = renderHook(() => useCashManagement(), { wrapper })

    await waitFor(() => expect(result.current.isLoading).toBe(false))

    expect(result.current.emptyMessage).toBe("No hay registros de caja")

    act(() => result.current.setSearch("x"))
    expect(result.current.emptyMessage).toBe("No se encontraron registros con los filtros aplicados")

    act(() => result.current.setSearch(""))
    act(() => result.current.setBranchFilter("b1"))
    expect(result.current.emptyMessage).toBe("No se encontraron registros con los filtros aplicados")

    act(() => result.current.setBranchFilter("all"))
    act(() => result.current.setMonthFilter("2026-08"))
    expect(result.current.emptyMessage).toBe("No se encontraron registros con los filtros aplicados")

    act(() => result.current.setMonthFilter("all"))
    act(() => result.current.setSelectedDates([new Date("2026-08-01")]))
    expect(result.current.emptyMessage).toBe("No se encontraron registros con los filtros aplicados")
  })

  it("los handlers abren los diálogos correctos", async () => {
    const records = [record("r1")]
    const { wrapper } = setup(records)
    const { result } = renderHook(() => useCashManagement(), { wrapper })

    await waitFor(() => expect(result.current.isLoading).toBe(false))

    act(() => result.current.handleNew())
    expect(result.current.formOpen).toBe(true)
    expect(result.current.selectedRecord).toBeNull()

    act(() => result.current.handleEdit(records[0]))
    expect(result.current.formOpen).toBe(true)
    expect(result.current.selectedRecord?.id).toBe("r1")

    act(() => result.current.handleView(records[0]))
    expect(result.current.detailsOpen).toBe(true)
    expect(result.current.selectedRecord?.id).toBe("r1")

    act(() => result.current.handleDelete(records[0]))
    expect(result.current.deleteDialogOpen).toBe(true)
    expect(result.current.recordToDelete?.id).toBe("r1")

    act(() => result.current.handleCloseCash(records[0]))
    expect(result.current.closeDialogOpen).toBe(true)
    expect(result.current.selectedRecord?.id).toBe("r1")
  })

  it("confirmDelete borra el registro y refresca la lista", async () => {
    const records = [record("r1")]
    const { wrapper } = setup(records)
    const { result } = renderHook(() => useCashManagement(), { wrapper })

    await waitFor(() => expect(result.current.isLoading).toBe(false))

    vi.mocked(apiFetchJson).mockClear()
    vi.mocked(apiFetchJson).mockResolvedValue({ success: true })

    act(() => result.current.handleDelete(records[0]))
    await act(async () => {
      await result.current.confirmDelete()
    })

    expect(apiFetchJson).toHaveBeenCalledWith("/api/cash-records/r1", { method: "DELETE" })
    // refetch tras el borrado: vuelve a pedir la lista
    expect(
      vi.mocked(apiFetchJson).mock.calls.some(([url]) => url === "/api/cash-records"),
    ).toBe(true)
    expect(result.current.deleteDialogOpen).toBe(false)
    expect(result.current.recordToDelete).toBeNull()
  })

  it("confirmDelete sin registro no hace nada", async () => {
    const { wrapper } = setup([])
    const { result } = renderHook(() => useCashManagement(), { wrapper })

    await waitFor(() => expect(result.current.isLoading).toBe(false))

    vi.mocked(apiFetchJson).mockClear()
    await act(async () => {
      await result.current.confirmDelete()
    })
    expect(apiFetchJson).not.toHaveBeenCalled()
  })

  it("handleFormSuccess refresca la lista y cierra el formulario", async () => {
    const records = [record("r1")]
    const { wrapper } = setup(records)
    const { result } = renderHook(() => useCashManagement(), { wrapper })

    await waitFor(() => expect(result.current.isLoading).toBe(false))

    act(() => result.current.handleEdit(records[0]))
    expect(result.current.formOpen).toBe(true)

    vi.mocked(apiFetchJson).mockClear()
    act(() => result.current.handleFormSuccess())

    expect(result.current.formOpen).toBe(false)
    expect(result.current.selectedRecord).toBeNull()
    expect(
      vi.mocked(apiFetchJson).mock.calls.some(([url]) => url === "/api/cash-records"),
    ).toBe(true)
  })
})
