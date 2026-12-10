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
