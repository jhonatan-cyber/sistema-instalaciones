import type { OrderRequest, OrderVoucherImage } from "./types"
import { getStoreOrdersUrl } from "./store-order-endpoint"

/**
 * Outbox durable para pedidos que no se pudieron enviar al dashboard.
 *
 * Problema que resuelve: antes, si el checkout fallaba por red/timeout/5xx, el
 * pedido se guardaba en localStorage y nadie lo reenviaba; el usuario veía
 * "Pedido recibido" pero la orden no existía en el backend. Aquí el pedido se
 * persiste en IndexedDB (o localStorage como fallback para payloads pequeños)
 * con su idempotency key y se reintenta el envío al recuperar conexión, al
 * volver a la pestaña o al cargar la app.
 *
 * La clave idempotente se reutiliza en cada reintento, así que si el primer
 * request llegó al servidor pero se perdió la respuesta, el reenvío no duplica
 * el pedido.
 */

const DB_NAME = "somme-order-outbox"
const DB_VERSION = 1
const STORE = "orders"
const LOCAL_STORAGE_KEY = "somme_order_outbox_v1"
const LOCAL_STORAGE_MAX_CHARS = 1_000_000
const LEGACY_STORAGE_KEYS = ["somme_local_orders", "somme_orders"] as const
const BACKOFF_MS = [30_000, 60_000, 120_000, 300_000, 600_000, 1_800_000, 3_600_000]

export interface OutboxOrder {
  localId: string
  idempotencyKey: string
  orderData: OrderRequest
  status: "pending" | "failed"
  attempts: number
  createdAt: string
  lastAttemptAt?: string
  nextAttemptAt?: string
  lastError?: string
}

export interface OutboxStorage {
  getAll(): Promise<OutboxOrder[]>
  put(order: OutboxOrder): Promise<void>
  remove(localId: string): Promise<void>
}

export interface OutboxSyncOptions {
  storage?: OutboxStorage
  timeoutMs?: number
  /** Reintenta también órdenes con nextAttemptAt en el futuro. */
  force?: boolean
  /** Migra pedidos antiguos de localStorage antes de sincronizar. */
  migrate?: boolean
}

export interface OutboxSyncResult {
  synced: number
  pending: number
  failed: number
  syncedOrders: { localId: string; remoteOrderId: string | null; remoteOrderCode: string | null }[]
  failedOrders: { localId: string; lastError?: string }[]
}

interface LegacyLocalOrder {
  id: string
  idempotencyKey?: string
  customer: OrderRequest["customer"]
  items: OrderRequest["items"]
  total: number
  tax?: number
  discount?: number
  notes?: string
  deliveryMethod?: string
  paymentMethod?: string
  voucherImage?: OrderVoucherImage | null
  status?: "pending" | "synced" | "error"
  syncAttempts?: number
  createdAt?: string
}

function newId(): string {
  const cryptoObj = globalThis.crypto
  if (cryptoObj?.randomUUID) return cryptoObj.randomUUID()
  return `id-${Date.now()}-${Math.random().toString(36).slice(2)}`
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB no disponible"))
      return
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION)
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: "localId" })
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error("No se pudo abrir IndexedDB"))
    request.onblocked = () => reject(new Error("IndexedDB bloqueado"))
  })
}

async function idbRequest<T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const db = await openDatabase()
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = db.transaction(STORE, mode)
      const request = run(transaction.objectStore(STORE))
      request.onsuccess = () => resolve(request.result)
      transaction.onabort = () => reject(transaction.error ?? new Error("Transacción abortada"))
      transaction.onerror = () => reject(transaction.error ?? new Error("Error en IndexedDB"))
    })
  } finally {
    db.close()
  }
}

function idbGetAll(): Promise<OutboxOrder[]> {
  return idbRequest("readonly", (store) => store.getAll() as IDBRequest<OutboxOrder[]>)
}

function idbPut(order: OutboxOrder): Promise<void> {
  return idbRequest("readwrite", (store) => store.put(order) as unknown as IDBRequest<void>)
}

function idbRemove(localId: string): Promise<void> {
  return idbRequest("readwrite", (store) => store.delete(localId) as unknown as IDBRequest<undefined>)
}

function createIndexedDbStorage(): OutboxStorage {
  return {
    getAll: idbGetAll,
    put: idbPut,
    remove: idbRemove,
  }
}

function createLocalStorageStorage(): OutboxStorage {
  function readAll(): OutboxOrder[] {
    try {
      const raw = localStorage.getItem(LOCAL_STORAGE_KEY)
      if (!raw) return []
      const parsed: unknown = JSON.parse(raw)
      return Array.isArray(parsed) ? (parsed as OutboxOrder[]) : []
    } catch {
      return []
    }
  }

  function writeAll(orders: OutboxOrder[]): void {
    const serialized = JSON.stringify(orders)
    if (serialized.length > LOCAL_STORAGE_MAX_CHARS) {
      throw new Error("El pedido es demasiado grande para guardarlo offline en este navegador.")
    }
    localStorage.setItem(LOCAL_STORAGE_KEY, serialized)
  }

  return {
    async getAll() {
      return readAll()
    },
    async put(order) {
      const orders = readAll()
      const index = orders.findIndex((item) => item.localId === order.localId)
      if (index >= 0) orders[index] = order
      else orders.push(order)
      writeAll(orders)
    },
    async remove(localId) {
      writeAll(readAll().filter((order) => order.localId !== localId))
    },
  }
}

async function createDefaultStorage(): Promise<OutboxStorage> {
  if (typeof indexedDB === "undefined") return createLocalStorageStorage()
  try {
    const db = await openDatabase()
    db.close()
    return createIndexedDbStorage()
  } catch {
    return createLocalStorageStorage()
  }
}

/**
 * Guarda un pedido en la cola. Si ya existe una orden pendiente con la misma
 * idempotency key, la reutiliza; si existe en estado failed, la reinicia para
 * permitir un reintento explícito.
 */
export async function saveOrderToOutbox(
  orderData: OrderRequest,
  options: { storage?: OutboxStorage } = {},
): Promise<OutboxOrder> {
  const storage = options.storage ?? (await createDefaultStorage())
  const idempotencyKey = orderData.idempotencyKey?.trim() || `checkout_${newId()}`
  const orders = await storage.getAll()
  const existing = orders.find((order) => order.idempotencyKey === idempotencyKey)
  const now = new Date().toISOString()

  if (existing && existing.status === "pending") return existing

  const order: OutboxOrder = {
    localId: existing?.localId ?? `loc_${newId()}`,
    idempotencyKey,
    orderData: { ...orderData, idempotencyKey },
    status: "pending",
    attempts: 0,
    createdAt: existing?.createdAt ?? now,
  }

  await storage.put(order)
  return order
}

function backoffFor(attempts: number): string {
  const maxIndex = BACKOFF_MS.length - 1
  const index = Math.min(Math.max(attempts, 0), maxIndex)
  const delay = BACKOFF_MS[index] ?? BACKOFF_MS[maxIndex] ?? 3_600_000
  return new Date(Date.now() + delay).toISOString()
}

type SyncOneOutcome =
  | { status: "synced"; remoteOrderId: string | null; remoteOrderCode: string | null }
  | { status: "pending"; lastError: string }
  | { status: "failed"; lastError: string }

async function syncOneOrder(
  order: OutboxOrder,
  storage: OutboxStorage,
  timeoutMs: number,
  force: boolean,
): Promise<SyncOneOutcome> {
  if (!force && order.nextAttemptAt && new Date(order.nextAttemptAt).getTime() > Date.now()) {
    return { status: "pending", lastError: "Esperando el siguiente intento" }
  }

  const attempts = order.attempts + 1
  const attemptedAt = new Date().toISOString()
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(new DOMException("signal timed out", "TimeoutError")), timeoutMs)

  try {
    const response = await fetch(getStoreOrdersUrl(), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "Idempotency-Key": order.idempotencyKey,
      },
      body: JSON.stringify(order.orderData),
      signal: controller.signal,
    })

    if (response.ok) {
      const result = (await response.json().catch(() => null)) as
        | { id?: string; orderId?: string; orderCode?: string }
        | null
      const remoteOrderId = result?.orderId ?? result?.id ?? null
      if (!remoteOrderId) throw new Error("El backend no devolvió el identificador del pedido")

      await storage.remove(order.localId)
      return { status: "synced", remoteOrderId, remoteOrderCode: result?.orderCode ?? null }
    }

    if (response.status === 429 || response.status >= 500) {
      const next: OutboxOrder = {
        ...order,
        attempts,
        lastAttemptAt: attemptedAt,
        nextAttemptAt: backoffFor(attempts),
        lastError: `HTTP ${response.status}`,
      }
      await storage.put(next)
      return { status: "pending", lastError: `HTTP ${response.status}` }
    }

    // 4xx (excepto 429): error permanente. Se conserva en failed para auditoría
    // y no se reintenta en silencio.
    const next: OutboxOrder = {
      ...order,
      attempts,
      status: "failed",
      lastAttemptAt: attemptedAt,
      lastError: `HTTP ${response.status}`,
    }
    await storage.put(next)
    return { status: "failed", lastError: `HTTP ${response.status}` }
  } catch (error) {
    const message = error instanceof Error ? error.message : "Error de red"
    const next: OutboxOrder = {
      ...order,
      attempts,
      lastAttemptAt: attemptedAt,
      nextAttemptAt: backoffFor(attempts),
      lastError: message,
    }
    await storage.put(next)
    return { status: "pending", lastError: message }
  } finally {
    clearTimeout(timeout)
  }
}

/**
 * Sincroniza las órdenes pendientes. Es seguro llamarlo varias veces: las que
 * ya se enviaron se eliminan de la cola y las que fallan conservan su
 * idempotency key. `force` ignora el backoff (botón "Reintentar ahora").
 *
 * Un solo sync por tab: si dos componentes piden sincronizar a la vez, el
 * segundo reutiliza la ejecución en curso para no duplicar envíos.
 */
let syncInFlight: Promise<OutboxSyncResult> | null = null

export function syncOrderOutbox(options: OutboxSyncOptions = {}): Promise<OutboxSyncResult> {
  if (syncInFlight) return syncInFlight

  const run = runSyncOrderOutbox(options).finally(() => {
    syncInFlight = null
  })
  syncInFlight = run
  return run
}

async function runSyncOrderOutbox(options: OutboxSyncOptions): Promise<OutboxSyncResult> {
  const storage = options.storage ?? (await createDefaultStorage())
  if (options.migrate !== false) await migrateLegacyOrders(storage)

  const now = Date.now()
  const eligible = (await storage.getAll()).filter((order) => {
    if (order.status !== "pending") return false
    if (!options.force && order.nextAttemptAt && new Date(order.nextAttemptAt).getTime() > now) return false
    return true
  })

  const syncedOrders: OutboxSyncResult["syncedOrders"] = []
  const failedOrders: OutboxSyncResult["failedOrders"] = []
  let pending = 0

  for (const order of eligible) {
    const outcome = await syncOneOrder(order, storage, options.timeoutMs ?? 15_000, options.force ?? false)
    if (outcome.status === "synced") {
      syncedOrders.push({ localId: order.localId, remoteOrderId: outcome.remoteOrderId, remoteOrderCode: outcome.remoteOrderCode })
    } else if (outcome.status === "failed") {
      failedOrders.push({ localId: order.localId, lastError: outcome.lastError })
    } else {
      pending += 1
    }
  }

  return {
    synced: syncedOrders.length,
    pending,
    failed: failedOrders.length,
    syncedOrders,
    failedOrders,
  }
}

function isPendingLegacyOrder(order: LegacyLocalOrder): boolean {
  return !order.status || order.status === "pending"
}

function toLegacyOrderEntry(entry: unknown): LegacyLocalOrder | null {
  if (!entry || typeof entry !== "object") return null
  const candidate = entry as LegacyLocalOrder
  if (typeof candidate.id !== "string" || !candidate.id) return null
  if (!candidate.customer || !Array.isArray(candidate.items) || typeof candidate.total !== "number") {
    return null
  }
  return candidate
}

/**
 * Migra pedidos antiguos guardados por la implementación anterior
 * (localStorage, sin sincronización). No borra la clave legacy si algo falla.
 */
export async function migrateLegacyOrders(storage: OutboxStorage): Promise<number> {
  if (typeof localStorage === "undefined") return 0

  let migrated = 0

  for (const key of LEGACY_STORAGE_KEYS) {
    try {
      const raw = localStorage.getItem(key)
      if (!raw) continue

      const parsed: unknown = JSON.parse(raw)
      if (!Array.isArray(parsed)) continue

      const existing = await storage.getAll()
      const existingIds = new Set(existing.map((order) => order.localId))
      const orders: OutboxOrder[] = []

      for (const entry of parsed) {
        const legacy = toLegacyOrderEntry(entry)
        if (!legacy || !isPendingLegacyOrder(legacy) || existingIds.has(legacy.id)) continue

        const idempotencyKey =
          legacy.idempotencyKey?.trim() || `legacy_${legacy.id}`
        orders.push({
          localId: legacy.id,
          idempotencyKey,
          orderData: {
            idempotencyKey,
            customer: legacy.customer,
            items: legacy.items,
            total: legacy.total,
            tax: legacy.tax,
            discount: legacy.discount,
            notes: legacy.notes,
            deliveryMethod: legacy.deliveryMethod,
            paymentMethod: legacy.paymentMethod,
            voucherImage: legacy.voucherImage ?? null,
          },
          status: "pending",
          attempts: typeof legacy.syncAttempts === "number" ? legacy.syncAttempts : 0,
          createdAt: legacy.createdAt ?? new Date().toISOString(),
        })
      }

      for (const order of orders) await storage.put(order)
      migrated += orders.length

      // Solo se borra la clave legacy después de escribir las migradas.
      if (orders.length > 0 || parsed.length === 0) localStorage.removeItem(key)
    } catch {
      // Si falla la lectura/escritura, se dejan los datos legacy intactos.
    }
  }

  return migrated
}