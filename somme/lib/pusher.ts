import PusherServer from "pusher";
import PusherClient from "pusher-js";
import { logger } from "@/lib/server/logger";

const pusherLogPrefix = "📡 [PUSHER]";

// Validar configuración requerida
function validatePusherConfig(): void {
  // Validar variables del servidor solo en servidor
  if (typeof window === "undefined") {
    const serverVars = ["PUSHER_APP_ID", "PUSHER_SECRET", "NEXT_PUBLIC_PUSHER_KEY"];
    const missingServer = serverVars.filter((key) => !(process.env[key] || "").trim());

    if (missingServer.length > 0) {
      logger.warn(
        `${pusherLogPrefix} ⚠️ Variables de servidor faltantes: ${missingServer.join(", ")}. (Esto afecta API routes)`,
      );
    }
  }
}

// Server-side instance
let pusherServerInstance: PusherServer | null = null;

export function getPusherServer(): PusherServer {
  if (!pusherServerInstance) {
    validatePusherConfig();
    const appId = (process.env.PUSHER_APP_ID || "").trim();
    const key = (process.env.NEXT_PUBLIC_PUSHER_KEY || "").trim();
    const secret = (process.env.PUSHER_SECRET || "").trim();
    const cluster = (process.env.NEXT_PUBLIC_PUSHER_CLUSTER || "us2").trim();

    pusherServerInstance = new PusherServer({
      appId,
      key,
      secret,
      cluster,
      useTLS: true,
    });
  }

  return pusherServerInstance;
}

export const pusherServer = getPusherServer();


let pusherClientInstance: PusherClient | null = null;

/**
 * Obtiene la instancia del cliente Pusher (solo en navegador)
 * @returns Instancia de PusherClient o null si está en servidor
 */
export const getPusherClient = (): PusherClient | null => {
  if (typeof window === "undefined") {
    return null;
  }

  if (!pusherClientInstance) {
    const key = (process.env.NEXT_PUBLIC_PUSHER_KEY || "").trim();
    const cluster = (process.env.NEXT_PUBLIC_PUSHER_CLUSTER || "us2").trim();

    if (!key) {
      logger.error(
        `${pusherLogPrefix} NEXT_PUBLIC_PUSHER_KEY no está configurada`,
      );
      return null;
    }

    if (!cluster) {
      logger.error(
        `${pusherLogPrefix} NEXT_PUBLIC_PUSHER_CLUSTER no está configurado`,
      );
      return null;
    }

    try {
      pusherClientInstance = new PusherClient(key, {
        cluster,
        channelAuthorization: {
          transport: "ajax",
          endpoint: "/api/pusher-auth",
        },
      });
    } catch (error) {
      logger.error(
        `${pusherLogPrefix} Error inicializando cliente Pusher:`,
        error,
      );
      return null;
    }
  }

  return pusherClientInstance;
};

/**
 * Desconecta el cliente Pusher
 */
export const disconnectPusherClient = (): void => {
  if (pusherClientInstance && typeof window !== "undefined") {
    pusherClientInstance.disconnect();
    pusherClientInstance = null;
  }
};

/**
 * Obtiene el nombre del canal para un usuario
 * @param userId ID del usuario
 * @returns Nombre del canal formateado
 */
export const getUserChannel = (userId: string): string => {
  if (!userId) {
    throw new Error(`${pusherLogPrefix} userId es requerido`);
  }
  return `user-${userId}`;
};

// Canales globales y eventos compartidos
export const PUSHER_CHANNELS = {
  INVENTORY: "inventory-channel",
  NOTIFICATIONS: "notifications-channel",
  STOREFRONT_ADS: "storefront-ads-channel",
  STOREFRONT_SYNC: "storefront-sync-channel",
} as const;

export const PUSHER_EVENTS = {
  INVENTORY_UPDATE: "inventory-update",
  NEW_NOTIFICATION: "new-notification",
  ADS_UPDATED: "ads-updated",
  STOREFRONT_CONTENT_UPDATED: "storefront-content-updated",
} as const;
