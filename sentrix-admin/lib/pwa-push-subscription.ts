import { logger } from "@/lib/server/logger";

const CONFIG = {
  VAPID_TIMEOUT: 20000,
  PUSH_ENDPOINT: "/api/push/subscribe",
} as const;

const notificationsPrefix = "🔔 PWANotifications";

export class PWAPushSubscriptionManager {
  private registration: ServiceWorkerRegistration | null = null;

  getRegistration(): ServiceWorkerRegistration | null {
    return this.registration;
  }

  async setupServiceWorker(): Promise<void> {
    try {
      if ("serviceWorker" in navigator) {
        this.registration = await navigator.serviceWorker.ready;
      }
    } catch (error) {
      logger.error(
        `${notificationsPrefix} Error configurando Service Worker:`,
        error,
      );
    }
  }

  private async withTimeoutRetry<T>(
    task: () => Promise<T>,
    retries = 1,
    delayMs = 1200,
  ): Promise<T> {
    let lastError: unknown;

    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        return await task();
      } catch (error) {
        lastError = error;
        const isAbort = error instanceof Error && error.name === "AbortError";
        const canRetry = isAbort && attempt < retries;

        if (!canRetry) {
          throw error;
        }

        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }
    }

    throw lastError;
  }

  private async retrySubscribeAfterCleanup(
    registration: ServiceWorkerRegistration,
    convertedVapidKey: Uint8Array<ArrayBuffer>,
  ): Promise<PushSubscription> {
    const staleSubscription = await registration.pushManager.getSubscription();
    if (staleSubscription) {
      await staleSubscription.unsubscribe().catch(() => {});
    }

    return registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: new Uint8Array(convertedVapidKey).buffer,
    });
  }

  private async hardResetPushAndSubscribe(
    convertedVapidKey: Uint8Array<ArrayBuffer>,
  ): Promise<PushSubscription> {
    const registrations = await navigator.serviceWorker.getRegistrations();

    await Promise.allSettled(
      registrations.map(async (registration) => {
        const subscription = await registration.pushManager.getSubscription();
        await subscription?.unsubscribe().catch(() => {});
        await registration.unregister().catch(() => {});
      }),
    );

    await new Promise((resolve) => setTimeout(resolve, 300));

    const freshRegistration = await navigator.serviceWorker.register("/sw.js", {
      scope: "/",
    });

    await this.waitForServiceWorkerController();

    const activeRegistration: ServiceWorkerRegistration =
      freshRegistration.active
        ? freshRegistration
        : await navigator.serviceWorker.ready;

    return this.subscribeWithBackoff(activeRegistration, convertedVapidKey);
  }

  private async waitForServiceWorkerController(
    timeoutMs = 6000,
  ): Promise<void> {
    if (navigator.serviceWorker.controller) return;

    await new Promise<void>((resolve) => {
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        resolve();
      };

      const timer = window.setTimeout(finish, timeoutMs);
      navigator.serviceWorker.addEventListener(
        "controllerchange",
        () => {
          window.clearTimeout(timer);
          finish();
        },
        { once: true },
      );
    });
  }

  private async subscribeWithBackoff(
    registration: ServiceWorkerRegistration,
    convertedVapidKey: Uint8Array<ArrayBuffer>,
  ): Promise<PushSubscription> {
    const delays = [0, 700, 1500];
    let lastError: unknown;

    for (const delay of delays) {
      if (delay > 0) {
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
      try {
        return await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: new Uint8Array(convertedVapidKey).buffer,
        });
      } catch (error) {
        lastError = error;
      }
    }

    throw lastError;
  }

  private async ensureActivePushRegistration(): Promise<ServiceWorkerRegistration> {
    if (!window.isSecureContext) {
      throw new Error("Las notificaciones push requieren HTTPS o localhost.");
    }

    if (!("PushManager" in window)) {
      throw new Error("Tu navegador no soporta notificaciones push");
    }

    const existingRegistration =
      await navigator.serviceWorker.getRegistration("/");
    const registration =
      existingRegistration ??
      (await navigator.serviceWorker.register("/sw.js", { scope: "/" }));

    const readyRegistration = await navigator.serviceWorker.ready;
    await this.waitForServiceWorkerController();

    return readyRegistration.active ? readyRegistration : registration;
  }

  private urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
    try {
      const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
      const base64 = (base64String + padding)
        .replace(/-/g, "+")
        .replace(/_/g, "/");
      const rawData = window.atob(base64);
      const outputArray = new Uint8Array(rawData.length);

      for (let index = 0; index < rawData.length; ++index) {
        outputArray[index] = rawData.charCodeAt(index);
      }

      return outputArray;
    } catch (error) {
      logger.error(`${notificationsPrefix} Error convirtiendo VAPID:`, error);
      throw new Error("VAPID key invalida", { cause: error });
    }
  }

  async subscribeToPush(): Promise<boolean> {
    if (!("serviceWorker" in navigator)) {
      logger.error(`${notificationsPrefix} Service Worker no soportado`);
      return false;
    }

    if (
      process.env.NODE_ENV === "development" &&
      !process.env.NEXT_PUBLIC_ENABLE_PUSH_DEV
    ) {
      logger.warn(
        `${notificationsPrefix} Push desactivado en desarrollo. Seteá NEXT_PUBLIC_ENABLE_PUSH_DEV=true para probar.`,
      );
      return false;
    }

    try {
      const activeRegistration = await this.ensureActivePushRegistration();
      const existingSubscription =
        await activeRegistration.pushManager.getSubscription();
      if (existingSubscription) {
        return await this.syncSubscriptionWithServer(existingSubscription);
      }

      const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
      if (!vapidPublicKey) {
        logger.error(`${notificationsPrefix} VAPID Public Key no configurada`);
        throw new Error("VAPID Public Key no disponible");
      }

      const convertedVapidKey = this.urlBase64ToUint8Array(vapidPublicKey);

      let subscription: PushSubscription;
      try {
        subscription = await activeRegistration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: new Uint8Array(convertedVapidKey).buffer,
        });
      } catch (subscribeError) {
        const message =
          subscribeError instanceof Error ? subscribeError.message : "";
        const shouldRetryWithCleanup =
          message.includes("Registration failed - push service error") ||
          message.includes("different application server key");

        if (!shouldRetryWithCleanup) {
          throw subscribeError;
        }
        try {
          subscription = await this.retrySubscribeAfterCleanup(
            activeRegistration,
            convertedVapidKey,
          );
        } catch {
          try {
            subscription =
              await this.hardResetPushAndSubscribe(convertedVapidKey);
          } catch {
            const fallbackRegistration = await navigator.serviceWorker.ready;
            const fallbackSubscription =
              await fallbackRegistration.pushManager.getSubscription();
            if (!fallbackSubscription) {
              throw subscribeError;
            }
            subscription = fallbackSubscription;
          }
        }
      }

      return await this.sendSubscriptionToServer(subscription);
    } catch (error) {
      return this.handlePushSubscriptionError(error);
    }
  }

  private async syncSubscriptionWithServer(
    subscription: PushSubscription,
  ): Promise<boolean> {
    try {
      const response = await this.withTimeoutRetry(() =>
        this.fetchWithTimeout(CONFIG.PUSH_ENDPOINT, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ subscription }),
          credentials: "include",
        }),
      );

      if (response.ok) return true;

      const errorData = (await response.json().catch(() => ({}))) as {
        message?: string;
      };
      throw new Error(errorData.message || `HTTP ${response.status}`);
    } catch (error) {
      logger.warn(
        `${notificationsPrefix} Error sincronizando suscripción:`,
        error,
      );
      return false;
    }
  }

  private async sendSubscriptionToServer(
    subscription: PushSubscription,
  ): Promise<boolean> {
    try {
      const response = await this.withTimeoutRetry(() =>
        this.fetchWithTimeout(CONFIG.PUSH_ENDPOINT, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ subscription }),
          credentials: "include",
        }),
      );

      if (!response.ok) {
        const errorData = (await response.json().catch(() => ({}))) as {
          message?: string;
        };
        throw new Error(errorData.message || `HTTP ${response.status}`);
      }

      return true;
    } catch (error) {
      logger.error(`${notificationsPrefix} Error enviando suscripción:`, error);
      throw error;
    }
  }

  private async fetchWithTimeout(
    url: string,
    options: RequestInit,
    timeout = CONFIG.VAPID_TIMEOUT,
  ): Promise<Response> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);

    try {
      return await fetch(url, {
        ...options,
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timeoutId);
    }
  }

  private handlePushSubscriptionError(error: unknown): boolean {
    logger.error(`${notificationsPrefix} Error en suscripción a push:`, error);

    if (error instanceof Error) {
      if (error.name === "AbortError") {
        if (error.message.includes("push service error")) {
          logger.warn(
            `${notificationsPrefix} [transitorio] El servicio push del navegador rechazó la suscripción. Se puede reintentar.`,
          );
          return false;
        }
        logger.warn(
          `${notificationsPrefix} [transitorio] Timeout en suscripción`,
        );
        return false;
      }
      if (error.message.includes("not supported")) {
        logger.warn(
          `${notificationsPrefix} [permanente] Navegador no soporta push`,
        );
        return false;
      }
      if (error.message.includes("permission")) {
        logger.warn(
          `${notificationsPrefix} [permanente] Permisos de notificación denegados`,
        );
        return false;
      }
    }

    logger.warn(
      `${notificationsPrefix} [transitorio] Error desconocido en suscripción`,
    );
    return false;
  }
}
