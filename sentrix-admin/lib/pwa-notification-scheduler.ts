import { logger } from "@/lib/server/logger";
import type {
  NotificationConfig,
  NotificationSchedule,
} from "./pwa-notification-types";

const notificationsPrefix = "🔔 PWANotifications";
type NotificationSender = (config: NotificationConfig) => Promise<void>;

export class PWANotificationScheduler {
  private readonly scheduledNotifications = new Map<string, NodeJS.Timeout>();

  constructor(private readonly sendNotification: NotificationSender) {}

  scheduleRecurringNotifications(): void {
    try {
      this.scheduleNotificationRecurring(
        "attendance-morning",
        {
          title: "🌅 Buenos días",
          body: "Recuerda registrar tu entrada",
          tag: "attendance-morning",
        },
        { hour: 8, minute: 0, weekdays: [1, 2, 3, 4, 5] },
      );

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

  private scheduleNotificationRecurring(
    id: string,
    config: NotificationConfig,
    schedule: NotificationSchedule,
  ): void {
    try {
      if (this.scheduledNotifications.has(id)) {
        clearTimeout(this.scheduledNotifications.get(id)!);
      }

      const nextTime = this.calculateNextNotificationTime(schedule);
      const timeUntilNotification = nextTime.getTime() - Date.now();

      const timeoutId = setTimeout(async () => {
        try {
          await this.sendNotification(config);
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

  private calculateNextNotificationTime(schedule: NotificationSchedule): Date {
    const now = new Date();
    const nextTime = new Date();
    nextTime.setHours(schedule.hour, schedule.minute, 0, 0);

    if (nextTime <= now) {
      nextTime.setDate(nextTime.getDate() + 1);
    }

    if (schedule.weekdays && schedule.weekdays.length > 0) {
      while (!schedule.weekdays.includes(nextTime.getDay())) {
        nextTime.setDate(nextTime.getDate() + 1);
      }
    }

    return nextTime;
  }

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
}
