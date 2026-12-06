// Utilidades para interactuar con el Service Worker PWA
import React from "react";

type SWResponse = {
  [key: string]: unknown;
  success?: boolean;
  error?: string | { message?: string };
  message?: string;
  version?: string;
  data?: unknown;
  isOnline?: boolean;
  offline?: boolean;
};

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
      } catch {
        // Ignorar errores al limpiar SW en desarrollo
      }
      return false;
    }

    try {
      // Intentar registrar el Service Worker personalizado
      const swPath = '/sw.js';

      this.registration = await navigator.serviceWorker.register(swPath, {
        scope: "/",
      });

      // Escuchar mensajes del service worker
      navigator.serviceWorker.addEventListener(
        "message",
        this.handleMessage.bind(this),
      );

      // Verificar actualizaciones
      this.registration.addEventListener("updatefound", () => {
        this.handleUpdate();
      });

      return true;
    } catch (error) {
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
      // Hay una nueva versión esperando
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

  async sendMessage(type: string, data?: Record<string, unknown>): Promise<SWResponse> {
    // Si el SW no está activo, esperar un poco y reintentar
    if (!this.registration?.active) {
      // Esperar hasta 5 segundos a que se active
      for (let i = 0; i < 5; i++) {
        await new Promise((resolve) => setTimeout(resolve, 1000));
        if (this.registration?.active) {
          break;
        }
      }

      // Si aún no está activo, devolver un valor por defecto en lugar de rechazar
      if (!this.registration?.active) {
        // Devolver una respuesta exitosa vacía en lugar de rechazar
        return Promise.resolve({
          success: true,
          offline: true,
          message: "SW no disponible",
        });
      }
    }

    return new Promise((resolve, reject) => {
      let timeoutId: NodeJS.Timeout | null = null;
      let isResolved = false;

      const cleanup = () => {
        isResolved = true;
        if (timeoutId) clearTimeout(timeoutId);
      };

      const handleSuccess = (response: SWResponse) => {
        if (isResolved) return;
        cleanup();
        resolve(response);
      };

      const handleError = (error: string | Error) => {
        if (isResolved) return;
        cleanup();
        reject(error instanceof Error ? error : new Error(error));
      };

      try {
        const messageChannel = new MessageChannel();
        const port1 = messageChannel.port1;

        // Configurar handlers ANTES de postMessage
        port1.onmessage = (event: MessageEvent) => {
          try {
            if (!event?.data) {
              handleError("Respuesta vacía del Service Worker");
              return;
            }

            const data = (event.data ?? {}) as SWResponse;

            // Manejar errores explícitos primero
            if ("error" in data && data.error) {
              handleError(
                typeof data.error === "string"
                  ? data.error
                  : data.error.message || "Error del Service Worker",
              );
              return;
            }

            if ("success" in data && data.success === true) {
              handleSuccess(data);
            } else if ("success" in data && data.success === false) {
              const errorMessage = (() => {
                if ("error" in data && typeof data.error === "string") {
                  return data.error;
                }
                if ("error" in data && data.error && typeof data.error === "object" && "message" in data.error) {
                  return data.error.message || "Error del Service Worker";
                }
                if ("message" in data && typeof data.message === "string") {
                  return data.message;
                }
                return "Error desconocido del Service Worker";
              })();
              handleError(errorMessage);
            } else {
              // Si no hay propiedad success, asumir respuesta exitosa
              handleSuccess(data);
            }
          } catch (error) {
            handleError(
              error instanceof Error
                ? error.message
                : "Error procesando respuesta",
            );
          }
        };

        // Iniciar timeout DESPUÉS de configurar handlers
        timeoutId = setTimeout(() => {
          if (!isResolved) {
            handleError("Timeout esperando respuesta del Service Worker (5s)");
          }
        }, 5000);

        // Enviar mensaje
        this.registration!.active!.postMessage({ type, ...data }, [
          messageChannel.port2,
        ]);
      } catch (error) {
        handleError(
          error instanceof Error
            ? error.message
            : "Error enviando mensaje al Service Worker",
        );
      }
    });
  }

  async getVersion(): Promise<string> {
    // Solo intentar si el SW está registrado
    if (!this.registration) {
      return "unknown";
    }

    try {
      const response = await this.sendMessage("GET_VERSION");
      return typeof response.version === "string" ? response.version : "unknown";
    } catch (error) {
      // No mostrar como error, solo warning
      return "unknown";
    }
  }

  async cacheUrls(urls: string[]): Promise<boolean> {
    try {
      await this.sendMessage("CACHE_URLS", { urls });
      return true;
    } catch (error) {
      return false;
    }
  }

  async getOfflineData(): Promise<unknown[]> {
    try {
      // Verificar que el SW esté activo antes de intentar comunicarse
      if (!this.registration?.active) {
        // Silenciar este warning en producción - es normal que no esté activo inmediatamente
        return [];
      }

      // Intentar obtener datos con timeout corto y manejo graceful
      const response = await this.sendMessage("GET_OFFLINE_DATA");
      return Array.isArray(response.data) ? response.data : [];
    } catch (error) {
      // Silenciar errores de timeout y comunicación en producción - es comportamiento normal
      if (
        error instanceof Error &&
        (error.message.includes("timeout") ||
          error.message.includes("no activo") ||
          error.message.includes("SW no disponible") ||
          error.message.includes("Timeout esperando respuesta"))
      ) {
        // Silenciar estos errores en producción - son normales en PWA
        return [];
      }

      // Solo loguear errores críticos que no sean de timeout

      return [];
    }
  }

  async clearOfflineData(): Promise<boolean> {
    try {
      await this.sendMessage("CLEAR_OFFLINE_DATA");
      return true;
    } catch (error) {
      return false;
    }
  }

  async forceSync(): Promise<boolean> {
    try {
      await this.sendMessage("FORCE_SYNC");
      return true;
    } catch (error) {
      return false;
    }
  }

  async storeAnalytics(event: string, data: Record<string, unknown>): Promise<boolean> {
    try {
      await this.sendMessage("STORE_ANALYTICS", { event, data });
      return true;
    } catch (error) {
      return false;
    }
  }

  async checkConnectivity(): Promise<boolean> {
    try {
      const response = await this.sendMessage("CHECK_CONNECTIVITY");
      return typeof response.isOnline === "boolean" ? response.isOnline : navigator.onLine;
    } catch (error) {
      return navigator.onLine;
    }
  }

  async skipWaiting(): Promise<void> {
    if (this.registration?.waiting) {
      this.registration.waiting.postMessage({ type: "SKIP_WAITING" });
    }
  }

  // Registrar para background sync
  async registerBackgroundSync(tag: string): Promise<boolean> {
    if (!hasBackgroundSync(this.registration) || !this.registration.sync) {
      return false;
    }

    try {
      await this.registration.sync.register(tag);

      return true;
    } catch (error) {
      return false;
    }
  }

  // Registrar para periodic sync (experimental)
  async registerPeriodicSync(
    tag: string,
    minInterval: number = 24 * 60 * 60 * 1000,
  ): Promise<boolean> {
    if (!hasPeriodicSync(this.registration) || !this.registration.periodicSync) {
      return false;
    }

    try {
      await this.registration.periodicSync.register(tag, { minInterval });

      return true;
    } catch (error) {
      return false;
    }
  }

  // Obtener estado del service worker
  getState(): string {
    if (!this.registration) return "not_registered";
    if (this.registration.installing) return "installing";
    if (this.registration.waiting) return "waiting";
    if (this.registration.active) return "active";
    return "unknown";
  }

  // Verificar si hay actualizaciones disponibles
  async checkForUpdates(): Promise<boolean> {
    if (!this.registration) return false;

    try {
      await this.registration.update();
      return !!this.registration.waiting;
    } catch (error) {
      return false;
    }
  }
}

// Instancia singleton
export const pwaServiceWorker = PWAServiceWorker.getInstance();

// Hook para React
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

    // Escuchar eventos PWA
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

    // Escuchar cambios de conectividad del navegador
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
