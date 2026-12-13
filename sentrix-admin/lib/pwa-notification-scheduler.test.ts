import { afterEach, describe, expect, it, vi } from "vitest";
import { PWANotificationScheduler } from "./pwa-notification-scheduler";

describe("PWA notification scheduler", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("schedules weekday reminders and cancels them by id or as a group", () => {
    vi.useFakeTimers();
    const sendNotification = vi.fn().mockResolvedValue(undefined);
    const scheduler = new PWANotificationScheduler(sendNotification);

    scheduler.scheduleRecurringNotifications();
    expect(vi.getTimerCount()).toBe(2);

    scheduler.cancelScheduledNotification("attendance-morning");
    expect(vi.getTimerCount()).toBe(1);

    scheduler.cancelAllScheduledNotifications();
    expect(vi.getTimerCount()).toBe(0);
  });
});
