import { logger } from "@/lib/server/logger";
// ========== CONFIGURACIÓN ==========

import {
  incrementAppBadge,
  decrementAppBadge,
  setAppBadge,
} from "./app-badges";

const CONFIG = {
  NOTIFICATIONS_PREFIX: "🔔",
  DEFAULT_ICON: "/icons/manifest-icon-192.maskable.png",
  DEFAULT_BADGE: "/icons/favicon-196.png",
  VIBRATE_PATTERN: [200, 100, 200],
  VAPID_TIMEOUT: 20000,
  PUSH_ENDPOINT: "/api/push/subscribe",
  STORAGE_KEY: "pwa-notification-subscription",
} as const;

const notificationsPrefix = `${CONFIG.NOTIFICATIONS_PREFIX} PWANotifications`;

// ========== INTERFACES ==========

/**
 * Acción disponible en una notificación
 */
export interface NotificationAction {
  action: string;
  title: string;
  icon?: string;
}

/**
 * Opciones extendidas de notificación
 */
export interface ExtendedNotificationOptions extends NotificationOptions {
  actions?: NotificationAction[];
}

/**
 * Configuración completa de una notificación
 */
export interface NotificationConfig {
  title: string;
  body: string;
  icon?: string;
  badge?: string;
  tag?: string;
  data?: unknown;
  actions?: NotificationAction[];
  requireInteraction?: boolean;
}

/**
 * Configuración de cronograma para notificaciones
 */
export interface NotificationSchedule {
  hour: number;
  minute: number;
  weekdays?: number[];
}

/**
 * Información de producto con stock
 */
export interface ProductStockNotification {
  name: string;
  stock: number;
  minStock: number;
}

/**
 * Información de instalación
 */
export interface InstallationNotification {
  id: string;
  client: string;
  date: string;
}

/**
 * Información de venta completada
 */
export interface CompletedSaleNotification {
  id: string;
  total: number;
  client: string;
}

/**
 * Sistema de notificaciones push para PWA
 * Gestiona notificaciones locales y push del servidor
 */
class PWANotifications {
  private static instance: PWANotifications;
  private registration: ServiceWorkerRegistration | null = null;
  private scheduledNotifications: Map<string, NodeJS.Timeout> = new Map();

  /**
   * Ejecuta una tarea con reintento simple para timeouts transitorios.
   * @private
   */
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
        const isAbort =
          error instanceof Error && error.name === "AbortError";
        const canRetry = isAbort && attempt < retries;

        if (!canRetry) {
          throw error;
        }

        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }
    }

    throw lastError;
  }

  /**
   * Reintenta la suscripción limpiando una suscripción previa corrupta/incompatible.
   * @private
   */
  private async retrySubscribeAfterCleanup(
    registration: ServiceWorkerRegistration,
    convertedVapidKey: Uint8Array,
  ): Promise<PushSubscription> {
    const staleSubscription = await registration.pushManager.getSubscription();
    if (staleSubscription) {
      await staleSubscription.unsubscribe().catch(() => {});
    }

    return registration.pushManager.subscribe({
      userVisibleOnly: true,
      // @ts-expect-error Push API type compatibility
      applicationServerKey: convertedVapidKey,
    });
  }

  /**
   * Reinicia service workers y suscripción push para errores persistentes del servicio push.
   * @private
   */
  private async hardResetPushAndSubscribe(
    convertedVapidKey: Uint8Array,
  ): Promise<PushSubscription> {
    const registrations = await navigator.serviceWorker.getRegistrations();

    // Limpiar todos los registros en paralelo
    await Promise.allSettled(
      registrations.map(async (reg) => {
        const sub = await reg.pushManager.getSubscription();
        await sub?.unsubscribe().catch(() => {});
        await reg.unregister().catch(() => {});
      }),
    );

    // Pequeña pausa para que el navegador procese los unregister
    await new Promise((resolve) => setTimeout(resolve, 300));

    const freshRegistration = await navigator.serviceWorker.register("/sw.js", {
      scope: "/",
    });

    // Esperar a que el SW quede activo antes de suscribir push
    await this.waitForServiceWorkerController();

    // freshRegistration.active se setea después de activate, usar .ready como fallback
    const activeRegistration: ServiceWorkerRegistration =
      freshRegistration.active ? freshRegistration : await navigator.serviceWorker.ready;

    return this.subscribeWithBackoff(activeRegistration, convertedVapidKey);
  }

  /**
   * Espera a que exista un service worker controlador para la página actual.
   * @private
   */
  private async waitForServiceWorkerController(timeoutMs = 6000): Promise<void> {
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

  /**
   * Intenta subscribe con backoff corto para errores transitorios del push service.
   * @private
   */
  private async subscribeWithBackoff(
    registration: ServiceWorkerRegistration,
    convertedVapidKey: Uint8Array,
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
          // @ts-expect-error Push API type compatibility
          applicationServerKey: convertedVapidKey,
        });
      } catch (error) {
        lastError = error;
      }
    }

    throw lastError;
  }

  /**
   * Asegura que /sw.js esté registrado y activo antes de pedir PushManager.
   * @private
   */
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

  /**
   * Obtiene la instancia singleton de PWANotifications
   */
  static getInstance(): PWANotifications {
    if (!PWANotifications.instance) {
      PWANotifications.instance = new PWANotifications();
    }
    return PWANotifications.instance;
  }

  // ========== CONFIGURACIÓN INICIAL ==========

  /**
   * Solicita permisos de notificación al usuario
   * @returns Estado de permiso de notificaciones
   */
  async requestPermission(): Promise<NotificationPermission> {
    try {
      if (!("Notification" in window)) {
        throw new Error("Este navegador no soporta notificaciones");
      }

      if (Notification.permission === "granted") {
        return "granted";
      }

      if (Notification.permission === "denied") {
        logger.warn(
          `${notificationsPrefix} Permisos denegados por el usuario`,
        );
        return "denied";
      }
      const permission = await Notification.requestPermission();
      return permission;
    } catch (error) {
      logger.error(
        `${notificationsPrefix} Error solicitando permisos:`,
        error,
      );
      throw error;
    }
  }

  /**
   * Configura el Service Worker para notificaciones persistentes
   */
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

  // ========== NOTIFICACIONES LOCALES ==========

  /**
   * Envía una notificación local
   * @param config Configuración de la notificación
   */
  async sendNotification(config: NotificationConfig): Promise<void> {
    try {
      if (!config.title || !config.body) {
        throw new Error(`${notificationsPrefix} title y body son requeridos`);
      }

      const permission = await this.requestPermission();

      if (permission !== "granted") {
        logger.warn(
          `${notificationsPrefix} Permisos de notificación denegados`,
        );
        return;
      }

      const icon = config.icon || CONFIG.DEFAULT_ICON;
      const badge = config.badge || CONFIG.DEFAULT_BADGE;

      if (this.registration) {
        // Usar Service Worker para notificaciones persistentes
        await this.registration.showNotification(config.title, {
          body: config.body,
          icon,
          badge,
          tag: config.tag,
          data: config.data,
          actions: config.actions,
          requireInteraction: config.requireInteraction || false,
          vibrate: CONFIG.VIBRATE_PATTERN,
          timestamp: Date.now(),
        } as ExtendedNotificationOptions);
      } else {
        // Fallback a notificación básica
        new Notification(config.title, {
          body: config.body,
          icon,
          tag: config.tag,
          data: config.data,
        });
      }

      // Incrementar el badge del icono de la app
      await incrementAppBadge();
    } catch (error) {
      logger.error(
        `${notificationsPrefix} Error enviando notificación:`,
        error,
      );
      throw error;
    }
  }

  // ========== NOTIFICACIONES DE NEGOCIO ==========

  /**
   * Notifica sobre stock bajo de un producto
   */
  async notifyLowStock(product: ProductStockNotification): Promise<void> {
    try {
      if (
        !product.name ||
        product.stock === undefined ||
        product.minStock === undefined
      ) {
        throw new Error(
          `${notificationsPrefix} Información de producto incompleta`,
        );
      }

      await this.sendNotification({
        title: "⚠️ Stock Bajo",
        body: `${product.name}: ${product.stock} unidades (mín: ${product.minStock})`,
        tag: `low-stock-${product.name}`,
        data: { type: "low-stock", productName: product.name },
        actions: [
          { action: "view-inventory", title: "Ver Inventario" },
          { action: "dismiss", title: "Descartar" },
        ],
        requireInteraction: true,
      });
    } catch (error) {
      logger.error(
        `${notificationsPrefix} Error notificando stock bajo:`,
        error,
      );
    }
  }

  /**
   * Notifica sobre una instalación programada
   */
  async notifyInstallationReminder(
    installation: InstallationNotification,
  ): Promise<void> {
    try {
      if (!installation.id || !installation.client) {
        throw new Error(
          `${notificationsPrefix} Información de instalación incompleta`,
        );
      }

      await this.sendNotification({
        title: "📅 Instalación Programada",
        body: `Instalación para ${installation.client} hoy`,
        tag: `installation-${installation.id}`,
        data: { type: "installation", installationId: installation.id },
        actions: [
          { action: "view-installation", title: "Ver Detalles" },
          { action: "mark-completed", title: "Marcar Completada" },
        ],
      });
    } catch (error) {
      logger.error(
        `${notificationsPrefix} Error notificando instalación:`,
        error,
      );
    }
  }

  /**
   * Recordatorio de registrar asistencia
   */
  async notifyAttendanceReminder(): Promise<void> {
    try {
      await this.sendNotification({
        title: "⏰ Recordatorio de Asistencia",
        body: "No olvides registrar tu entrada/salida",
        tag: "attendance-reminder",
        data: { type: "attendance" },
        actions: [
          { action: "check-in", title: "Registrar Entrada" },
          { action: "check-out", title: "Registrar Salida" },
        ],
      });
    } catch (error) {
      logger.error(
        `${notificationsPrefix} Error notificando asistencia:`,
        error,
      );
    }
  }

  /**
   * Notifica cuando se completa una venta
   */
  async notifySaleCompleted(sale: CompletedSaleNotification): Promise<void> {
    try {
      if (!sale.id || !sale.client || sale.total === undefined) {
        throw new Error(
          `${notificationsPrefix} Información de venta incompleta`,
        );
      }

      await this.sendNotification({
        title: "✅ Venta Completada",
        body: `Venta a ${sale.client}: $${sale.total.toLocaleString()}`,
        tag: `sale-${sale.id}`,
        data: { type: "sale", saleId: sale.id },
        actions: [
          { action: "view-sale", title: "Ver Venta" },
          { action: "print-receipt", title: "Imprimir" },
        ],
      });
    } catch (error) {
      logger.error(`${notificationsPrefix} Error notificando venta:`, error);
    }
  }

  // ========== NOTIFICACIONES PROGRAMADAS ==========

  /**
   * Programa notificaciones recurrentes de negocio
   */
  scheduleRecurringNotifications(): void {
    try {
      // Recordatorio de asistencia (lunes a viernes 8:00 AM)
      this.scheduleNotificationRecurring(
        "attendance-morning",
        {
          title: "🌅 Buenos días",
          body: "Recuerda registrar tu entrada",
          tag: "attendance-morning",
        },
        { hour: 8, minute: 0, weekdays: [1, 2, 3, 4, 5] },
      );

      // Recordatorio de cierre de caja (lunes a viernes 6:00 PM)
      this.scheduleNotificationRecurring(
        "cash-close-reminder",
        {
          title: "💰 Cierre de Caja",
          body: "Es hora de cerrar la caja del día",
          tag: "cash-close",
        },
        { hour: 18, minute: 0, weekdays: [1, 2, 3, 4, 5] },
      );
    } catch (error) {
      logger.error(
        `${notificationsPrefix} Error programando notificaciones recurrentes:`,
        error,
      );
    }
  }

  /**
   * Programa una notificación recurrente
   * @private
   */
  private scheduleNotificationRecurring(
    id: string,
    config: NotificationConfig,
    schedule: NotificationSchedule,
  ): void {
    try {
      // Limpiar timeout anterior si existe
      if (this.scheduledNotifications.has(id)) {
        clearTimeout(this.scheduledNotifications.get(id)!);
      }

      const nextTime = this.calculateNextNotificationTime(schedule);
      const timeUntilNotification = nextTime.getTime() - Date.now();

      const timeoutId = setTimeout(async () => {
        try {
          await this.sendNotification(config);
          // Reprogramar para el siguiente período
          this.scheduleNotificationRecurring(id, config, schedule);
        } catch (error) {
          logger.error(
            `${notificationsPrefix} Error ejecutando notificación programada:`,
            error,
          );
        }
      }, timeUntilNotification);

      this.scheduledNotifications.set(id, timeoutId);
    } catch (error) {
      logger.error(
        `${notificationsPrefix} Error programando notificación:`,
        error,
      );
    }
  }

  /**
   * Calcula el próximo momento para enviar una notificación
   * @private
   */
  private calculateNextNotificationTime(schedule: NotificationSchedule): Date {
    const now = new Date();
    const nextTime = new Date();
    nextTime.setHours(schedule.hour, schedule.minute, 0, 0);

    // Si ya pasó la hora de hoy, programar para mañana
    if (nextTime <= now) {
      nextTime.setDate(nextTime.getDate() + 1);
    }

    // Encontrar el próximo día válido si se especificaron weekdays
    if (schedule.weekdays && schedule.weekdays.length > 0) {
      while (!schedule.weekdays.includes(nextTime.getDay())) {
        nextTime.setDate(nextTime.getDate() + 1);
      }
    }

    return nextTime;
  }

  /**
   * Detiene una notificación programada
   */
  cancelScheduledNotification(id: string): void {
    try {
      if (this.scheduledNotifications.has(id)) {
        clearTimeout(this.scheduledNotifications.get(id)!);
        this.scheduledNotifications.delete(id);
      }
    } catch (error) {
      logger.error(
        `${notificationsPrefix} Error cancelando notificación:`,
        error,
      );
    }
  }

  /**
   * Detiene todas las notificaciones programadas
   */
  cancelAllScheduledNotifications(): void {
    try {
      this.scheduledNotifications.forEach((timeoutId) =>
        clearTimeout(timeoutId),
      );
      this.scheduledNotifications.clear();
    } catch (error) {
      logger.error(
        `${notificationsPrefix} Error cancelando todas las notificaciones:`,
        error,
      );
    }
  }

  // ========== PUSH NOTIFICATIONS DEL SERVIDOR ==========

  /**
   * Convierte una clave VAPID en base64 a Uint8Array
   * @private
   */
  private urlBase64ToUint8Array(base64String: string): Uint8Array {
    try {
      const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
      const base64 = (base64String + padding)
        .replace(/-/g, "+")
        .replace(/_/g, "/");
      const rawData = window.atob(base64);
      const outputArray = new Uint8Array(rawData.length);

      for (let i = 0; i < rawData.length; ++i) {
        outputArray[i] = rawData.charCodeAt(i);
      }

      return outputArray;
    } catch (error) {
      logger.error(`${notificationsPrefix} Error convirtiendo VAPID:`, error);
      throw new Error("VAPID key invalida", { cause: error });
    }
  }

  /**
   * Suscribe el dispositivo a notificaciones push del servidor
   * Intenta reutilizar suscripción existente o crear una nueva
   */
  async subscribeToPush(): Promise<boolean> {
    if (!("serviceWorker" in navigator)) {
      logger.error(`${notificationsPrefix} Service Worker no soportado`);
      return false;
    }

    // No intentar push subscription en desarrollo a menos que se fuerce con env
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

      // Verificar si ya existe una suscripción
      const existingSubscription =
        await activeRegistration.pushManager.getSubscription();
      if (existingSubscription) {
        return await this.syncSubscriptionWithServer(existingSubscription);
      }

      // Obtener clave VAPID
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
          // @ts-expect-error Push API type compatibility
          applicationServerKey: convertedVapidKey,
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
            subscription = await this.hardResetPushAndSubscribe(
              convertedVapidKey,
            );
          } catch {
            // Último fallback: si el navegador creó suscripción en otro registro, usarla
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

  /**
   * Sincroniza una suscripción existente con el servidor
   * @private
   */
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

      if (response.ok) {
        return true;
      }

      const errorData = (await response.json().catch(() => ({}))) as { message?: string };
      throw new Error(errorData.message || `HTTP ${response.status}`);
    } catch (error) {
      logger.warn(
        `${notificationsPrefix} Error sincronizando suscripción:`,
        error,
      );
      return false;
    }
  }

  /**
   * Envía una nueva suscripción al servidor
   * @private
   */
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
        const errorData = (await response.json().catch(() => ({}))) as { message?: string };
        throw new Error(errorData.message || `HTTP ${response.status}`);
      }

      return true;
    } catch (error) {
      logger.error(
        `${notificationsPrefix} Error enviando suscripción:`,
        error,
      );
      throw error;
    }
  }

  /**
   * Realiza un fetch con timeout
   * @private
   */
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

  /**
   * Maneja errores de suscripción a push
   * Retorna false siempre (la suscripción falló).
   * Loggea si el error es permanente o transitorio para que los callers decidan si reintentar.
   * @private
   */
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
        logger.warn(`${notificationsPrefix} [transitorio] Timeout en suscripción`);
        return false;
      }
      if (error.message.includes("not supported")) {
        logger.warn(`${notificationsPrefix} [permanente] Navegador no soporta push`);
        return false;
      }
      if (error.message.includes("permission")) {
        logger.warn(`${notificationsPrefix} [permanente] Permisos de notificación denegados`);
        return false;
      }
    }

    logger.warn(`${notificationsPrefix} [transitorio] Error desconocido en suscripción`);
    return false;
  }

  // ========== GESTIÓN DE NOTIFICACIONES ==========

  /**
   * Limpia notificaciones activas por tag
   * @param tag Tag opcional para filtrar notificaciones
   */
  async clearNotifications(tag?: string): Promise<void> {
    try {
      if (!this.registration) {
        logger.warn(`${notificationsPrefix} Service Worker no disponible`);
        return;
      }

      const notifications = await this.registration.getNotifications({ tag });
      notifications.forEach((notification) => notification.close());
    } catch (error) {
      logger.error(
        `${notificationsPrefix} Error limpiando notificaciones:`,
        error,
      );
    }
  }

  /**
   * Limpia todas las notificaciones activas
   */
  async clearAllNotifications(): Promise<void> {
    try {
      if (!this.registration) {
        logger.warn(`${notificationsPrefix} Service Worker no disponible`);
        return;
      }

      const notifications = await this.registration.getNotifications();
      notifications.forEach((notification) => notification.close());
    } catch (error) {
      logger.error(
        `${notificationsPrefix} Error limpiando todas las notificaciones:`,
        error,
      );
    }
  }

  /**
   * Limpia recursos y cancela todas las notificaciones programadas
   */
  destroy(): void {
    try {
      this.cancelAllScheduledNotifications();
    } catch (error) {
      logger.error(
        `${notificationsPrefix} Error destruyendo instancia:`,
        error,
      );
    }
  }
}

// ========== INSTANCIA SINGLETON ==========

/**
 * Instancia global de PWANotifications
 */
export const pwaNotiifications = PWANotifications.getInstance();

// ========== HOOK REACT ==========

/**
 * Hook para acceder a notificaciones en componentes React
 */
export function usePWANotifications() {
  return {
    requestPermission: () => pwaNotiifications.requestPermission(),
    setupServiceWorker: () => pwaNotiifications.setupServiceWorker(),
    sendNotification: (config: NotificationConfig) =>
      pwaNotiifications.sendNotification(config),
    notifyLowStock: (product: ProductStockNotification) =>
      pwaNotiifications.notifyLowStock(product),
    notifyInstallationReminder: (installation: InstallationNotification) =>
      pwaNotiifications.notifyInstallationReminder(installation),
    notifyAttendanceReminder: () =>
      pwaNotiifications.notifyAttendanceReminder(),
    notifySaleCompleted: (sale: CompletedSaleNotification) =>
      pwaNotiifications.notifySaleCompleted(sale),
    scheduleRecurringNotifications: () =>
      pwaNotiifications.scheduleRecurringNotifications(),
    cancelScheduledNotification: (id: string) =>
      pwaNotiifications.cancelScheduledNotification(id),
    cancelAllScheduledNotifications: () =>
      pwaNotiifications.cancelAllScheduledNotifications(),
    clearNotifications: (tag?: string) =>
      pwaNotiifications.clearNotifications(tag),
    clearAllNotifications: () => pwaNotiifications.clearAllNotifications(),
    subscribeToPush: () => pwaNotiifications.subscribeToPush(),
  };
}

export default PWANotifications;
