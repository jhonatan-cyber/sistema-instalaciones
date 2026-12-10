import { logger } from "@/lib/server/logger";



import { pusherServer, PUSHER_CHANNELS, PUSHER_EVENTS } from "@/lib/pusher"

let inventoryPusherDisabled = false

export interface InventoryUpdateMetadata {
  type: "create" | "update" | "delete" | "stock_entry"
  productId?: string
  catalogProductId?: string
  branchId?: string
  message?: string
}






export class PusherInventoryPublisher {
  async publish(metadata: InventoryUpdateMetadata): Promise<void> {
    if (inventoryPusherDisabled) {
      return
    }

    try {
      await pusherServer.trigger(
        PUSHER_CHANNELS.INVENTORY,
        PUSHER_EVENTS.INVENTORY_UPDATE,
        {
          ...metadata,
          timestamp: new Date().toISOString(),
        },
      )
    } catch (error: unknown) {
      const err = error as { status?: number; body?: string; message?: string }
      const status = err?.status
      const body = typeof err?.body === "string" ? err.body : ""

      if (status === 401 && body.includes("Invalid signature")) {
        inventoryPusherDisabled = true
        logger.error(
          "[PUSHER] Inventario realtime deshabilitado temporalmente: firma invalida. Revisa PUSHER_APP_ID, NEXT_PUBLIC_PUSHER_KEY y PUSHER_SECRET.",
        )
        return
      }

      logger.error("[PUSHER] Error disparando actualizacion de inventario:", {
        status,
        message: err?.message,
        body: err?.body,
      })
    }
  }




  static enable(): void {
    inventoryPusherDisabled = false
  }
}


export async function triggerInventoryUpdate(metadata: InventoryUpdateMetadata): Promise<void> {
  const publisher = new PusherInventoryPublisher()
  await publisher.publish(metadata)
}