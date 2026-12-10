import { logger } from "@/lib/server/logger";
import Dexie, { Table } from "dexie";
import type {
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
  SyncItem,
  UsagePattern,
} from "./pwa-db-types";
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

const dbLogPrefix = "💾 [DB]";
const DB_VERSION = 3;
const DB_NAME = "somme-pwa-db";

class SommeDexie extends Dexie {
  syncQueue!: Table<SyncItem>;
  analyticsVisits!: Table<PageVisit>;
  analyticsPatterns!: Table<UsagePattern>;
  cachedProducts!: Table<CachedProduct>;
  cachedClients!: Table<CachedClient>;
  cachedUsers!: Table<CachedUser>;
  cachedSales!: Table<CachedSale>;
  cachedInstallations!: Table<CachedInstallation>;
  cachedAttendances!: Table<CachedAttendance>;
  cachedExpenses!: Table<CachedExpense>;
  cachedCashRecords!: Table<CachedCashRecord>;
  cachedPayrolls!: Table<CachedPayroll>;
  cachedQuotations!: Table<CachedQuotation>;
  cachedPurchases!: Table<CachedPurchase>;

  constructor() {
    super(DB_NAME);
    // Versión 3: Agregar caché de modelos principales para offline
    this.version(DB_VERSION).stores({
      syncQueue: "id, timestamp, type",
      analyticsVisits: "id, timestamp",
      analyticsPatterns: "path, lastVisit, priority",
      cachedProducts: "id, sku, lastSynced, isDirty",
      cachedClients: "id, lastSynced, isDirty",
      cachedUsers: "id, email, lastSynced, isDirty",
      cachedSales: "id, createdAt, status, isDirty",
      cachedInstallations: "id, scheduledAt, status, isDirty",
      cachedAttendances: "id, userId, date, isDirty",
      cachedExpenses: "id, date, category, isDirty",
      cachedCashRecords: "id, date, status, isDirty",
      cachedPayrolls: "id, userId, periodStart, isDirty",
      cachedQuotations: "id, date, status, isDirty",
      cachedPurchases: "id, date, status, isDirty",
    });
  }
}

/**
 * Instancia singleton de la base de datos
 */
export const db = new SommeDexie();

/**
 * Wrapper de utilidades para PWA Database
 */
class PWADBWrapper {
  private async cacheRecords<
    T extends { lastSynced: number; isDirty: boolean },
  >(table: Table<T>, records: T[], collectionName: string): Promise<string> {
    if (!Array.isArray(records) || records.length === 0) {
      throw new Error(
        `${dbLogPrefix} ${collectionName} debe ser un array no vacío`,
      );
    }

    const now = Date.now();
    return (await table.bulkPut(
      records.map((record) => ({
        ...record,
        lastSynced: now,
        isDirty: false,
      })),
    )) as string;
  }

  private async getCachedRecords<T>(
    table: Table<T>,
    entityName: string,
  ): Promise<T[]> {
    try {
      return await table.toArray();
    } catch (error) {
      logger.error(`${dbLogPrefix} Error obteniendo ${entityName}:`, error);
      return [];
    }
  }

  private async getUnsyncedRecords<T extends { isDirty: boolean }>(
    table: Table<T>,
    entityName: string,
  ): Promise<T[]> {
    try {
      return await table.filter((record) => record.isDirty).toArray();
    } catch (error) {
      logger.error(
        `${dbLogPrefix} Error obteniendo ${entityName} sin sincronizar:`,
        error,
      );
      return [];
    }
  }

  private async markRecordDirty<T extends { isDirty: boolean }>(
    table: Table<T>,
    id: string,
  ): Promise<number> {
    if (!id) throw new Error(`${dbLogPrefix} id es requerido`);
    return table.update(id, (record) => {
      record.isDirty = true;
    });
  }

  private async clearCache<T>(table: Table<T>): Promise<void> {
    await table.clear();
  }

  /**
   * Solicita almacenamiento persistente al navegador
   */
  async requestPersistentStorage(): Promise<{
    persisted: boolean;
    quota: StorageEstimate;
  }> {
    if (
      typeof navigator === "undefined" ||
      !navigator.storage ||
      !navigator.storage.persist
    ) {
      return { persisted: false, quota: {} };
    }

    try {
      const isPersisted = await navigator.storage.persisted();

      if (!isPersisted) {
        await navigator.storage.persist();
      }

      const quota = await navigator.storage.estimate();
      return {
        persisted: await navigator.storage.persisted(),
        quota,
      };
    } catch (error) {
      logger.error(`${dbLogPrefix} Error solicitando persistencia:`, error);
      return { persisted: false, quota: {} };
    }
  }

  // ========== SYNC QUEUE ==========

  /**
   * Agrega un item a la cola de sincronización
   */
  async addToSync(item: SyncItem): Promise<string> {
    if (!item?.id) throw new Error(`${dbLogPrefix} SyncItem debe tener id`);
    return db.syncQueue.put(item);
  }

  /**
   * Obtiene todos los items pendientes de sincronización
   */
  async getAllSyncItems(): Promise<SyncItem[]> {
    try {
      return await db.syncQueue.toArray();
    } catch (error) {
      logger.error(`${dbLogPrefix} Error obteniendo sync items:`, error);
      return [];
    }
  }

  /**
   * Elimina un item de la cola de sincronización
   */
  async deleteSyncItem(id: string): Promise<void> {
    if (!id) throw new Error(`${dbLogPrefix} id es requerido`);
    return db.syncQueue.delete(id);
  }

  /**
   * Limpia toda la cola de sincronización
   */
  async clearSyncQueue(): Promise<void> {
    await db.syncQueue.clear();
  }

  // ========== ANALYTICS VISITS ==========

  /**
   * Registra una visita a una página
   */
  async addVisit(visit: PageVisit): Promise<string> {
    if (!visit?.id) throw new Error(`${dbLogPrefix} PageVisit debe tener id`);
    return db.analyticsVisits.put(visit);
  }

  /**
   * Obtiene las visitas más recientes
   */
  async getVisits(limit: number = 1000): Promise<PageVisit[]> {
    try {
      return await db.analyticsVisits
        .orderBy("timestamp")
        .reverse()
        .limit(Math.max(1, limit))
        .toArray();
    } catch (error) {
      logger.error(`${dbLogPrefix} Error obteniendo visitas:`, error);
      return [];
    }
  }

  /**
   * Elimina visitas anteriores a un timestamp
   */
  async deleteOldVisits(timestampThreshold: number): Promise<number> {
    if (timestampThreshold <= 0) {
      throw new Error(`${dbLogPrefix} timestampThreshold debe ser positivo`);
    }
    return db.analyticsVisits
      .where("timestamp")
      .below(timestampThreshold)
      .delete();
  }

  // ========== ANALYTICS PATTERNS ==========

  /**
   * Actualiza un patrón de uso
   */
  async updatePattern(pattern: UsagePattern): Promise<string> {
    if (!pattern?.path)
      throw new Error(`${dbLogPrefix} UsagePattern debe tener path`);
    return db.analyticsPatterns.put(pattern);
  }

  /**
   * Obtiene el patrón de una ruta específica
   */
  async getPattern(path: string): Promise<UsagePattern | undefined> {
    if (!path) throw new Error(`${dbLogPrefix} path es requerido`);
    return db.analyticsPatterns.get(path);
  }

  /**
   * Obtiene todos los patrones registrados
   */
  async getAllPatterns(): Promise<UsagePattern[]> {
    try {
      return await db.analyticsPatterns.toArray();
    } catch (error) {
      logger.error(`${dbLogPrefix} Error obteniendo patrones:`, error);
      return [];
    }
  }

  /**
   * Elimina patrones anteriores a un timestamp
   */
  async deleteOldPatterns(timestampThreshold: number): Promise<number> {
    if (timestampThreshold <= 0) {
      throw new Error(`${dbLogPrefix} timestampThreshold debe ser positivo`);
    }
    return db.analyticsPatterns
      .where("lastVisit")
      .below(timestampThreshold)
      .delete();
  }

  // ========== CACHED PRODUCTS ==========

  /**
   * Almacena productos en caché
   */
  async cacheProducts(products: CachedProduct[]): Promise<string> {
    return this.cacheRecords(db.cachedProducts, products, "products");
  }

  /**
   * Obtiene todos los productos en caché
   */
  async getCachedProducts(): Promise<CachedProduct[]> {
    return this.getCachedRecords(db.cachedProducts, "productos");
  }

  /**
   * Obtiene un producto específico del caché
   */
  async getCachedProduct(id: string): Promise<CachedProduct | undefined> {
    if (!id) throw new Error(`${dbLogPrefix} id es requerido`);
    return db.cachedProducts.get(id);
  }

  /**
   * Obtiene productos de una categoría
   */
  async getCachedProductsByCategory(
    categoryId: string,
  ): Promise<CachedProduct[]> {
    if (!categoryId) throw new Error(`${dbLogPrefix} categoryId es requerido`);
    try {
      return await db.cachedProducts
        .where("categoryId")
        .equals(categoryId)
        .toArray();
    } catch (error) {
      logger.error(
        `${dbLogPrefix} Error obteniendo productos por categoría:`,
        error,
      );
      return [];
    }
  }

  /**
   * Marca un producto como modificado
   */
  async markProductDirty(id: string): Promise<number> {
    return this.markRecordDirty(db.cachedProducts, id);
  }

  /**
   * Obtiene productos no sincronizados
   */
  async getUnsyncedProducts(): Promise<CachedProduct[]> {
    return this.getUnsyncedRecords(db.cachedProducts, "productos");
  }

  /**
   * Limpia el caché de productos
   */
  async clearProductsCache(): Promise<void> {
    await this.clearCache(db.cachedProducts);
  }

  // ========== CACHED CLIENTS ==========

  /**
   * Almacena clientes en caché
   */
  async cacheClients(clients: CachedClient[]): Promise<string> {
    return this.cacheRecords(db.cachedClients, clients, "clients");
  }

  /**
   * Obtiene todos los clientes en caché
   */
  async getCachedClients(): Promise<CachedClient[]> {
    return this.getCachedRecords(db.cachedClients, "clientes");
  }

  /**
   * Obtiene un cliente específico del caché
   */
  async getCachedClient(id: string): Promise<CachedClient | undefined> {
    if (!id) throw new Error(`${dbLogPrefix} id es requerido`);
    return db.cachedClients.get(id);
  }

  /**
   * Marca un cliente como modificado
   */
  async markClientDirty(id: string): Promise<number> {
    return this.markRecordDirty(db.cachedClients, id);
  }

  /**
   * Obtiene clientes no sincronizados
   */
  async getUnsyncedClients(): Promise<CachedClient[]> {
    return this.getUnsyncedRecords(db.cachedClients, "clientes");
  }

  /**
   * Limpia el caché de clientes
   */
  async clearClientsCache(): Promise<void> {
    await this.clearCache(db.cachedClients);
  }

  // ========== CACHED USERS ==========

  /**
   * Almacena usuarios en caché
   */
  async cacheUsers(users: CachedUser[]): Promise<string> {
    return this.cacheRecords(db.cachedUsers, users, "users");
  }

  /**
   * Obtiene todos los usuarios en caché
   */
  async getCachedUsers(): Promise<CachedUser[]> {
    return this.getCachedRecords(db.cachedUsers, "usuarios");
  }

  /**
   * Obtiene un usuario específico del caché
   */
  async getCachedUser(id: string): Promise<CachedUser | undefined> {
    if (!id) throw new Error(`${dbLogPrefix} id es requerido`);
    return db.cachedUsers.get(id);
  }

  /**
   * Obtiene usuarios no sincronizados
   */
  async getUnsyncedUsers(): Promise<CachedUser[]> {
    return this.getUnsyncedRecords(db.cachedUsers, "usuarios");
  }

  /**
   * Marca un usuario como modificado
   */
  async markUserDirty(id: string): Promise<number> {
    return this.markRecordDirty(db.cachedUsers, id);
  }

  /**
   * Limpia el caché de usuarios
   */
  async clearUsersCache(): Promise<void> {
    await this.clearCache(db.cachedUsers);
  }

  // ========== CACHED SALES ==========

  /**
   * Almacena ventas en caché
   */
  async cacheSales(sales: CachedSale[]): Promise<string> {
    return this.cacheRecords(db.cachedSales, sales, "sales");
  }

  /**
   * Obtiene todas las ventas en caché
   */
  async getCachedSales(): Promise<CachedSale[]> {
    return this.getCachedRecords(db.cachedSales, "ventas");
  }

  /**
   * Obtiene una venta específica del caché
   */
  async getCachedSale(id: string): Promise<CachedSale | undefined> {
    if (!id) throw new Error(`${dbLogPrefix} id es requerido`);
    return db.cachedSales.get(id);
  }

  /**
   * Obtiene ventas no sincronizadas
   */
  async getUnsyncedSales(): Promise<CachedSale[]> {
    return this.getUnsyncedRecords(db.cachedSales, "ventas");
  }

  /**
   * Marca una venta como modificada
   */
  async markSaleDirty(id: string): Promise<number> {
    return this.markRecordDirty(db.cachedSales, id);
  }

  /**
   * Limpia el caché de ventas
   */
  async clearSalesCache(): Promise<void> {
    await this.clearCache(db.cachedSales);
  }

  // ========== CACHED INSTALLATIONS ==========

  /**
   * Almacena instalaciones en caché
   */
  async cacheInstallations(
    installations: CachedInstallation[],
  ): Promise<string> {
    return this.cacheRecords(
      db.cachedInstallations,
      installations,
      "installations",
    );
  }

  /**
   * Obtiene todas las instalaciones en caché
   */
  async getCachedInstallations(): Promise<CachedInstallation[]> {
    return this.getCachedRecords(db.cachedInstallations, "instalaciones");
  }

  /**
   * Obtiene una instalación específica del caché
   */
  async getCachedInstallation(
    id: string,
  ): Promise<CachedInstallation | undefined> {
    if (!id) throw new Error(`${dbLogPrefix} id es requerido`);
    return db.cachedInstallations.get(id);
  }

  /**
   * Obtiene instalaciones no sincronizadas
   */
  async getUnsyncedInstallations(): Promise<CachedInstallation[]> {
    return this.getUnsyncedRecords(db.cachedInstallations, "instalaciones");
  }

  /**
   * Marca una instalación como modificada
   */
  async markInstallationDirty(id: string): Promise<number> {
    return this.markRecordDirty(db.cachedInstallations, id);
  }

  /**
   * Limpia el caché de instalaciones
   */
  async clearInstallationsCache(): Promise<void> {
    await this.clearCache(db.cachedInstallations);
  }

  // ========== CACHED ATTENDANCES ==========

  /**
   * Almacena asistencias en caché
   */
  async cacheAttendances(attendances: CachedAttendance[]): Promise<string> {
    return this.cacheRecords(db.cachedAttendances, attendances, "attendances");
  }

  /**
   * Obtiene todas las asistencias en caché
   */
  async getCachedAttendances(): Promise<CachedAttendance[]> {
    return this.getCachedRecords(db.cachedAttendances, "asistencias");
  }

  /**
   * Obtiene asistencias no sincronizadas
   */
  async getUnsyncedAttendances(): Promise<CachedAttendance[]> {
    return this.getUnsyncedRecords(db.cachedAttendances, "asistencias");
  }

  /**
   * Marca una asistencia como modificada
   */
  async markAttendanceDirty(id: string): Promise<number> {
    return this.markRecordDirty(db.cachedAttendances, id);
  }

  /**
   * Limpia el caché de asistencias
   */
  async clearAttendancesCache(): Promise<void> {
    await this.clearCache(db.cachedAttendances);
  }

  // ========== CACHED EXPENSES ==========

  /**
   * Almacena gastos en caché
   */
  async cacheExpenses(expenses: CachedExpense[]): Promise<string> {
    return this.cacheRecords(db.cachedExpenses, expenses, "expenses");
  }

  /**
   * Obtiene todos los gastos en caché
   */
  async getCachedExpenses(): Promise<CachedExpense[]> {
    return this.getCachedRecords(db.cachedExpenses, "gastos");
  }

  /**
   * Obtiene gastos no sincronizados
   */
  async getUnsyncedExpenses(): Promise<CachedExpense[]> {
    return this.getUnsyncedRecords(db.cachedExpenses, "gastos");
  }

  /**
   * Marca un gasto como modificado
   */
  async markExpenseDirty(id: string): Promise<number> {
    return this.markRecordDirty(db.cachedExpenses, id);
  }

  /**
   * Limpia el caché de gastos
   */
  async clearExpensesCache(): Promise<void> {
    await this.clearCache(db.cachedExpenses);
  }

  // ========== CACHED CASH RECORDS ==========

  /**
   * Almacena registros de caja en caché
   */
  async cacheCashRecords(cashRecords: CachedCashRecord[]): Promise<string> {
    return this.cacheRecords(db.cachedCashRecords, cashRecords, "cashRecords");
  }

  /**
   * Obtiene todos los registros de caja en caché
   */
  async getCachedCashRecords(): Promise<CachedCashRecord[]> {
    return this.getCachedRecords(db.cachedCashRecords, "registros de caja");
  }

  /**
   * Obtiene registros de caja no sincronizados
   */
  async getUnsyncedCashRecords(): Promise<CachedCashRecord[]> {
    return this.getUnsyncedRecords(db.cachedCashRecords, "registros de caja");
  }

  /**
   * Marca un registro de caja como modificado
   */
  async markCashRecordDirty(id: string): Promise<number> {
    return this.markRecordDirty(db.cachedCashRecords, id);
  }

  /**
   * Limpia el caché de registros de caja
   */
  async clearCashRecordsCache(): Promise<void> {
    await this.clearCache(db.cachedCashRecords);
  }

  // ========== CACHED PAYROLLS ==========

  /**
   * Almacena nóminas en caché
   */
  async cachePayrolls(payrolls: CachedPayroll[]): Promise<string> {
    return this.cacheRecords(db.cachedPayrolls, payrolls, "payrolls");
  }

  /**
   * Obtiene todas las nóminas en caché
   */
  async getCachedPayrolls(): Promise<CachedPayroll[]> {
    return this.getCachedRecords(db.cachedPayrolls, "nóminas");
  }

  /**
   * Obtiene nóminas no sincronizadas
   */
  async getUnsyncedPayrolls(): Promise<CachedPayroll[]> {
    return this.getUnsyncedRecords(db.cachedPayrolls, "nóminas");
  }

  /**
   * Marca una nómina como modificada
   */
  async markPayrollDirty(id: string): Promise<number> {
    return this.markRecordDirty(db.cachedPayrolls, id);
  }

  /**
   * Limpia el caché de nóminas
   */
  async clearPayrollsCache(): Promise<void> {
    await this.clearCache(db.cachedPayrolls);
  }

  // ========== CACHED QUOTATIONS ==========

  /**
   * Almacena cotizaciones en caché
   */
  async cacheQuotations(quotations: CachedQuotation[]): Promise<string> {
    return this.cacheRecords(db.cachedQuotations, quotations, "quotations");
  }

  /**
   * Obtiene todas las cotizaciones en caché
   */
  async getCachedQuotations(): Promise<CachedQuotation[]> {
    return this.getCachedRecords(db.cachedQuotations, "cotizaciones");
  }

  /**
   * Obtiene cotizaciones no sincronizadas
   */
  async getUnsyncedQuotations(): Promise<CachedQuotation[]> {
    return this.getUnsyncedRecords(db.cachedQuotations, "cotizaciones");
  }

  /**
   * Marca una cotización como modificada
   */
  async markQuotationDirty(id: string): Promise<number> {
    return this.markRecordDirty(db.cachedQuotations, id);
  }

  /**
   * Limpia el caché de cotizaciones
   */
  async clearQuotationsCache(): Promise<void> {
    await this.clearCache(db.cachedQuotations);
  }

  // ========== CACHED PURCHASES ==========

  /**
   * Almacena compras en caché
   */
  async cachePurchases(purchases: CachedPurchase[]): Promise<string> {
    return this.cacheRecords(db.cachedPurchases, purchases, "purchases");
  }

  /**
   * Obtiene todas las compras en caché
   */
  async getCachedPurchases(): Promise<CachedPurchase[]> {
    return this.getCachedRecords(db.cachedPurchases, "compras");
  }

  /**
   * Obtiene compras no sincronizadas
   */
  async getUnsyncedPurchases(): Promise<CachedPurchase[]> {
    return this.getUnsyncedRecords(db.cachedPurchases, "compras");
  }

  /**
   * Marca una compra como modificada
   */
  async markPurchaseDirty(id: string): Promise<number> {
    return this.markRecordDirty(db.cachedPurchases, id);
  }

  /**
   * Limpia el caché de compras
   */
  async clearPurchasesCache(): Promise<void> {
    await this.clearCache(db.cachedPurchases);
  }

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
