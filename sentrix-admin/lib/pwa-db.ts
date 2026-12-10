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
    if (!Array.isArray(products) || products.length === 0) {
      throw new Error(`${dbLogPrefix} products debe ser un array no vacío`);
    }

    const now = Date.now();
    const productsWithTimestamp = products.map((p) => ({
      ...p,
      lastSynced: now,
      isDirty: false,
    }));

    return db.cachedProducts.bulkPut(productsWithTimestamp);
  }

  /**
   * Obtiene todos los productos en caché
   */
  async getCachedProducts(): Promise<CachedProduct[]> {
    try {
      return await db.cachedProducts.toArray();
    } catch (error) {
      logger.error(`${dbLogPrefix} Error obteniendo productos:`, error);
      return [];
    }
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
    if (!id) throw new Error(`${dbLogPrefix} id es requerido`);
    return db.cachedProducts.update(id, { isDirty: true });
  }

  /**
   * Obtiene productos no sincronizados
   */
  async getUnsyncedProducts(): Promise<CachedProduct[]> {
    try {
      return await db.cachedProducts.filter((p) => p.isDirty).toArray();
    } catch (error) {
      logger.error(
        `${dbLogPrefix} Error obteniendo productos sin sincronizar:`,
        error,
      );
      return [];
    }
  }

  /**
   * Limpia el caché de productos
   */
  async clearProductsCache(): Promise<void> {
    await db.cachedProducts.clear();
  }

  // ========== CACHED CLIENTS ==========

  /**
   * Almacena clientes en caché
   */
  async cacheClients(clients: CachedClient[]): Promise<string> {
    if (!Array.isArray(clients) || clients.length === 0) {
      throw new Error(`${dbLogPrefix} clients debe ser un array no vacío`);
    }

    const now = Date.now();
    const clientsWithTimestamp = clients.map((c) => ({
      ...c,
      lastSynced: now,
      isDirty: false,
    }));

    return db.cachedClients.bulkPut(clientsWithTimestamp);
  }

  /**
   * Obtiene todos los clientes en caché
   */
  async getCachedClients(): Promise<CachedClient[]> {
    try {
      return await db.cachedClients.toArray();
    } catch (error) {
      logger.error(`${dbLogPrefix} Error obteniendo clientes:`, error);
      return [];
    }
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
    if (!id) throw new Error(`${dbLogPrefix} id es requerido`);
    return db.cachedClients.update(id, { isDirty: true });
  }

  /**
   * Obtiene clientes no sincronizados
   */
  async getUnsyncedClients(): Promise<CachedClient[]> {
    try {
      return await db.cachedClients.filter((c) => c.isDirty).toArray();
    } catch (error) {
      logger.error(
        `${dbLogPrefix} Error obteniendo clientes sin sincronizar:`,
        error,
      );
      return [];
    }
  }

  /**
   * Limpia el caché de clientes
   */
  async clearClientsCache(): Promise<void> {
    await db.cachedClients.clear();
  }

  // ========== CACHED USERS ==========

  /**
   * Almacena usuarios en caché
   */
  async cacheUsers(users: CachedUser[]): Promise<string> {
    if (!Array.isArray(users) || users.length === 0) {
      throw new Error(`${dbLogPrefix} users debe ser un array no vacío`);
    }

    const now = Date.now();
    const usersWithTimestamp = users.map((u) => ({
      ...u,
      lastSynced: now,
      isDirty: false,
    }));

    return db.cachedUsers.bulkPut(usersWithTimestamp);
  }

  /**
   * Obtiene todos los usuarios en caché
   */
  async getCachedUsers(): Promise<CachedUser[]> {
    try {
      return await db.cachedUsers.toArray();
    } catch (error) {
      logger.error(`${dbLogPrefix} Error obteniendo usuarios:`, error);
      return [];
    }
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
    try {
      return await db.cachedUsers.filter((u) => u.isDirty).toArray();
    } catch (error) {
      logger.error(
        `${dbLogPrefix} Error obteniendo usuarios sin sincronizar:`,
        error,
      );
      return [];
    }
  }

  /**
   * Marca un usuario como modificado
   */
  async markUserDirty(id: string): Promise<number> {
    if (!id) throw new Error(`${dbLogPrefix} id es requerido`);
    return db.cachedUsers.update(id, { isDirty: true });
  }

  /**
   * Limpia el caché de usuarios
   */
  async clearUsersCache(): Promise<void> {
    await db.cachedUsers.clear();
  }

  // ========== CACHED SALES ==========

  /**
   * Almacena ventas en caché
   */
  async cacheSales(sales: CachedSale[]): Promise<string> {
    if (!Array.isArray(sales) || sales.length === 0) {
      throw new Error(`${dbLogPrefix} sales debe ser un array no vacío`);
    }

    const now = Date.now();
    const salesWithTimestamp = sales.map((s) => ({
      ...s,
      lastSynced: now,
      isDirty: false,
    }));

    return db.cachedSales.bulkPut(salesWithTimestamp);
  }

  /**
   * Obtiene todas las ventas en caché
   */
  async getCachedSales(): Promise<CachedSale[]> {
    try {
      return await db.cachedSales.toArray();
    } catch (error) {
      logger.error(`${dbLogPrefix} Error obteniendo ventas:`, error);
      return [];
    }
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
    try {
      return await db.cachedSales.filter((s) => s.isDirty).toArray();
    } catch (error) {
      logger.error(
        `${dbLogPrefix} Error obteniendo ventas sin sincronizar:`,
        error,
      );
      return [];
    }
  }

  /**
   * Marca una venta como modificada
   */
  async markSaleDirty(id: string): Promise<number> {
    if (!id) throw new Error(`${dbLogPrefix} id es requerido`);
    return db.cachedSales.update(id, { isDirty: true });
  }

  /**
   * Limpia el caché de ventas
   */
  async clearSalesCache(): Promise<void> {
    await db.cachedSales.clear();
  }

  // ========== CACHED INSTALLATIONS ==========

  /**
   * Almacena instalaciones en caché
   */
  async cacheInstallations(
    installations: CachedInstallation[],
  ): Promise<string> {
    if (!Array.isArray(installations) || installations.length === 0) {
      throw new Error(
        `${dbLogPrefix} installations debe ser un array no vacío`,
      );
    }

    const now = Date.now();
    const installationsWithTimestamp = installations.map((i) => ({
      ...i,
      lastSynced: now,
      isDirty: false,
    }));

    return db.cachedInstallations.bulkPut(installationsWithTimestamp);
  }

  /**
   * Obtiene todas las instalaciones en caché
   */
  async getCachedInstallations(): Promise<CachedInstallation[]> {
    try {
      return await db.cachedInstallations.toArray();
    } catch (error) {
      logger.error(`${dbLogPrefix} Error obteniendo instalaciones:`, error);
      return [];
    }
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
    try {
      return await db.cachedInstallations.filter((i) => i.isDirty).toArray();
    } catch (error) {
      logger.error(
        `${dbLogPrefix} Error obteniendo instalaciones sin sincronizar:`,
        error,
      );
      return [];
    }
  }

  /**
   * Marca una instalación como modificada
   */
  async markInstallationDirty(id: string): Promise<number> {
    if (!id) throw new Error(`${dbLogPrefix} id es requerido`);
    return db.cachedInstallations.update(id, { isDirty: true });
  }

  /**
   * Limpia el caché de instalaciones
   */
  async clearInstallationsCache(): Promise<void> {
    await db.cachedInstallations.clear();
  }

  // ========== CACHED ATTENDANCES ==========

  /**
   * Almacena asistencias en caché
   */
  async cacheAttendances(attendances: CachedAttendance[]): Promise<string> {
    if (!Array.isArray(attendances) || attendances.length === 0) {
      throw new Error(`${dbLogPrefix} attendances debe ser un array no vacío`);
    }

    const now = Date.now();
    const attendancesWithTimestamp = attendances.map((a) => ({
      ...a,
      lastSynced: now,
      isDirty: false,
    }));

    return db.cachedAttendances.bulkPut(attendancesWithTimestamp);
  }

  /**
   * Obtiene todas las asistencias en caché
   */
  async getCachedAttendances(): Promise<CachedAttendance[]> {
    try {
      return await db.cachedAttendances.toArray();
    } catch (error) {
      logger.error(`${dbLogPrefix} Error obteniendo asistencias:`, error);
      return [];
    }
  }

  /**
   * Obtiene asistencias no sincronizadas
   */
  async getUnsyncedAttendances(): Promise<CachedAttendance[]> {
    try {
      return await db.cachedAttendances.filter((a) => a.isDirty).toArray();
    } catch (error) {
      logger.error(
        `${dbLogPrefix} Error obteniendo asistencias sin sincronizar:`,
        error,
      );
      return [];
    }
  }

  /**
   * Marca una asistencia como modificada
   */
  async markAttendanceDirty(id: string): Promise<number> {
    if (!id) throw new Error(`${dbLogPrefix} id es requerido`);
    return db.cachedAttendances.update(id, { isDirty: true });
  }

  /**
   * Limpia el caché de asistencias
   */
  async clearAttendancesCache(): Promise<void> {
    await db.cachedAttendances.clear();
  }

  // ========== CACHED EXPENSES ==========

  /**
   * Almacena gastos en caché
   */
  async cacheExpenses(expenses: CachedExpense[]): Promise<string> {
    if (!Array.isArray(expenses) || expenses.length === 0) {
      throw new Error(`${dbLogPrefix} expenses debe ser un array no vacío`);
    }

    const now = Date.now();
    const expensesWithTimestamp = expenses.map((e) => ({
      ...e,
      lastSynced: now,
      isDirty: false,
    }));

    return db.cachedExpenses.bulkPut(expensesWithTimestamp);
  }

  /**
   * Obtiene todos los gastos en caché
   */
  async getCachedExpenses(): Promise<CachedExpense[]> {
    try {
      return await db.cachedExpenses.toArray();
    } catch (error) {
      logger.error(`${dbLogPrefix} Error obteniendo gastos:`, error);
      return [];
    }
  }

  /**
   * Obtiene gastos no sincronizados
   */
  async getUnsyncedExpenses(): Promise<CachedExpense[]> {
    try {
      return await db.cachedExpenses.filter((e) => e.isDirty).toArray();
    } catch (error) {
      logger.error(
        `${dbLogPrefix} Error obteniendo gastos sin sincronizar:`,
        error,
      );
      return [];
    }
  }

  /**
   * Marca un gasto como modificado
   */
  async markExpenseDirty(id: string): Promise<number> {
    if (!id) throw new Error(`${dbLogPrefix} id es requerido`);
    return db.cachedExpenses.update(id, { isDirty: true });
  }

  /**
   * Limpia el caché de gastos
   */
  async clearExpensesCache(): Promise<void> {
    await db.cachedExpenses.clear();
  }

  // ========== CACHED CASH RECORDS ==========

  /**
   * Almacena registros de caja en caché
   */
  async cacheCashRecords(cashRecords: CachedCashRecord[]): Promise<string> {
    if (!Array.isArray(cashRecords) || cashRecords.length === 0) {
      throw new Error(`${dbLogPrefix} cashRecords debe ser un array no vacío`);
    }

    const now = Date.now();
    const cashRecordsWithTimestamp = cashRecords.map((cr) => ({
      ...cr,
      lastSynced: now,
      isDirty: false,
    }));

    return db.cachedCashRecords.bulkPut(cashRecordsWithTimestamp);
  }

  /**
   * Obtiene todos los registros de caja en caché
   */
  async getCachedCashRecords(): Promise<CachedCashRecord[]> {
    try {
      return await db.cachedCashRecords.toArray();
    } catch (error) {
      logger.error(`${dbLogPrefix} Error obteniendo registros de caja:`, error);
      return [];
    }
  }

  /**
   * Obtiene registros de caja no sincronizados
   */
  async getUnsyncedCashRecords(): Promise<CachedCashRecord[]> {
    try {
      return await db.cachedCashRecords.filter((cr) => cr.isDirty).toArray();
    } catch (error) {
      logger.error(
        `${dbLogPrefix} Error obteniendo registros de caja sin sincronizar:`,
        error,
      );
      return [];
    }
  }

  /**
   * Marca un registro de caja como modificado
   */
  async markCashRecordDirty(id: string): Promise<number> {
    if (!id) throw new Error(`${dbLogPrefix} id es requerido`);
    return db.cachedCashRecords.update(id, { isDirty: true });
  }

  /**
   * Limpia el caché de registros de caja
   */
  async clearCashRecordsCache(): Promise<void> {
    await db.cachedCashRecords.clear();
  }

  // ========== CACHED PAYROLLS ==========

  /**
   * Almacena nóminas en caché
   */
  async cachePayrolls(payrolls: CachedPayroll[]): Promise<string> {
    if (!Array.isArray(payrolls) || payrolls.length === 0) {
      throw new Error(`${dbLogPrefix} payrolls debe ser un array no vacío`);
    }

    const now = Date.now();
    const payrollsWithTimestamp = payrolls.map((p) => ({
      ...p,
      lastSynced: now,
      isDirty: false,
    }));

    return db.cachedPayrolls.bulkPut(payrollsWithTimestamp);
  }

  /**
   * Obtiene todas las nóminas en caché
   */
  async getCachedPayrolls(): Promise<CachedPayroll[]> {
    try {
      return await db.cachedPayrolls.toArray();
    } catch (error) {
      logger.error(`${dbLogPrefix} Error obteniendo nóminas:`, error);
      return [];
    }
  }

  /**
   * Obtiene nóminas no sincronizadas
   */
  async getUnsyncedPayrolls(): Promise<CachedPayroll[]> {
    try {
      return await db.cachedPayrolls.filter((p) => p.isDirty).toArray();
    } catch (error) {
      logger.error(
        `${dbLogPrefix} Error obteniendo nóminas sin sincronizar:`,
        error,
      );
      return [];
    }
  }

  /**
   * Marca una nómina como modificada
   */
  async markPayrollDirty(id: string): Promise<number> {
    if (!id) throw new Error(`${dbLogPrefix} id es requerido`);
    return db.cachedPayrolls.update(id, { isDirty: true });
  }

  /**
   * Limpia el caché de nóminas
   */
  async clearPayrollsCache(): Promise<void> {
    await db.cachedPayrolls.clear();
  }

  // ========== CACHED QUOTATIONS ==========

  /**
   * Almacena cotizaciones en caché
   */
  async cacheQuotations(quotations: CachedQuotation[]): Promise<string> {
    if (!Array.isArray(quotations) || quotations.length === 0) {
      throw new Error(`${dbLogPrefix} quotations debe ser un array no vacío`);
    }

    const now = Date.now();
    const quotationsWithTimestamp = quotations.map((q) => ({
      ...q,
      lastSynced: now,
      isDirty: false,
    }));

    return db.cachedQuotations.bulkPut(quotationsWithTimestamp);
  }

  /**
   * Obtiene todas las cotizaciones en caché
   */
  async getCachedQuotations(): Promise<CachedQuotation[]> {
    try {
      return await db.cachedQuotations.toArray();
    } catch (error) {
      logger.error(`${dbLogPrefix} Error obteniendo cotizaciones:`, error);
      return [];
    }
  }

  /**
   * Obtiene cotizaciones no sincronizadas
   */
  async getUnsyncedQuotations(): Promise<CachedQuotation[]> {
    try {
      return await db.cachedQuotations.filter((q) => q.isDirty).toArray();
    } catch (error) {
      logger.error(
        `${dbLogPrefix} Error obteniendo cotizaciones sin sincronizar:`,
        error,
      );
      return [];
    }
  }

  /**
   * Marca una cotización como modificada
   */
  async markQuotationDirty(id: string): Promise<number> {
    if (!id) throw new Error(`${dbLogPrefix} id es requerido`);
    return db.cachedQuotations.update(id, { isDirty: true });
  }

  /**
   * Limpia el caché de cotizaciones
   */
  async clearQuotationsCache(): Promise<void> {
    await db.cachedQuotations.clear();
  }

  // ========== CACHED PURCHASES ==========

  /**
   * Almacena compras en caché
   */
  async cachePurchases(purchases: CachedPurchase[]): Promise<string> {
    if (!Array.isArray(purchases) || purchases.length === 0) {
      throw new Error(`${dbLogPrefix} purchases debe ser un array no vacío`);
    }

    const now = Date.now();
    const purchasesWithTimestamp = purchases.map((pu) => ({
      ...pu,
      lastSynced: now,
      isDirty: false,
    }));

    return db.cachedPurchases.bulkPut(purchasesWithTimestamp);
  }

  /**
   * Obtiene todas las compras en caché
   */
  async getCachedPurchases(): Promise<CachedPurchase[]> {
    try {
      return await db.cachedPurchases.toArray();
    } catch (error) {
      logger.error(`${dbLogPrefix} Error obteniendo compras:`, error);
      return [];
    }
  }

  /**
   * Obtiene compras no sincronizadas
   */
  async getUnsyncedPurchases(): Promise<CachedPurchase[]> {
    try {
      return await db.cachedPurchases.filter((pu) => pu.isDirty).toArray();
    } catch (error) {
      logger.error(
        `${dbLogPrefix} Error obteniendo compras sin sincronizar:`,
        error,
      );
      return [];
    }
  }

  /**
   * Marca una compra como modificada
   */
  async markPurchaseDirty(id: string): Promise<number> {
    if (!id) throw new Error(`${dbLogPrefix} id es requerido`);
    return db.cachedPurchases.update(id, { isDirty: true });
  }

  /**
   * Limpia el caché de compras
   */
  async clearPurchasesCache(): Promise<void> {
    await db.cachedPurchases.clear();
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
