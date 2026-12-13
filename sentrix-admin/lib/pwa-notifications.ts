import { logger } from "@/lib/server/logger";

import { incrementAppBadge } from "./app-badges";
import {
  notifyAttendanceReminder as buildAttendanceReminder,
  notifyInstallationReminder as buildInstallationReminder,
  notifyLowStock as buildLowStockNotification,
  notifySaleCompleted as buildSaleCompletedNotification,
} from "./pwa-notification-events";
import { PWANotificationScheduler } from "./pwa-notification-scheduler";
import { PWAPushSubscriptionManager } from "./pwa-push-subscription";
import type {
  CompletedSaleNotification,
  ExtendedNotificationOptions,
  InstallationNotification,
  NotificationConfig,
  ProductStockNotification,
} from "./pwa-notification-types";

export type {
  CompletedSaleNotification,
  ExtendedNotificationOptions,
  InstallationNotification,
  NotificationAction,
  NotificationConfig,
  NotificationSchedule,
  ProductStockNotification,
} from "./pwa-notification-types";

const CONFIG = {
  NOTIFICATIONS_PREFIX: "🔔",
  DEFAULT_ICON: "/icons/manifest-icon-192.maskable.png",
  DEFAULT_BADGE: "/icons/favicon-196.png",
  VIBRATE_PATTERN: [200, 100, 200],
} as const;

const notificationsPrefix = `${CONFIG.NOTIFICATIONS_PREFIX} PWANotifications`;

class PWANotifications {
  private static instance: PWANotifications;
  private readonly scheduler: PWANotificationScheduler;
  private readonly pushSubscriptionManager: PWAPushSubscriptionManager;

  constructor() {
    this.scheduler = new PWANotificationScheduler((config) =>
      this.sendNotification(config),
    );
    this.pushSubscriptionManager = new PWAPushSubscriptionManager();
  }

  static getInstance(): PWANotifications {
    if (!PWANotifications.instance) {
      PWANotifications.instance = new PWANotifications();
    }
    return PWANotifications.instance;
  }

  async requestPermission(): Promise<NotificationPermission> {
    try {
      if (!("Notification" in window)) {
        throw new Error("Este navegador no soporta notificaciones");
      }

      if (Notification.permission === "granted") {
        return "granted";
      }

      if (Notification.permission === "denied") {
        logger.warn(`${notificationsPrefix} Permisos denegados por el usuario`);
        return "denied";
      }
      const permission = await Notification.requestPermission();
      return permission;
    } catch (error) {
      logger.error(`${notificationsPrefix} Error solicitando permisos:`, error);
      throw error;
    }
  }

  async setupServiceWorker(): Promise<void> {
    return this.pushSubscriptionManager.setupServiceWorker();
  }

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

      const registration = this.pushSubscriptionManager.getRegistration();
      if (registration) {
        await registration.showNotification(config.title, {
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
        new Notification(config.title, {
          body: config.body,
          icon,
          tag: config.tag,
          data: config.data,
        });
      }

      await incrementAppBadge();
    } catch (error) {
      logger.error(
        `${notificationsPrefix} Error enviando notificación:`,
        error,
      );
      throw error;
    }
  }

  async notifyLowStock(product: ProductStockNotification): Promise<void> {
    return buildLowStockNotification(
      (config) => this.sendNotification(config),
      product,
    );
  }

  async notifyInstallationReminder(
    installation: InstallationNotification,
  ): Promise<void> {
    return buildInstallationReminder(
      (config) => this.sendNotification(config),
      installation,
    );
  }

  async notifyAttendanceReminder(): Promise<void> {
    return buildAttendanceReminder((config) => this.sendNotification(config));
  }

  async notifySaleCompleted(sale: CompletedSaleNotification): Promise<void> {
    return buildSaleCompletedNotification(
      (config) => this.sendNotification(config),
      sale,
    );
  }

  scheduleRecurringNotifications(): void {
    this.scheduler.scheduleRecurringNotifications();
  }

  cancelScheduledNotification(id: string): void {
    this.scheduler.cancelScheduledNotification(id);
  }

  cancelAllScheduledNotifications(): void {
    this.scheduler.cancelAllScheduledNotifications();
  }

  async subscribeToPush(): Promise<boolean> {
    return this.pushSubscriptionManager.subscribeToPush();
  }

  async clearNotifications(tag?: string): Promise<void> {
    try {
      const registration = this.pushSubscriptionManager.getRegistration();
      if (!registration) {
        logger.warn(`${notificationsPrefix} Service Worker no disponible`);
        return;
      }

      const notifications = await registration.getNotifications({ tag });
      notifications.forEach((notification) => notification.close());
    } catch (error) {
      logger.error(
        `${notificationsPrefix} Error limpiando notificaciones:`,
        error,
      );
    }
  }

  async clearAllNotifications(): Promise<void> {
    try {
      const registration = this.pushSubscriptionManager.getRegistration();
      if (!registration) {
        logger.warn(`${notificationsPrefix} Service Worker no disponible`);
        return;
      }

      const notifications = await registration.getNotifications();
      notifications.forEach((notification) => notification.close());
    } catch (error) {
      logger.error(
        `${notificationsPrefix} Error limpiando todas las notificaciones:`,
        error,
      );
    }
  }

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

export const pwaNotiifications = PWANotifications.getInstance();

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
