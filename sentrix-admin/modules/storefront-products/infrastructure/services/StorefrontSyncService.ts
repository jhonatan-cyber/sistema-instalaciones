import { logger } from "@/lib/server/logger";
/**
 * StorefrontSyncService - Notifica al storefront sobre cambios en contenido
 * Migrated from lib/storefront-sync.ts
 */
import { pusherServer, PUSHER_CHANNELS, PUSHER_EVENTS } from "@/lib/pusher"

let storefrontSyncDisabled = false

export async function notifyStorefrontSync(resource: string, payload?: Record<string, unknown>) {
  if (storefrontSyncDisabled) return

  try {
    await pusherServer.trigger(
      PUSHER_CHANNELS.STOREFRONT_SYNC,
      PUSHER_EVENTS.STOREFRONT_CONTENT_UPDATED,
      { resource, at: Date.now(), ...payload },
    )
  } catch (error) {
    const status = (error as { status?: number })?.status

    if (status === 401) {
      storefrontSyncDisabled = true
      logger.warn(
        `[STOREFRONT_SYNC] Pusher deshabilitado por credenciales inválidas (401). Verificá PUSHER_APP_ID / NEXT_PUBLIC_PUSHER_KEY / PUSHER_SECRET.`,
      )
      return
    }

    logger.warn(`[STOREFRONT_SYNC] No se pudo emitir evento para ${resource}:`, error)
  }
}
