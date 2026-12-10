import { logger } from "@/lib/server/logger";
import { dbLogPrefix } from "./pwa-db-core";
import { PWADBCacheOperations } from "./pwa-db-cache-operations";
import { db } from "./pwa-db-instance";
export { db } from "./pwa-db-instance";
export type {
  CachedAttendance,
  CachedCashRecord,
  CachedClient,
  CachedExpense,
  CachedInstallation,
  CachedPayroll,
  CachedProduct,
  CachedPurchase,
  CachedQuotation,
  CachedSale,
  CachedUser,
  PageVisit,
  SyncAttendanceData,
  SyncItem,
  SyncItemData,
  SyncJsonData,
  SyncPhotoData,
  UsagePattern,
} from "./pwa-db-types";

/**
 * Wrapper de utilidades para PWA Database
 */
class PWADBWrapper extends PWADBCacheOperations {
  // ========== UTILITIES ==========

  /**
   * Obtiene información de almacenamiento
   */
  async getStorageInfo(): Promise<{
    quota: number;
    usage: number;
    available: number;
    percentUsed: number;
  }> {
    try {
      const estimate = await navigator.storage.estimate();
      const quota = estimate.quota || 0;
      const usage = estimate.usage || 0;
      return {
        quota,
        usage,
        available: Math.max(0, quota - usage),
        percentUsed: quota > 0 ? (usage / quota) * 100 : 0,
      };
    } catch (error) {
      logger.error(
        `${dbLogPrefix} Error obteniendo información de almacenamiento:`,
        error,
      );
      return { quota: 0, usage: 0, available: 0, percentUsed: 0 };
    }
  }

  /**
   * Limpia toda la base de datos
   */
  async clearAll(): Promise<void> {
    try {
      await Promise.all([
        this.clearSyncQueue(),
        db.analyticsVisits.clear(),
        db.analyticsPatterns.clear(),
        this.clearProductsCache(),
        this.clearClientsCache(),
      ]);
    } catch (error) {
      logger.error(`${dbLogPrefix} Error limpiando base de datos:`, error);
    }
  }
}

/**
 * Instancia singleton del wrapper
 */
export const pwaDB = new PWADBWrapper();
