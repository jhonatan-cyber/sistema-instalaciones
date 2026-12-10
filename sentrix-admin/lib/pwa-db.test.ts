import { beforeEach, describe, expect, it, vi } from "vitest";
import { db, pwaDB, type SyncItem } from "./pwa-db";

describe("pwaDB", () => {
  const syncPut = vi.fn().mockResolvedValue("sync-1");
  const syncClear = vi.fn().mockResolvedValue(undefined);
  const visitsClear = vi.fn().mockResolvedValue(undefined);
  const patternsClear = vi.fn().mockResolvedValue(undefined);
  const productsClear = vi.fn().mockResolvedValue(undefined);
  const clientsClear = vi.fn().mockResolvedValue(undefined);

  beforeEach(() => {
    vi.clearAllMocks();
    Object.assign(db, {
      syncQueue: { put: syncPut, clear: syncClear },
      analyticsVisits: { clear: visitsClear },
      analyticsPatterns: { clear: patternsClear },
      cachedProducts: { clear: productsClear },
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

  it("clears the same tables through its public API", async () => {
    await pwaDB.clearAll();

    expect(syncClear).toHaveBeenCalledOnce();
    expect(visitsClear).toHaveBeenCalledOnce();
    expect(patternsClear).toHaveBeenCalledOnce();
    expect(productsClear).toHaveBeenCalledOnce();
    expect(clientsClear).toHaveBeenCalledOnce();
  });
});
