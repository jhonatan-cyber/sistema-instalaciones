import { renderHook, act } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { useProductSearch } from "./use-product-search"
import { apiFetchJson } from "@/lib/api-config"
import type { Product } from "@/lib/types"

vi.mock("@/lib/api-config", () => ({
  apiFetchJson: vi.fn(),
}))

const product = (id: string, name: string): Product =>
  ({ id, name, price: 10 } as unknown as Product)

const products = [product("p1", "Cable"), product("p2", "Cinta"), product("p3", "Tubo")]

function resolveWith(data: Product[]) {
  vi.mocked(apiFetchJson).mockResolvedValue({
    data,
    pagination: { total: data.length, totalPages: 1 },
  })
}

describe("useProductSearch", () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.mocked(apiFetchJson).mockReset()
    resolveWith(products)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it("busca con debounce y arma los parámetros correctos", async () => {
    const { result } = renderHook(() => useProductSearch({ branchId: "b1", limit: 5 }))

    // El mount agenda un debounce con query vacía
    await act(async () => {
      vi.advanceTimersByTime(300)
    })
    expect(apiFetchJson).toHaveBeenCalledWith(
      "/api/products?branchId=b1&limit=5&active=true",
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    )
    vi.mocked(apiFetchJson).mockClear()

    act(() => result.current.setSearchQuery("cable"))
    await act(async () => {
      vi.advanceTimersByTime(300)
    })

    expect(apiFetchJson).toHaveBeenCalledWith(
      "/api/products?branchId=b1&limit=5&active=true&search=cable",
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    )
    expect(result.current.products).toHaveLength(3)
    expect(result.current.hasMore).toBe(false) // 3 < limit 5
    expect(result.current.isLoading).toBe(false)
  })

  it("marca hasMore cuando el resultado llena el límite", async () => {
    resolveWith(Array.from({ length: 5 }, (_, i) => product(`p${i}`, `Prod ${i}`)))
    const { result } = renderHook(() => useProductSearch({ branchId: "b1", limit: 5 }))

    await act(async () => {
      vi.advanceTimersByTime(300)
    })

    expect(result.current.hasMore).toBe(true)
  })

  it("no busca sin branchId ni grouped (incluso con query)", async () => {
    const { result } = renderHook(() => useProductSearch({}))

    act(() => result.current.setSearchQuery("cable"))
    await act(async () => {
      vi.advanceTimersByTime(300)
    })

    expect(apiFetchJson).not.toHaveBeenCalled()
    expect(result.current.products).toEqual([])
  })

  it("busca con grouped sin branchId", async () => {
    const { result } = renderHook(() => useProductSearch({ grouped: true, limit: 5 }))

    act(() => result.current.setSearchQuery("tubo"))
    await act(async () => {
      vi.advanceTimersByTime(300)
    })

    expect(apiFetchJson).toHaveBeenCalledWith(
      "/api/products?grouped=true&limit=5&active=true&search=tubo",
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    )
    expect(result.current.products).toHaveLength(3)
  })

  it("incluye supplierId cuando se pasa", async () => {
    const { result } = renderHook(() =>
      useProductSearch({ branchId: "b1", supplierId: "s1", limit: 5 }),
    )

    act(() => result.current.setSearchQuery("x"))
    await act(async () => {
      vi.advanceTimersByTime(300)
    })

    expect(apiFetchJson).toHaveBeenCalledWith(
      "/api/products?branchId=b1&supplierId=s1&limit=5&active=true&search=x",
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    )
  })

  it("no busca cuando enabled es false", async () => {
    const { result } = renderHook(() =>
      useProductSearch({ branchId: "b1", enabled: false }),
    )

    await act(async () => {
      vi.advanceTimersByTime(300)
    })

    expect(apiFetchJson).not.toHaveBeenCalled()
    expect(result.current.products).toEqual([])
  })

  it("ignora los AbortError (la búsqueda nueva cancela la anterior)", async () => {
    let firstSignal: AbortSignal | null = null
    let firstCall = true
    vi.mocked(apiFetchJson).mockImplementation((_url, options) => {
      if (firstCall) {
        firstCall = false
        firstSignal = (options?.signal as AbortSignal) ?? null
        return new Promise((_, reject) => {
          // jsdom: DOMException no es instanceof Error, usamos un Error real
          firstSignal?.addEventListener("abort", () =>
            reject(Object.assign(new Error("Aborted"), { name: "AbortError" })),
          )
        })
      }
      return Promise.resolve({
        data: products,
        pagination: { total: 3, totalPages: 1 },
      })
    })

    const { result } = renderHook(() => useProductSearch({ branchId: "b1" }))
    await act(async () => {
      vi.advanceTimersByTime(300) // primera búsqueda queda en vuelo
    })

    act(() => result.current.setSearchQuery("ab"))
    await act(async () => {
      vi.advanceTimersByTime(300) // aborta la primera y resuelve la segunda
    })

    // La búsqueda abortada no limpió el estado; la segunda pobló productos
    expect(result.current.products).toHaveLength(3)
    expect(result.current.isLoading).toBe(false)
  })

  it("limpia productos cuando falla con error no-Abort", async () => {
    vi.mocked(apiFetchJson).mockRejectedValue(new Error("Fallo de red"))
    const { result } = renderHook(() => useProductSearch({ branchId: "b1" }))

    await act(async () => {
      vi.advanceTimersByTime(300)
    })

    expect(result.current.products).toEqual([])
    expect(result.current.hasMore).toBe(false)
    expect(result.current.isLoading).toBe(false)
  })

  it("refresh re-ejecuta la búsqueda actual", async () => {
    const { result } = renderHook(() => useProductSearch({ branchId: "b1" }))
    await act(async () => {
      vi.advanceTimersByTime(300)
    })
    vi.mocked(apiFetchJson).mockClear()

    act(() => result.current.setSearchQuery("cable"))
    await act(async () => {
      vi.advanceTimersByTime(300)
    })
    vi.mocked(apiFetchJson).mockClear()

    await act(async () => {
      await result.current.refresh()
    })

    expect(apiFetchJson).toHaveBeenCalledWith(
      "/api/products?branchId=b1&limit=50&active=true&search=cable",
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    )
  })

  it("aborta la petición en vuelo al desmontar", async () => {
    const signalHolder: { signal: AbortSignal | null } = { signal: null }
    vi.mocked(apiFetchJson).mockImplementation((_url, options) => {
      signalHolder.signal = (options?.signal as AbortSignal) ?? null
      return new Promise((_, reject) => {
        signalHolder.signal?.addEventListener("abort", () =>
          reject(Object.assign(new Error("Aborted"), { name: "AbortError" })),
        )
      })
    })

    const { unmount } = renderHook(() => useProductSearch({ branchId: "b1" }))
    await act(async () => {
      vi.advanceTimersByTime(300)
    })
    expect(signalHolder.signal?.aborted).toBe(false)

    unmount()
    expect(signalHolder.signal?.aborted).toBe(true)
  })
})
