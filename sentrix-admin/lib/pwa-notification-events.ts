import { logger } from "@/lib/server/logger";
import type {
  CompletedSaleNotification,
  InstallationNotification,
  NotificationConfig,
  ProductStockNotification,
} from "./pwa-notification-types";

const notificationsPrefix = "🔔 PWANotifications";
export type NotificationSender = (config: NotificationConfig) => Promise<void>;

export async function notifyLowStock(
  sendNotification: NotificationSender,
  product: ProductStockNotification,
): Promise<void> {
  try {
    if (
      !product.name ||
      product.stock === undefined ||
      product.minStock === undefined
    ) {
      throw new Error(
        `${notificationsPrefix} Información de producto incompleta`,
      );
    }

    await sendNotification({
      title: "⚠️ Stock Bajo",
      body: `${product.name}: ${product.stock} unidades (mín: ${product.minStock})`,
      tag: `low-stock-${product.name}`,
      data: { type: "low-stock", productName: product.name },
      actions: [
        { action: "view-inventory", title: "Ver Inventario" },
        { action: "dismiss", title: "Descartar" },
      ],
      requireInteraction: true,
    });
  } catch (error) {
    logger.error(`${notificationsPrefix} Error notificando stock bajo:`, error);
  }
}

export async function notifyInstallationReminder(
  sendNotification: NotificationSender,
  installation: InstallationNotification,
): Promise<void> {
  try {
    if (!installation.id || !installation.client) {
      throw new Error(
        `${notificationsPrefix} Información de instalación incompleta`,
      );
    }

    await sendNotification({
      title: "📅 Instalación Programada",
      body: `Instalación para ${installation.client} hoy`,
      tag: `installation-${installation.id}`,
      data: { type: "installation", installationId: installation.id },
      actions: [
        { action: "view-installation", title: "Ver Detalles" },
        { action: "mark-completed", title: "Marcar Completada" },
      ],
    });
  } catch (error) {
    logger.error(
      `${notificationsPrefix} Error notificando instalación:`,
      error,
    );
  }
}

export async function notifyAttendanceReminder(
  sendNotification: NotificationSender,
): Promise<void> {
  try {
    await sendNotification({
      title: "⏰ Recordatorio de Asistencia",
      body: "No olvides registrar tu entrada/salida",
      tag: "attendance-reminder",
      data: { type: "attendance" },
      actions: [
        { action: "check-in", title: "Registrar Entrada" },
        { action: "check-out", title: "Registrar Salida" },
      ],
    });
  } catch (error) {
    logger.error(`${notificationsPrefix} Error notificando asistencia:`, error);
  }
}

export async function notifySaleCompleted(
  sendNotification: NotificationSender,
  sale: CompletedSaleNotification,
): Promise<void> {
  try {
    if (!sale.id || !sale.client || sale.total === undefined) {
      throw new Error(`${notificationsPrefix} Información de venta incompleta`);
    }

    await sendNotification({
      title: "✅ Venta Completada",
      body: `Venta a ${sale.client}: $${sale.total.toLocaleString()}`,
      tag: `sale-${sale.id}`,
      data: { type: "sale", saleId: sale.id },
      actions: [
        { action: "view-sale", title: "Ver Venta" },
        { action: "print-receipt", title: "Imprimir" },
      ],
    });
  } catch (error) {
    logger.error(`${notificationsPrefix} Error notificando venta:`, error);
  }
}
