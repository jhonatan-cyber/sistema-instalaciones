import React from "react";
import type { SWResponse } from "./pwa-service-worker-messaging";
import { sendServiceWorkerMessage } from "./pwa-service-worker-messaging";

interface ConnectivityChangeDetail {
  isOnline?: boolean;
}

interface PeriodicSyncManager {
  register(tag: string, options: { minInterval: number }): Promise<void>;
}

interface BackgroundSyncManager {
  register(tag: string): Promise<void>;
}

interface ServiceWorkerRegistrationWithPeriodicSync extends ServiceWorkerRegistration {
  periodicSync?: PeriodicSyncManager;
}

interface ServiceWorkerRegistrationWithSync extends ServiceWorkerRegistration {
  sync?: BackgroundSyncManager;
}

function hasPeriodicSync(
  registration: ServiceWorkerRegistration | null,
): registration is ServiceWorkerRegistrationWithPeriodicSync {
  return Boolean(registration && "periodicSync" in registration);
}

function hasBackgroundSync(
  registration: ServiceWorkerRegistration | null,
): registration is ServiceWorkerRegistrationWithSync {
  return Boolean(registration && "sync" in registration);
}

export class PWAServiceWorker {
  private static instance: PWAServiceWorker;
  private registration: ServiceWorkerRegistration | null = null;

  private constructor() {}

  static getInstance(): PWAServiceWorker {
    if (!PWAServiceWorker.instance) {
      PWAServiceWorker.instance = new PWAServiceWorker();
    }
    return PWAServiceWorker.instance;
  }

  async init(): Promise<boolean> {
    if (!("serviceWorker" in navigator)) {
      return false;
    }

    const isProduction = process.env.NODE_ENV === "production";

    if (!isProduction) {
      try {
        const registrations = await navigator.serviceWorker.getRegistrations();
        await Promise.allSettled(
          registrations.map((registration) => registration.unregister()),
        );
      } catch {}
      return false;
    }

    try {
      const swPath = "/sw.js";

      this.registration = await navigator.serviceWorker.register(swPath, {
        scope: "/",
      });

      navigator.serviceWorker.addEventListener(
        "message",
        this.handleMessage.bind(this),
      );

      this.registration.addEventListener("updatefound", () => {
        this.handleUpdate();
      });

      return true;
    } catch {
      return false;
    }
  }

  private handleMessage(event: MessageEvent) {
    const { data } = event;

    switch (data.type) {
      case "SW_ACTIVATED":
        this.notifyClients("sw_activated", data);
        break;

      case "CONNECTIVITY_CHANGE":
        this.notifyClients("connectivity_change", data);
        break;

      case "OFFLINE_DATA_SYNCED":
        this.notifyClients("offline_data_synced", data);
        break;

      default:
    }
  }

  private handleUpdate() {
    if (this.registration?.waiting) {
      const updateAvailable = new CustomEvent("pwa-update-available", {
        detail: { registration: this.registration },
      });
      window.dispatchEvent(updateAvailable);
    }
  }

  private notifyClients(type: string, data: unknown) {
    const event = new CustomEvent(`pwa-${type}`, { detail: data });
    window.dispatchEvent(event);
  }

  async sendMessage(
    type: string,
    data?: Record<string, unknown>,
  ): Promise<SWResponse> {
    return sendServiceWorkerMessage(this.registration, type, data);
  }

  async getVersion(): Promise<string> {
    if (!this.registration) {
      return "unknown";
    }

    try {
      const response = await this.sendMessage("GET_VERSION");
      return typeof response.version === "string"
        ? response.version
        : "unknown";
    } catch {
      return "unknown";
    }
  }

  async cacheUrls(urls: string[]): Promise<boolean> {
    try {
      await this.sendMessage("CACHE_URLS", { urls });
      return true;
    } catch {
      return false;
    }
  }

  async getOfflineData(): Promise<unknown[]> {
    try {
      if (!this.registration?.active) {
        return [];
      }

      const response = await this.sendMessage("GET_OFFLINE_DATA");
      return Array.isArray(response.data) ? response.data : [];
    } catch (error) {
      if (
        error instanceof Error &&
        (error.message.includes("timeout") ||
          error.message.includes("no activo") ||
          error.message.includes("SW no disponible") ||
          error.message.includes("Timeout esperando respuesta"))
      ) {
        return [];
      }

      return [];
    }
  }

  async clearOfflineData(): Promise<boolean> {
    try {
      await this.sendMessage("CLEAR_OFFLINE_DATA");
      return true;
    } catch {
      return false;
    }
  }

  async forceSync(): Promise<boolean> {
    try {
      await this.sendMessage("FORCE_SYNC");
      return true;
    } catch {
      return false;
    }
  }

  async storeAnalytics(
    event: string,
    data: Record<string, unknown>,
  ): Promise<boolean> {
    try {
      await this.sendMessage("STORE_ANALYTICS", { event, data });
      return true;
    } catch {
      return false;
    }
  }

  async checkConnectivity(): Promise<boolean> {
    try {
      const response = await this.sendMessage("CHECK_CONNECTIVITY");
      return typeof response.isOnline === "boolean"
        ? response.isOnline
        : navigator.onLine;
    } catch {
      return navigator.onLine;
    }
  }

  async skipWaiting(): Promise<void> {
    if (this.registration?.waiting) {
      this.registration.waiting.postMessage({ type: "SKIP_WAITING" });
    }
  }

  async registerBackgroundSync(tag: string): Promise<boolean> {
    if (!hasBackgroundSync(this.registration) || !this.registration.sync) {
      return false;
    }

    try {
      await this.registration.sync.register(tag);

      return true;
    } catch {
      return false;
    }
  }

  async registerPeriodicSync(
    tag: string,
    minInterval: number = 24 * 60 * 60 * 1000,
  ): Promise<boolean> {
    if (
      !hasPeriodicSync(this.registration) ||
      !this.registration.periodicSync
    ) {
      return false;
    }

    try {
      await this.registration.periodicSync.register(tag, { minInterval });

      return true;
    } catch {
      return false;
    }
  }

  getState(): string {
    if (!this.registration) return "not_registered";
    if (this.registration.installing) return "installing";
    if (this.registration.waiting) return "waiting";
    if (this.registration.active) return "active";
    return "unknown";
  }

  async checkForUpdates(): Promise<boolean> {
    if (!this.registration) return false;

    try {
      await this.registration.update();
      return !!this.registration.waiting;
    } catch {
      return false;
    }
  }
}

export const pwaServiceWorker = PWAServiceWorker.getInstance();

export function usePWAServiceWorker() {
  const [isReady, setIsReady] = React.useState(false);
  const [version, setVersion] = React.useState<string>("unknown");
  const [isOnline, setIsOnline] = React.useState(
    typeof navigator !== "undefined" ? navigator.onLine : true,
  );
  const [updateAvailable, setUpdateAvailable] = React.useState(false);

  React.useEffect(() => {
    const initSW = async () => {
      const success = await pwaServiceWorker.init();
      if (success) {
        setIsReady(true);
        const swVersion = await pwaServiceWorker.getVersion();
        setVersion(swVersion);
      }
    };

    initSW();

    const handleConnectivityChange = (event: Event) => {
      const detail = (event as CustomEvent<ConnectivityChangeDetail>).detail;
      if (detail && typeof detail.isOnline === "boolean") {
        setIsOnline(detail.isOnline);
      }
    };

    const handleUpdateAvailable = () => {
      setUpdateAvailable(true);
    };

    window.addEventListener(
      "pwa-connectivity_change",
      handleConnectivityChange,
    );
    window.addEventListener("pwa-update-available", handleUpdateAvailable);

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener(
        "pwa-connectivity_change",
        handleConnectivityChange,
      );
      window.removeEventListener("pwa-update-available", handleUpdateAvailable);
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  const updateApp = async () => {
    await pwaServiceWorker.skipWaiting();
    window.location.reload();
  };

  return {
    isReady,
    version,
    isOnline,
    updateAvailable,
    updateApp,
    serviceWorker: pwaServiceWorker,
  };
}
