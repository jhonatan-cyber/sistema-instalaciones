import { afterEach, describe, expect, it, vi } from "vitest";
import { sendServiceWorkerMessage } from "./pwa-service-worker-messaging";

class TestMessageChannel {
  port1: { onmessage: ((event: MessageEvent) => void) | null } = {
    onmessage: null,
  };
  port2 = { channel: this };
}

function registerFakeMessageChannel() {
  vi.stubGlobal(
    "MessageChannel",
    TestMessageChannel as unknown as typeof MessageChannel,
  );
}

function fakeRegistration(
  onMessage: (channel: TestMessageChannel) => void,
): ServiceWorkerRegistration {
  return {
    active: {
      postMessage: vi.fn((_message, ports) => {
        onMessage(
          (ports[0] as unknown as { channel: TestMessageChannel }).channel,
        );
      }),
    },
  } as unknown as ServiceWorkerRegistration;
}

describe("sendServiceWorkerMessage", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it("returns the offline fallback after waiting for an unavailable worker", async () => {
    vi.useFakeTimers();
    const responsePromise = sendServiceWorkerMessage(null, "GET_VERSION");

    await vi.advanceTimersByTimeAsync(5000);
    await expect(responsePromise).resolves.toMatchObject({
      success: true,
      offline: true,
      message: "SW no disponible",
    });
  });

  it("resolves successful responses sent through a message channel", async () => {
    registerFakeMessageChannel();
    const registration = fakeRegistration((channel) => {
      channel.port1.onmessage?.({
        data: { success: true, version: "2.0.0" },
      } as MessageEvent);
    });

    await expect(
      sendServiceWorkerMessage(registration, "GET_VERSION", {
        platform: "web",
      }),
    ).resolves.toMatchObject({ success: true, version: "2.0.0" });
    expect(registration.active?.postMessage).toHaveBeenCalledWith(
      { type: "GET_VERSION", platform: "web" },
      expect.any(Array),
    );
  });

  it("rejects error responses and times out when the worker never replies", async () => {
    registerFakeMessageChannel();
    const errorRegistration = fakeRegistration((channel) => {
      channel.port1.onmessage?.({
        data: { success: false, error: "denied" },
      } as MessageEvent);
    });
    await expect(
      sendServiceWorkerMessage(errorRegistration, "SAVE"),
    ).rejects.toThrow("denied");

    vi.useFakeTimers();
    const silentRegistration = fakeRegistration(() => undefined);
    const responsePromise = sendServiceWorkerMessage(
      silentRegistration,
      "SAVE",
    );
    const rejection = expect(responsePromise).rejects.toThrow(
      "Timeout esperando respuesta del Service Worker (5s)",
    );
    await vi.advanceTimersByTimeAsync(5000);
    await rejection;
  });
});
