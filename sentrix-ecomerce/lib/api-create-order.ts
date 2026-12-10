import type { OrderRequest, OrderResponse } from "./types"
import { saveOrderToOutbox, syncOrderOutbox, type OutboxStorage } from "./order-outbox"
import { getStoreOrdersUrl } from "./store-order-endpoint"

const ORDER_REQUEST_TIMEOUT_MS = 20000
const OUTBOX_IMMEDIATE_TIMEOUT_MS = 10000

async function persistAndSyncPending(
  orderData: OrderRequest,
  outboxStorage?: OutboxStorage,
): Promise<OrderResponse> {
  try {
    const localOrder = await saveOrderToOutbox(orderData, { storage: outboxStorage })
    const sync = await syncOrderOutbox({
      storage: outboxStorage,
      timeoutMs: OUTBOX_IMMEDIATE_TIMEOUT_MS,
      migrate: false,
    })
    const synced = sync.syncedOrders.find((order) => order.localId === localOrder.localId)

    if (synced?.remoteOrderId) {
      return {
        orderId: synced.remoteOrderId,
        orderCode: synced.remoteOrderCode ?? undefined,
        success: true,
        message: "Pedido creado exitosamente",
        mode: "remote",
      }
    }

    return {
      orderId: localOrder.localId,
      success: true,
      message: "Pedido guardado en este dispositivo. Se enviará automáticamente cuando recuperes conexión.",
      mode: "pending",
      localId: localOrder.localId,
    }
  } catch (error) {
    return {
      orderId: "",
      success: false,
      message:
        error instanceof Error
          ? `No se pudo guardar el pedido offline: ${error.message}`
          : "No se pudo guardar el pedido offline. Revisá tu conexión e intentá nuevamente.",
    }
  }
}

// Crea pedidos en el endpoint real del dashboard. Si hay un fallo transitorio
// (red, timeout o 5xx) se encola en IndexedDB y se intenta reenviar de inmediato
// con la misma idempotency key; si sigue sin ir, el pedido queda pendiente y se
// sincroniza al cargar la app, al recuperar conexión o al volver a la pestaña.
export async function createOrder(
  orderData: OrderRequest,
  options: { outboxStorage?: OutboxStorage } = {},
): Promise<OrderResponse> {
  const sourceUrl = getStoreOrdersUrl()
  const controller = new AbortController()
  const timeoutId = window.setTimeout(
    () => controller.abort(new DOMException("signal timed out", "TimeoutError")),
    ORDER_REQUEST_TIMEOUT_MS,
  )

  try {
    const response = await fetch(sourceUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        ...(orderData.idempotencyKey ? { "Idempotency-Key": orderData.idempotencyKey } : {}),
      },
      body: JSON.stringify(orderData),
      signal: controller.signal,
    })

    const result = await response.json().catch(() => null)

    if (response.ok) {
      const orderId = result?.id || result?.orderId || result?.order_id
      const orderCode =
        typeof result?.orderCode === "string" && result.orderCode.trim().length > 0
          ? result.orderCode.trim().toUpperCase()
          : undefined

      if (!orderId) {
        return {
          orderId: "",
          success: false,
          message: "El backend no devolvio el identificador del pedido.",
        }
      }

      return {
        orderId,
        orderCode,
        success: true,
        message: "Pedido creado exitosamente",
        mode: "remote",
      }
    }

    const backendMessage =
      typeof result?.error === "string" && result.error.trim().length > 0
        ? result.error
        : typeof result?.message === "string" && result.message.trim().length > 0
          ? result.message
          : `Error del servidor (${response.status})`

    if (response.status >= 500) {
      return persistAndSyncPending(orderData, options.outboxStorage)
    }

    return {
      orderId: "",
      success: false,
      message: backendMessage,
    }
  } catch {
      return persistAndSyncPending(orderData, options.outboxStorage)
    } finally {
      window.clearTimeout(timeoutId)
    }
  }
