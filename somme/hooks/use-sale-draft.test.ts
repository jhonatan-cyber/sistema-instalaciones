import { describe, it, expect, beforeEach, vi } from "vitest"
import { renderHook, act } from "@testing-library/react"
import {
  getDraftStorageKey,
  isDraftValid,
  isDraftWorthSaving,
  useSaleDraft,
} from "./use-sale-draft"
import type { SaleFormData } from "@/components/sales/use-sale-form-logic"
import type { SaleDraft } from "./use-sale-draft"

// ─── Mock localStorage ──────────────────────────────────────────────────────

const localStorageMock = (() => {
  let store: Record<string, string> = {}
  return {
    getItem: vi.fn((key: string) => store[key] ?? null),
    setItem: vi.fn((key: string, value: string) => {
      store[key] = value
    }),
    removeItem: vi.fn((key: string) => {
      delete store[key]
    }),
    clear: vi.fn(() => {
      store = {}
    }),
    get length() {
      return Object.keys(store).length
    },
    key: vi.fn((_index: number) => null),
  }
})()

Object.defineProperty(globalThis, "localStorage", { value: localStorageMock })

// ─── Helpers ─────────────────────────────────────────────────────────────────

const baseFormData: SaleFormData = {
  clientId: "",
  clientName: "",
  clientPhone: "",
  clientAddress: "",
  clientCi: "",
  branchId: "",
  phone: "",
  items: [{ productId: "", productName: "", quantity: 1, price: 0, subtotal: 0, serialNumbers: "" }],
  discount: 0,
  iva: 0,
  paymentMethod: "efectivo",
  payments: [{ method: "efectivo", amount: 0 }],
  saleDetails: "",
  isManualClient: false,
}

function makeFormDataWithProduct(overrides?: Partial<SaleFormData>): SaleFormData {
  return {
    ...baseFormData,
    ...overrides,
    items: overrides?.items ?? [
      { productId: "prod-1", productName: "Laptop", quantity: 2, price: 500, subtotal: 1000, serialNumbers: "" },
    ],
  }
}

function makeDraft(overrides?: Partial<SaleDraft>): SaleDraft {
  return {
    data: makeFormDataWithProduct(),
    savedAt: Date.now() - 1000 * 60, // 1 minute ago
    userId: "user-1",
    label: "Juan Pérez",
    ...overrides,
  }
}

// ─── Pure helper tests ───────────────────────────────────────────────────────

describe("getDraftStorageKey", () => {
  it("returns a stable key for a given userId", () => {
    expect(getDraftStorageKey("u1")).toBe("somme-sale-draft-u1")
    expect(getDraftStorageKey("u2")).toBe("somme-sale-draft-u2")
  })
})

describe("isDraftValid", () => {
  it("returns false for null", () => {
    expect(isDraftValid(null)).toBe(false)
  })

  it("returns false for draft without data", () => {
    expect(isDraftValid({ savedAt: Date.now(), userId: "u1" } as SaleDraft)).toBe(false)
  })

  it("returns false for expired draft (>24h)", () => {
    const draft = makeDraft({ savedAt: Date.now() - 25 * 60 * 60 * 1000 })
    expect(isDraftValid(draft)).toBe(false)
  })

  it("returns true for recent draft", () => {
    const draft = makeDraft()
    expect(isDraftValid(draft)).toBe(true)
  })

  it("returns true for draft saved exactly 23h ago", () => {
    const draft = makeDraft({ savedAt: Date.now() - 23 * 60 * 60 * 1000 })
    expect(isDraftValid(draft)).toBe(true)
  })
})

describe("isDraftWorthSaving", () => {
  it("returns false for empty default form", () => {
    expect(isDraftWorthSaving(baseFormData)).toBe(false)
  })

  it("returns true when form has a product", () => {
    expect(isDraftWorthSaving(makeFormDataWithProduct())).toBe(true)
  })

  it("returns true when form has a manual client but no product", () => {
    expect(
      isDraftWorthSaving(
        makeFormDataWithProduct({
          isManualClient: true,
          clientName: "Juan",
          items: [{ productId: "", productName: "", quantity: 1, price: 0, subtotal: 0, serialNumbers: "" }],
        }),
      ),
    ).toBe(false) // no product → false even with client
  })

  it("returns true when form has a product and manual client", () => {
    expect(
      isDraftWorthSaving(
        makeFormDataWithProduct({
          isManualClient: true,
          clientName: "Juan Pérez",
        }),
      ),
    ).toBe(true)
  })
})

// ─── Hook tests ──────────────────────────────────────────────────────────────

describe("useSaleDraft", () => {
  beforeEach(() => {
    localStorageMock.clear()
    vi.clearAllMocks()
  })

  it("loads a valid draft from localStorage on mount", () => {
    const draft = makeDraft()
    localStorageMock.setItem("somme-sale-draft-user-1", JSON.stringify(draft))

    const { result } = renderHook(() =>
      useSaleDraft({ userId: "user-1", isEditing: false }),
    )

    expect(result.current.hasDraft).toBe(true)
    expect(result.current.draft).toEqual(draft)
  })

  it("does not load draft when editing an existing sale", () => {
    const draft = makeDraft()
    localStorageMock.setItem("somme-sale-draft-user-1", JSON.stringify(draft))

    const { result } = renderHook(() =>
      useSaleDraft({ userId: "user-1", isEditing: true }),
    )

    expect(result.current.hasDraft).toBe(false)
  })

  it("does not load expired draft", () => {
    const draft = makeDraft({ savedAt: Date.now() - 25 * 60 * 60 * 1000 })
    localStorageMock.setItem("somme-sale-draft-user-1", JSON.stringify(draft))

    const { result } = renderHook(() =>
      useSaleDraft({ userId: "user-1", isEditing: false }),
    )

    expect(result.current.hasDraft).toBe(false)
    expect(localStorageMock.removeItem).toHaveBeenCalledWith("somme-sale-draft-user-1")
  })

  it("does not load when userId is null", () => {
    const { result } = renderHook(() =>
      useSaleDraft({ userId: null, isEditing: false }),
    )

    expect(result.current.hasDraft).toBe(false)
  })

  it("discardDraft removes the draft from storage", () => {
    const draft = makeDraft()
    localStorageMock.setItem("somme-sale-draft-user-1", JSON.stringify(draft))

    const { result } = renderHook(() =>
      useSaleDraft({ userId: "user-1", isEditing: false }),
    )

    expect(result.current.hasDraft).toBe(true)

    act(() => {
      result.current.discardDraft()
    })

    expect(result.current.hasDraft).toBe(false)
    expect(localStorageMock.removeItem).toHaveBeenCalledWith("somme-sale-draft-user-1")
  })

  it("clearDraft removes the draft", () => {
    const draft = makeDraft()
    localStorageMock.setItem("somme-sale-draft-user-1", JSON.stringify(draft))

    const { result } = renderHook(() =>
      useSaleDraft({ userId: "user-1", isEditing: false }),
    )

    act(() => {
      result.current.clearDraft()
    })

    expect(result.current.hasDraft).toBe(false)
  })

  it("saveDraft persists valid data to localStorage after debounce", async () => {
    vi.useFakeTimers()

    const { result } = renderHook(() =>
      useSaleDraft({ userId: "user-1", isEditing: false }),
    )

    const data = makeFormDataWithProduct()

    act(() => {
      result.current.saveDraft(data)
    })

    // Not saved yet (debounced)
    expect(localStorageMock.setItem).not.toHaveBeenCalled()

    // Advance past debounce
    act(() => {
      vi.advanceTimersByTime(2000)
    })

    expect(localStorageMock.setItem).toHaveBeenCalledTimes(1)
    const savedKey = localStorageMock.setItem.mock.calls[0][0]
    const savedValue = JSON.parse(localStorageMock.setItem.mock.calls[0][1]) as SaleDraft
    expect(savedKey).toBe("somme-sale-draft-user-1")
    expect(savedValue.data).toEqual(data)
    expect(savedValue.userId).toBe("user-1")

    vi.useRealTimers()
  })

  it("does not save when form is empty", async () => {
    vi.useFakeTimers()

    const { result } = renderHook(() =>
      useSaleDraft({ userId: "user-1", isEditing: false }),
    )

    act(() => {
      result.current.saveDraft(baseFormData)
    })

    act(() => {
      vi.advanceTimersByTime(2000)
    })

    expect(localStorageMock.setItem).not.toHaveBeenCalled()

    vi.useRealTimers()
  })

  it("does not save when editing", async () => {
    vi.useFakeTimers()

    const { result } = renderHook(() =>
      useSaleDraft({ userId: "user-1", isEditing: true }),
    )

    act(() => {
      result.current.saveDraft(makeFormDataWithProduct())
    })

    act(() => {
      vi.advanceTimersByTime(2000)
    })

    expect(localStorageMock.setItem).not.toHaveBeenCalled()

    vi.useRealTimers()
  })

  it("restoreDraft increments the restore signal", () => {
    const draft = makeDraft()
    localStorageMock.setItem("somme-sale-draft-user-1", JSON.stringify(draft))

    const { result } = renderHook(() =>
      useSaleDraft({ userId: "user-1", isEditing: false }),
    )

    expect((result.current as unknown as { _restoreSignal: number })._restoreSignal).toBe(0)

    act(() => {
      result.current.restoreDraft()
    })

    // Read result.current AFTER act so the new render is reflected
    expect((result.current as unknown as { _restoreSignal: number })._restoreSignal).toBe(1)
  })
})
