import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import PWABackgroundSync from "./pwa-background-sync";
import type { SyncItem } from "./pwa-db";

const mocks = vi.hoisted(() => ({
  addToSync: vi.fn(),
  deleteSyncItem: vi.fn(),
  getAllSyncItems: vi.fn(),
  reportOperationalEvent: vi.fn(),
}));

vi.mock("./pwa-db", () => ({
  pwaDB: {
    addToSync: mocks.addToSync,
    deleteSyncItem: mocks.deleteSyncItem,
    getAllSyncItems: mocks.getAllSyncItems,
  },
}));
vi.mock("./pwa-compression", () => ({ getPWACompression: vi.fn() }));
vi.mock("@/lib/server/logger", () => ({
  logger: { debug: vi.fn(), error: vi.fn(), warn: vi.fn() },
}));
vi.mock("@/lib/operational-events", () => ({
  reportOperationalEvent: mocks.reportOperationalEvent,
}));

describe("PWABackgroundSync", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal("window", undefined);
    vi.stubGlobal("navigator", { onLine: false });
    mocks.addToSync.mockResolvedValue(undefined);
    mocks.deleteSyncItem.mockResolvedValue(undefined);
    mocks.getAllSyncItems.mockResolvedValue([]);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it("persists offline work and reports queue statistics", async () => {
    const sync = new PWABackgroundSync();
    const id = await sync.addToSync("sale", {
      clientId: "client-1",
      total: 100,
    } as SyncItem["data"]);

    expect(id).toMatch(/^sale-/);
    expect(mocks.addToSync).toHaveBeenCalledWith(
      expect.objectContaining({ id, type: "sale", retries: 0, maxRetries: 3 }),
    );
    expect(sync.getSyncStats()).toMatchObject({
      pendingItems: 1,
      itemsByType: { sale: 1 },
      oldestItem: { id, type: "sale" },
    });
  });

  it("persists retry state when a sync endpoint fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue({
          ok: false,
          status: 503,
          statusText: "Unavailable",
        }),
    );
    const sync = new PWABackgroundSync();
    const id = await sync.addToSync("sale", {
      clientId: "client-1",
      total: 100,
    } as SyncItem["data"]);

    await sync.forceSync();

    expect(mocks.addToSync).toHaveBeenCalledTimes(2);
    expect(mocks.addToSync).toHaveBeenLastCalledWith(
      expect.objectContaining({ id, retries: 1, maxRetries: 3 }),
    );
    expect(sync.getSyncStats()).toMatchObject({
      pendingItems: 1,
      itemsByType: { sale: 1 },
    });
  });

  it("deletes queued items older than the retention window", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-01T12:00:00.000Z"));
    const sync = new PWABackgroundSync();
    const id = await sync.addToSync("sale", {
      clientId: "client-1",
      total: 100,
    } as SyncItem["data"]);

    vi.setSystemTime(new Date("2026-12-09T12:00:00.000Z"));
    await sync.cleanOldItems();

    expect(mocks.deleteSyncItem).toHaveBeenCalledWith(id);
    expect(sync.getSyncStats()).toMatchObject({
      pendingItems: 0,
      itemsByType: {},
    });
  });
});
