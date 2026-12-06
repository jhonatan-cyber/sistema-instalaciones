import { describe, it, expect, beforeEach, vi } from "vitest"
import { renderHook, act } from "@testing-library/react"
import {
  getDraftStorageKey,
  isDraftValid,
  isDraftWorthSaving,
  useExpenseDraft,
} from "./use-expense-draft"
import type { ExpenseDraftData, ExpenseDraft } from "./use-expense-draft"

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

const baseExpenseData: ExpenseDraftData = {
  date: "2026-08-19",
  time: "14:30",
  description: "",
  amount: 0,
  category: "",
  responsibleUserId: "user-1",
  branchId: "branch-1",
  notes: "",
}

function makeExpenseData(overrides?: Partial<ExpenseDraftData>): ExpenseDraftData {
  return {
    ...baseExpenseData,
    ...overrides,
  }
}

function makeDraft(overrides?: Partial<ExpenseDraft>): ExpenseDraft {
  return {
    data: makeExpenseData({ description: "Servicio de limpieza", amount: 150 }),
    savedAt: Date.now() - 1000 * 60, // 1 minute ago
    userId: "user-1",
    label: "Servicio de limpieza",
    ...overrides,
  }
}

// ─── Pure helper tests ───────────────────────────────────────────────────────

describe("getDraftStorageKey", () => {
  it("returns a stable key for a given userId", () => {
    expect(getDraftStorageKey("u1")).toBe("somme-expense-draft-u1")
    expect(getDraftStorageKey("u2")).toBe("somme-expense-draft-u2")
  })
})

describe("isDraftValid", () => {
  it("returns false for null", () => {
    expect(isDraftValid(null)).toBe(false)
  })

  it("returns false for draft without data", () => {
    expect(isDraftValid({ savedAt: Date.now(), userId: "u1" } as ExpenseDraft)).toBe(false)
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
    expect(isDraftWorthSaving(baseExpenseData)).toBe(false)
  })

  it("returns true when form has a description (>=3 chars)", () => {
    expect(isDraftWorthSaving(makeExpenseData({ description: "Servicio de limpieza" }))).toBe(true)
  })

  it("returns true when form has a positive amount", () => {
    expect(isDraftWorthSaving(makeExpenseData({ amount: 150 }))).toBe(true)
  })

  it("returns false when description is too short and amount is 0", () => {
    expect(isDraftWorthSaving(makeExpenseData({ description: "ab", amount: 0 }))).toBe(false)
  })

  it("returns true when both description and amount are present", () => {
    expect(
      isDraftWorthSaving(makeExpenseData({ description: "Transporte", amount: 50 })),
    ).toBe(true)
  })
})

// ─── Hook tests ──────────────────────────────────────────────────────────────

describe("useExpenseDraft", () => {
  beforeEach(() => {
    localStorageMock.clear()
    vi.clearAllMocks()
  })

  it("loadDraft loads a valid draft from localStorage", () => {
    const draft = makeDraft()
    localStorageMock.setItem("somme-expense-draft-user-1", JSON.stringify(draft))

    const { result } = renderHook(() =>
      useExpenseDraft({ userId: "user-1", isEditing: false }),
    )

    expect(result.current.hasDraft).toBe(false) // not loaded yet

    act(() => {
      result.current.loadDraft()
    })

    expect(result.current.hasDraft).toBe(true)
    expect(result.current.draft).toEqual(draft)
  })

  it("loadDraft does not load when editing", () => {
    const draft = makeDraft()
    localStorageMock.setItem("somme-expense-draft-user-1", JSON.stringify(draft))

    const { result } = renderHook(() =>
      useExpenseDraft({ userId: "user-1", isEditing: true }),
    )

    act(() => {
      result.current.loadDraft()
    })

    expect(result.current.hasDraft).toBe(false)
  })

  it("loadDraft does not load expired draft", () => {
    const draft = makeDraft({ savedAt: Date.now() - 25 * 60 * 60 * 1000 })
    localStorageMock.setItem("somme-expense-draft-user-1", JSON.stringify(draft))

    const { result } = renderHook(() =>
      useExpenseDraft({ userId: "user-1", isEditing: false }),
    )

    act(() => {
      result.current.loadDraft()
    })

    expect(result.current.hasDraft).toBe(false)
    expect(localStorageMock.removeItem).toHaveBeenCalledWith("somme-expense-draft-user-1")
  })

  it("discardDraft removes the draft from storage", () => {
    const draft = makeDraft()
    localStorageMock.setItem("somme-expense-draft-user-1", JSON.stringify(draft))

    const { result } = renderHook(() =>
      useExpenseDraft({ userId: "user-1", isEditing: false }),
    )

    act(() => {
      result.current.loadDraft()
    })

    expect(result.current.hasDraft).toBe(true)

    act(() => {
      result.current.discardDraft()
    })

    expect(result.current.hasDraft).toBe(false)
    expect(localStorageMock.removeItem).toHaveBeenCalledWith("somme-expense-draft-user-1")
  })

  it("clearDraft removes the draft", () => {
    const draft = makeDraft()
    localStorageMock.setItem("somme-expense-draft-user-1", JSON.stringify(draft))

    const { result } = renderHook(() =>
      useExpenseDraft({ userId: "user-1", isEditing: false }),
    )

    act(() => {
      result.current.loadDraft()
    })

    act(() => {
      result.current.clearDraft()
    })

    expect(result.current.hasDraft).toBe(false)
  })

  it("saveDraft persists valid data to localStorage after debounce", async () => {
    vi.useFakeTimers()

    const { result } = renderHook(() =>
      useExpenseDraft({ userId: "user-1", isEditing: false }),
    )

    const data = makeExpenseData({ description: "Transporte", amount: 50 })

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
    const savedValue = JSON.parse(localStorageMock.setItem.mock.calls[0][1]) as ExpenseDraft
    expect(savedKey).toBe("somme-expense-draft-user-1")
    expect(savedValue.data).toEqual(data)
    expect(savedValue.userId).toBe("user-1")

    vi.useRealTimers()
  })

  it("does not save when form is empty", async () => {
    vi.useFakeTimers()

    const { result } = renderHook(() =>
      useExpenseDraft({ userId: "user-1", isEditing: false }),
    )

    act(() => {
      result.current.saveDraft(baseExpenseData)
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
      useExpenseDraft({ userId: "user-1", isEditing: true }),
    )

    act(() => {
      result.current.saveDraft(makeExpenseData({ description: "Test", amount: 100 }))
    })

    act(() => {
      vi.advanceTimersByTime(2000)
    })

    expect(localStorageMock.setItem).not.toHaveBeenCalled()

    vi.useRealTimers()
  })

  it("restoreDraft increments the restore signal", () => {
    const draft = makeDraft()
    localStorageMock.setItem("somme-expense-draft-user-1", JSON.stringify(draft))

    const { result } = renderHook(() =>
      useExpenseDraft({ userId: "user-1", isEditing: false }),
    )

    act(() => {
      result.current.loadDraft()
    })

    expect(result.current._restoreSignal).toBe(0)

    act(() => {
      result.current.restoreDraft()
    })

    expect(result.current._restoreSignal).toBe(1)
  })
})
