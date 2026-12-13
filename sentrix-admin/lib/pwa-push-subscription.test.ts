import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PWAPushSubscriptionManager } from "./pwa-push-subscription";

describe("PWA push subscription manager", () => {
  beforeEach(() => {
    vi.stubGlobal("navigator", {});
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("leaves the registration empty when service workers are unavailable", async () => {
    const manager = new PWAPushSubscriptionManager();

    await manager.setupServiceWorker();

    expect(manager.getRegistration()).toBeNull();
  });

  it("reports unsupported push without attempting registration", async () => {
    const manager = new PWAPushSubscriptionManager();

    await expect(manager.subscribeToPush()).resolves.toBe(false);
    expect(manager.getRegistration()).toBeNull();
  });
});
