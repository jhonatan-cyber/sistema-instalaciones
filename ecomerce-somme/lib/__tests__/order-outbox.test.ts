import { beforeEach, afterEach, describe, expect, it, vi } from "vitest"
import type { OrderRequest } from "@/lib/types"
import type { OutboxOrder } from "@/lib/order-outbox"
import { migrateLegacyOrders, saveOrderToOutbox, syncOrderOutbox } from "@/lib/order-outbox"
import { createOrder } from "@/lib/api-create-order"

const ORIGINAL_ENV = { ...process.env }

function cloneOrder(order: OutboxOrder): OutboxOrder {
  return structuredClone(order)
}

function createMemoryStorage() {
  let orders: OutboxOrder[] = []

  return {
    async getAll() {
      return orders.map(cloneOrder)
    },
    async put(order: OutboxOrder) {
      const index = orders.findIndex((item) => item.localId === order.localId)
      if (index >= 0) orders[index] = cloneOrder(order)
      else orders.push(cloneOrder(order))
    },
    async remove(localId: string) {
      orders = orders.filter((order) => order.localId !== localId)
    },
    snapshot() {
      return orders.map(cloneOrder)
    },
  }
}

const baseOrder: OrderRequest = {
  idempotencyKey: "key-1",
  customer: { name: "Juan", phone: "12345678", address: "Av. Principal 1" },
  items: [{ product_id: "p1", product_name: "Camara IP", product_price: 100, quantity: 1 }],
  total: 100,
}

function jsonResponse(body: unknown, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
    text: async () => JSON.stringify(body),
  } as unknown as Response
}

beforeEach(() => {
  process.env = { ...ORIGINAL_ENV }
  process.env.NEXT_PUBLIC_STORE_API_URL = "https://api.example.com/api/store"
  localStorage.clear()
})

afterEach(() => {
  process.env = { ...ORIGINAL_ENV }
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe("order outbox", () => {
  it("enqueues a pending order and reuses its idempotency key", async () => {
    const storage = createMemoryStorage()

    const first = await saveOrderToOutbox(baseOrder, { storage })
    const second = await saveOrderToOutbox(baseOrder, { storage })

    expect(first.idempotencyKey).toBe("key-1")
    expect(first.status).toBe("pending")
    expect(first.localId).toBe(second.localId)
    expect(storage.snapshot()).toHaveLength(1)
  })

  it("sends the queued order with its idempotency key and removes it on success", async () => {
    const storage = createMemoryStorage()
    await saveOrderToOutbox(baseOrder, { storage })

    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ id: "remote-1", orderCode: "CODE1" }))
    vi.stubGlobal("fetch", fetchMock)

    const result = await syncOrderOutbox({ storage, migrate: false })

    expect(result.synced).toBe(1)
    expect(result.pending).toBe(0)
    expect(result.syncedOrders[0]).toMatchObject({ localId: expect.any(String), remoteOrderId: "remote-1", remoteOrderCode: "CODE1" })
    expect(storage.snapshot()).toHaveLength(0)

    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [url, init] = fetchMock.mock.calls[0]!
    expect(String(url)).toContain("/orders")
    expect(init).toMatchObject({ method: "POST", headers: expect.objectContaining({ "Idempotency-Key": "key-1" }) })
  })

  it("keeps the order pending with backoff when the network fails and does not retry before backoff", async () => {
    const storage = createMemoryStorage()
    await saveOrderToOutbox(baseOrder, { storage })

    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("network down")))

    const first = await syncOrderOutbox({ storage, migrate: false })
    expect(first.pending).toBe(1)
    expect(first.synced).toBe(0)

    const stored = storage.snapshot()[0]!
    expect(stored.status).toBe("pending")
    expect(stored.attempts).toBe(1)
    expect(stored.lastError).toContain("network down")
    expect(new Date(stored.nextAttemptAt!).getTime()).toBeGreaterThan(Date.now())

    const fetchMock = vi.fn()
    vi.stubGlobal("fetch", fetchMock)
    const skipped = await syncOrderOutbox({ storage, migrate: false })
    expect(skipped.pending).toBe(0)
    expect(fetchMock).not.toHaveBeenCalled()

    const forced = await syncOrderOutbox({ storage, migrate: false, force: true })
    expect(forced.pending).toBe(1)
    expect(storage.snapshot()[0]!.attempts).toBe(2)
  })

  it("marks an order as failed on a permanent 4xx and stops retrying it", async () => {
    const storage = createMemoryStorage()
    await saveOrderToOutbox(baseOrder, { storage })

    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({ error: "Invalid" }, 422)))

    const result = await syncOrderOutbox({ storage, migrate: false })
    expect(result.failed).toBe(1)
    expect(storage.snapshot()[0]!.status).toBe("failed")
    expect(storage.snapshot()[0]!.lastError).toBe("HTTP 422")

    const fetchMock = vi.fn()
    vi.stubGlobal("fetch", fetchMock)
    const second = await syncOrderOutbox({ storage, migrate: false })
    expect(second.synced).toBe(0)
    expect(second.failed).toBe(0)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it("createOrder returns a remote order when the retry succeeds", async () => {
    const storage = createMemoryStorage()
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ error: "boom" }, 500))
      .mockResolvedValueOnce(jsonResponse({ id: "remote-2", orderCode: "CODE2" }))
    vi.stubGlobal("fetch", fetchMock)

    const result = await createOrder(baseOrder, { outboxStorage: storage })

    expect(result.success).toBe(true)
    expect(result.mode).toBe("remote")
    expect(result.orderId).toBe("remote-2")
    expect(result.orderCode).toBe("CODE2")
    expect(storage.snapshot()).toHaveLength(0)
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it("createOrder returns a pending order and enqueues it when the retry also fails", async () => {
    const storage = createMemoryStorage()
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({ error: "boom" }, 500)))

    const result = await createOrder(baseOrder, { outboxStorage: storage })

    expect(result.success).toBe(true)
    expect(result.mode).toBe("pending")
    expect(result.localId).toBe(result.orderId)
    expect(result.orderId).toMatch(/^loc_/)
    expect(storage.snapshot()).toHaveLength(1)
    expect(storage.snapshot()[0]!.status).toBe("pending")
    expect(storage.snapshot()[0]!.attempts).toBe(1)
  })

  it("createOrder does not enqueue on a permanent 4xx", async () => {
    const storage = createMemoryStorage()
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({ error: "Invalid data" }, 422)))

    const result = await createOrder(baseOrder, { outboxStorage: storage })

    expect(result.success).toBe(false)
    expect(result.orderId).toBe("")
    expect(storage.snapshot()).toHaveLength(0)
  })

  it("migrates legacy pending orders and leaves synced ones untouched", async () => {
    const storage = createMemoryStorage()
    localStorage.setItem(
      "somme_local_orders",
      JSON.stringify([
        {
          id: "old-pending",
          idempotencyKey: "old-key",
          customer: baseOrder.customer,
          items: baseOrder.items,
          total: 100,
          status: "pending",
          syncAttempts: 0,
          createdAt: new Date().toISOString(),
        },
        {
          id: "old-synced",
          idempotencyKey: "old-synced-key",
          customer: baseOrder.customer,
          items: baseOrder.items,
          total: 50,
          status: "synced",
          syncAttempts: 1,
          createdAt: new Date().toISOString(),
        },
      ]),
    )

    const migrated = await migrateLegacyOrders(storage)

    expect(migrated).toBe(1)
    expect(storage.snapshot()).toHaveLength(1)
    expect(storage.snapshot()[0]).toMatchObject({ localId: "old-pending", idempotencyKey: "old-key", status: "pending" })
    expect(localStorage.getItem("somme_local_orders")).toBeNull()
  })
})