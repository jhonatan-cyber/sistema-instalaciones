import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/server/logger", () => ({ logger: { error: vi.fn() } }));

describe("NetworkManager", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
    vi.resetModules();
  });

  it("queues work offline and drains it after the online event", async () => {
    vi.stubGlobal("navigator", { onLine: false });
    vi.resetModules();
    const { getNetworkManager } = await import("./network-manager");
    const manager = getNetworkManager();
    const execute = vi.fn().mockResolvedValue("saved");
    const statusListener = vi.fn();
    const queueListener = vi.fn();

    manager.onChange(statusListener);
    manager.onQueueChange(queueListener);
    manager.queueAction("save sale", execute, { id: "sale-1" });

    expect(manager.getStatus().isOnline).toBe(false);
    expect(manager.getQueueSize()).toBe(1);
    expect(execute).not.toHaveBeenCalled();
    expect(queueListener).toHaveBeenCalledWith(
      expect.objectContaining({ id: "sale-1", name: "save sale", retry: 0 }),
    );

    Object.defineProperty(navigator, "onLine", {
      value: true,
      configurable: true,
    });
    window.dispatchEvent(new Event("online"));

    await vi.waitFor(() => expect(execute).toHaveBeenCalledOnce());
    expect(manager.getStatus().isOnline).toBe(true);
    expect(manager.getQueueSize()).toBe(0);
    expect(statusListener).toHaveBeenCalledWith(
      expect.objectContaining({ isOnline: true }),
    );
    manager.destroy();
  });

  it("retains failed actions for retry and removes them after recovery", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("navigator", { onLine: true });
    vi.resetModules();
    const { getNetworkManager } = await import("./network-manager");
    const manager = getNetworkManager();
    const execute = vi
      .fn<() => Promise<string>>()
      .mockRejectedValueOnce(new Error("temporary"))
      .mockResolvedValueOnce("saved");

    manager.queueAction("save sale", execute, { id: "sale-2", maxRetries: 3 });
    await Promise.resolve();
    await Promise.resolve();
    expect(execute).toHaveBeenCalledOnce();
    expect(manager.getQueueSize()).toBe(1);
    expect(manager.getQueuedActions()[0].retry).toBe(1);

    await vi.advanceTimersByTimeAsync(1000);

    expect(execute).toHaveBeenCalledTimes(2);
    expect(manager.getQueueSize()).toBe(0);
    manager.destroy();
  });
});
