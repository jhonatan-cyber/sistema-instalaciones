import { beforeEach, describe, expect, it, vi } from "vitest";
import { db, pwaDB, type CachedProduct, type SyncItem } from "./pwa-db";

describe("pwaDB", () => {
  const syncPut = vi.fn().mockResolvedValue("sync-1");
  const syncClear = vi.fn().mockResolvedValue(undefined);
  const visitsClear = vi.fn().mockResolvedValue(undefined);
  const patternsClear = vi.fn().mockResolvedValue(undefined);
  const productsClear = vi.fn().mockResolvedValue(undefined);
  const clientsClear = vi.fn().mockResolvedValue(undefined);
  const productsBulkPut = vi.fn().mockResolvedValue("product-1");

  beforeEach(() => {
    vi.clearAllMocks();
    Object.assign(db, {
      syncQueue: { put: syncPut, clear: syncClear },
      analyticsVisits: { clear: visitsClear },
      analyticsPatterns: { clear: patternsClear },
      cachedProducts: { bulkPut: productsBulkPut, clear: productsClear },
      cachedClients: { clear: clientsClear },
    });
  });

  it("persists sync items through the database singleton", async () => {
    const item = {
      id: "sync-1",
      type: "sale",
      data: {},
      timestamp: 1,
      retries: 0,
      maxRetries: 3,
    } satisfies SyncItem;

    await expect(pwaDB.addToSync(item)).resolves.toBe("sync-1");
    expect(syncPut).toHaveBeenCalledWith(item);
  });

  it("keeps database operations available across the wrapper hierarchy", () => {
    const methods = new Set<string>();
    let prototype = Object.getPrototypeOf(pwaDB);

    while (prototype && prototype !== Object.prototype) {
      Object.getOwnPropertyNames(prototype).forEach((method) =>
        methods.add(method),
      );
      prototype = Object.getPrototypeOf(prototype);
    }

    expect([...methods]).toEqual(
      expect.arrayContaining([
        "requestPersistentStorage",
        "addToSync",
        "getAllSyncItems",
        "deleteSyncItem",
        "clearSyncQueue",
        "addVisit",
        "getVisits",
        "deleteOldVisits",
        "updatePattern",
        "getPattern",
        "getAllPatterns",
        "deleteOldPatterns",
        "cacheProducts",
        "getCachedProducts",
        "getCachedProduct",
        "getCachedProductsByCategory",
        "markProductDirty",
        "getUnsyncedProducts",
        "clearProductsCache",
        "cacheClients",
        "getCachedClients",
        "getCachedClient",
        "markClientDirty",
        "getUnsyncedClients",
        "clearClientsCache",
        "cacheUsers",
        "getCachedUsers",
        "getCachedUser",
        "getUnsyncedUsers",
        "markUserDirty",
        "clearUsersCache",
        "cacheSales",
        "getCachedSales",
        "getCachedSale",
        "getUnsyncedSales",
        "markSaleDirty",
        "clearSalesCache",
        "cacheInstallations",
        "getCachedInstallations",
        "getCachedInstallation",
        "getUnsyncedInstallations",
        "markInstallationDirty",
        "clearInstallationsCache",
        "cacheAttendances",
        "getCachedAttendances",
        "getUnsyncedAttendances",
        "markAttendanceDirty",
        "clearAttendancesCache",
        "cacheExpenses",
        "getCachedExpenses",
        "getUnsyncedExpenses",
        "markExpenseDirty",
        "clearExpensesCache",
        "cacheCashRecords",
        "getCachedCashRecords",
        "getUnsyncedCashRecords",
        "markCashRecordDirty",
        "clearCashRecordsCache",
        "cachePayrolls",
        "getCachedPayrolls",
        "getUnsyncedPayrolls",
        "markPayrollDirty",
        "clearPayrollsCache",
        "cacheQuotations",
        "getCachedQuotations",
        "getUnsyncedQuotations",
        "markQuotationDirty",
        "clearQuotationsCache",
        "cachePurchases",
        "getCachedPurchases",
        "getUnsyncedPurchases",
        "markPurchaseDirty",
        "clearPurchasesCache",
        "getStorageInfo",
        "clearAll",
      ]),
    );
  });

  it("refreshes cached product metadata without mutating the input", async () => {
    const product: CachedProduct = {
      id: "product-1",
      name: "Product",
      sku: "SKU-1",
      price: 10,
      stock: 2,
      categoryId: "category-1",
      lastSynced: 1,
      isDirty: true,
    };
    const startedAt = Date.now();

    await expect(pwaDB.cacheProducts([product])).resolves.toBe("product-1");

    const records = productsBulkPut.mock.calls[0][0] as CachedProduct[];
    expect(records[0].lastSynced).toBeGreaterThanOrEqual(startedAt);
    expect(records[0].isDirty).toBe(false);
    expect(product.lastSynced).toBe(1);
    expect(product.isDirty).toBe(true);
  });

  it("clears the same tables through its public API", async () => {
    await pwaDB.clearAll();

    expect(syncClear).toHaveBeenCalledOnce();
    expect(visitsClear).toHaveBeenCalledOnce();
    expect(patternsClear).toHaveBeenCalledOnce();
    expect(productsClear).toHaveBeenCalledOnce();
    expect(clientsClear).toHaveBeenCalledOnce();
  });
});
