import { logger } from "@/lib/server/logger";
/**
 * Wake Lock Manager - Mantener pantalla encendida
 *
 * Sistema para prevenir que la pantalla se apague durante operaciones críticas
 * como instalaciones, escaneos o procesos largos.
 *
 * Usa la Screen Wake Lock API nativa del navegador.
 */

const CONFIG = {
  WAKE_LOCK_PREFIX: "🔒",
} as const;

const wakeLockPrefix = `${CONFIG.WAKE_LOCK_PREFIX} WakeLock`;

/**
 * Estado del Wake Lock
 */
export interface WakeLockState {
  isActive: boolean;
  isSupported: boolean;
  reason?: string;
}

/**
 * Gestor de Wake Lock
 * Mantiene la pantalla encendida durante operaciones críticas
 */
class WakeLockManager {
  private static instance: WakeLockManager;
  private wakeLock: WakeLockSentinel | null = null;
  private isSupported: boolean = false;
  private activeReasons: Set<string> = new Set();

  /**
   * Obtiene la instancia singleton
   */
  static getInstance(): WakeLockManager {
    if (!WakeLockManager.instance) {
      WakeLockManager.instance = new WakeLockManager();
      WakeLockManager.instance.initialize();
    }
    return WakeLockManager.instance;
  }

  /**
   * Inicializa el manager
   */
  private initialize(): void {
    if (typeof window === "undefined") return;

    // Verificar soporte de Screen Wake Lock API
    this.isSupported =
      "wakeLock" in navigator && "request" in navigator.wakeLock;

    if (!this.isSupported) {
      return;
    }

    // Escuchar cuando la pantalla se apague (ej: mode de bajo consumo, bloqueo)
    document.addEventListener("visibilitychange", () =>
      this.handleVisibilityChange(),
    );
  }

  /**
   * Verifica si Wake Lock está soportado
   */
  static isSupported(): boolean {
    const instance = WakeLockManager.getInstance();
    return instance.isSupported;
  }

  /**
   * Activa el Wake Lock
   */
  async activate(reason: string = "generic"): Promise<boolean> {
    if (!this.isSupported) {
      logger.warn(`${wakeLockPrefix} Wake Lock no soportado`);
      return false;
    }

    try {
      // Si ya está activo y es la misma razón, no hacer nada
      if (this.wakeLock && this.activeReasons.has(reason)) {
        return true;
      }

      // Comprobar si la página es visible
      if (document.hidden) {
        logger.warn(
          `${wakeLockPrefix} Página no visible - esperando a que sea visible`,
        );
        // Esperar a que la página sea visible
        return await this.waitForVisibilityAndActivate(reason);
      }

      // Activar Wake Lock
      this.wakeLock = await navigator.wakeLock.request("screen");

      this.activeReasons.add(reason);

      // Listener para cuando se libere
      this.wakeLock.addEventListener("release", () => {
        this.wakeLock = null;
      });

      return true;
    } catch (error) {
      logger.error(`${wakeLockPrefix} Error activando Wake Lock:`, error);
      return false;
    }
  }

  /**
   * Espera a que la página sea visible y luego intenta activar Wake Lock
   */
  private async waitForVisibilityAndActivate(reason: string): Promise<boolean> {
    return new Promise((resolve) => {
      const handleVisibilityChange = async () => {
        if (!document.hidden) {
          document.removeEventListener(
            "visibilitychange",
            handleVisibilityChange,
          );
          try {
            this.wakeLock = await navigator.wakeLock.request("screen");
            this.activeReasons.add(reason);

            this.wakeLock!.addEventListener("release", () => {
              this.wakeLock = null;
            });

            resolve(true);
          } catch (error) {
            logger.error(
              `${wakeLockPrefix} Error activando Wake Lock después de esperar visibilidad:`,
              error,
            );
            resolve(false);
          }
        }
      };

      document.addEventListener("visibilitychange", handleVisibilityChange);

      // Timeout de seguridad (30 segundos)
      const timeout = setTimeout(() => {
        document.removeEventListener(
          "visibilitychange",
          handleVisibilityChange,
        );
        logger.warn(`${wakeLockPrefix} Timeout esperando visibilidad`);
        resolve(false);
      }, 30000);

      // Limpiar timeout cuando se resuelva
      const originalResolve = resolve;
      resolve = (value) => {
        clearTimeout(timeout);
        originalResolve(value);
      };
    });
  }

  /**
   * Desactiva el Wake Lock
   */
  async deactivate(reason?: string): Promise<void> {
    try {
      if (reason) {
        this.activeReasons.delete(reason);
      }

      // Solo liberar si no hay más razones activas
      if (this.activeReasons.size === 0 && this.wakeLock) {
        await this.wakeLock.release();
        this.wakeLock = null;
      }
    } catch (error) {
      logger.error(`${wakeLockPrefix} Error deactivando Wake Lock:`, error);
    }
  }

  /**
   * Obtiene el estado actual
   */
  getState(): WakeLockState {
    return {
      isActive: this.wakeLock !== null,
      isSupported: this.isSupported,
      reason:
        this.activeReasons.size > 0
          ? Array.from(this.activeReasons).join(", ")
          : undefined,
    };
  }

  /**
   * Handler para cambio de visibilidad
   * Restaurar Wake Lock si fue interrumpido
   */
  private async handleVisibilityChange(): Promise<void> {
    if (document.hidden) {
      // Pantalla apagada
    } else {
      // Pantalla encendida - restaurar si había razones activas
      if (this.activeReasons.size > 0 && !this.wakeLock) {
        await this.activate(Array.from(this.activeReasons)[0]);
      }
    }
  }
}

/**
 * Instancia singleton
 */
export const wakeLockManager = WakeLockManager.getInstance();

/**
 * Funciones de utilidad
 */
export async function activateWakeLock(
  reason: string = "generic",
): Promise<boolean> {
  return wakeLockManager.activate(reason);
}

export async function deactivateWakeLock(reason?: string): Promise<void> {
  return wakeLockManager.deactivate(reason);
}

export function getWakeLockState(): WakeLockState {
  return wakeLockManager.getState();
}

export function isWakeLockSupported(): boolean {
  return WakeLockManager.isSupported();
}

/**
 * Hook de React
 */
export function useWakeLock() {
  return {
    activate: activateWakeLock,
    deactivate: deactivateWakeLock,
    getState: getWakeLockState,
    isSupported: isWakeLockSupported(),
  };
}
