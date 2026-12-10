import { describe, it, expect, vi, beforeEach } from "vitest"
import { renderHook, act } from "@testing-library/react"
import { useOfflineSubmit } from "./use-offline-submit"

// Hoisted mock references
const mocks = vi.hoisted(() => ({
  networkManager: {
    getStatus: vi.fn().mockReturnValue({
      isOnline: true,
      connectionType: "ethernet" as const,
      timestamp: Date.now(),
    }),
    onChange: vi.fn().mockReturnValue(() => {}),
  },
  syncQueue: {
    put: vi.fn().mockResolvedValue(undefined),
    delete: vi.fn().mockResolvedValue(undefined),
    where: vi.fn().mockReturnThis(),
    equals: vi.fn().mockReturnThis(),
    toArray: vi.fn().mockResolvedValue([]),
  },
  processPending: vi.fn().mockResolvedValue({ synced: 0, failed: 0 }),
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
    warning: vi.fn(),
  },
}))

vi.mock("@/lib/network-manager", () => ({
  getNetworkManager: () => mocks.networkManager,
}))

vi.mock("@/lib/pwa-db", () => ({
  db: { syncQueue: mocks.syncQueue },
}))

vi.mock("@/lib/api-offline-fetch", () => ({
  processPendingSyncItems: (...args: unknown[]) => mocks.processPending(...args),
}))

vi.mock("sonner", () => ({
  toast: mocks.toast,
}))

describe("useOfflineSubmit", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.networkManager.getStatus.mockReturnValue({
      isOnline: true,
      connectionType: "ethernet" as const,
      timestamp: Date.now(),
    })
    mocks.networkManager.onChange.mockReturnValue(() => {})
    mocks.syncQueue.toArray.mockResolvedValue([])
  })

  it("initializes with idle status and isOnline true", () => {
    const { result } = renderHook(() =>
      useOfflineSubmit({ syncType: "sale" })
    )

    expect(result.current.status).toBe("idle")
    expect(result.current.isOnline).toBe(true)
    expect(result.current.pendingCount).toBe(0)
  })

  it("queues operation offline when network is offline", async () => {
    mocks.networkManager.getStatus.mockReturnValue({
      isOnline: false,
      connectionType: "unknown" as const,
      timestamp: Date.now(),
    })

    const { result } = renderHook(() =>
      useOfflineSubmit({ syncType: "sale" })
    )

    let submitResult: unknown
    await act(async () => {
      submitResult = await result.current.offlineSubmit("/api/sales", {
        total: 100,
        items: [],
      })
    })

    expect(mocks.syncQueue.put).toHaveBeenCalledOnce()
    expect(submitResult).toMatchObject({
      status: "pending",
      localId: expect.stringContaining("sale-"),
    })
  })

  it("submits online when network is available", async () => {
    mocks.networkManager.getStatus.mockReturnValue({
      isOnline: true,
      connectionType: "ethernet" as const,
      timestamp: Date.now(),
    })

    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ id: "sale-1", total: 100 }),
    })
    vi.stubGlobal("fetch", mockFetch)

    const { result } = renderHook(() =>
      useOfflineSubmit({ syncType: "sale" })
    )

    let submitResult: unknown
    await act(async () => {
      submitResult = await result.current.offlineSubmit(
        "/api/sales",
        { total: 100 },
        { method: "POST" }
      )
    })

    expect(mockFetch).toHaveBeenCalledWith(
      "/api/sales",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ total: 100 }),
      })
    )
    expect(submitResult).toMatchObject({
      status: "synced",
      data: { id: "sale-1", total: 100 },
    })

    vi.unstubAllGlobals()
  })

  it("queues offline when fetch throws network error", async () => {
    mocks.networkManager.getStatus.mockReturnValue({
      isOnline: true,
      connectionType: "ethernet" as const,
      timestamp: Date.now(),
    })

    const mockFetch = vi.fn().mockRejectedValue(new TypeError("Failed to fetch"))
    vi.stubGlobal("fetch", mockFetch)

    const { result } = renderHook(() =>
      useOfflineSubmit({ syncType: "sale" })
    )

    let submitResult: unknown
    await act(async () => {
      submitResult = await result.current.offlineSubmit("/api/sales", {
        total: 100,
      })
    })

    expect(mocks.syncQueue.put).toHaveBeenCalledOnce()
    expect(submitResult).toMatchObject({ status: "pending" })

    vi.unstubAllGlobals()
  })

  it("returns error status for server errors (not network errors)", async () => {
    mocks.networkManager.getStatus.mockReturnValue({
      isOnline: true,
      connectionType: "ethernet" as const,
      timestamp: Date.now(),
    })

    const mockFetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 400,
      statusText: "Bad Request",
      json: () => Promise.resolve({ error: "Datos inválidos" }),
    })
    vi.stubGlobal("fetch", mockFetch)

    const { result } = renderHook(() =>
      useOfflineSubmit({ syncType: "sale" })
    )

    let submitResult: unknown
    await act(async () => {
      submitResult = await result.current.offlineSubmit("/api/sales", {
        total: -1,
      })
    })

    expect(submitResult).toMatchObject({
      status: "error",
      error: "Datos inválidos",
    })
    expect(mocks.syncQueue.put).not.toHaveBeenCalled()

    vi.unstubAllGlobals()
  })

  it("forceSync triggers processPendingSyncItems", async () => {
    mocks.processPending.mockResolvedValue({ synced: 2, failed: 0 })

    const { result } = renderHook(() =>
      useOfflineSubmit({ syncType: "sale" })
    )

    await act(async () => {
      await result.current.forceSync()
    })

    expect(mocks.processPending).toHaveBeenCalledWith("sale")
  })
})
