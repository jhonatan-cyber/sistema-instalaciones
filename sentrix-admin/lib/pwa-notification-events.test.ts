import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  notifyAttendanceReminder,
  notifyInstallationReminder,
  notifyLowStock,
  notifySaleCompleted,
} from "./pwa-notification-events";

describe("PWA notification events", () => {
  const sendNotification = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    sendNotification.mockResolvedValue(undefined);
  });

  it("builds stock warnings with an inventory action and interaction", async () => {
    await notifyLowStock(sendNotification, {
      name: "Cable",
      stock: 2,
      minStock: 5,
    });

    expect(sendNotification).toHaveBeenCalledWith(
      expect.objectContaining({
        title: "⚠️ Stock Bajo",
        body: "Cable: 2 unidades (mín: 5)",
        tag: "low-stock-Cable",
        requireInteraction: true,
        actions: expect.arrayContaining([
          expect.objectContaining({ action: "view-inventory" }),
        ]),
      }),
    );
  });

  it("rejects incomplete stock events before sending", async () => {
    await notifyLowStock(sendNotification, { name: "", stock: 2, minStock: 5 });

    expect(sendNotification).not.toHaveBeenCalled();
  });

  it("formats installation, attendance and sale events consistently", async () => {
    await notifyInstallationReminder(sendNotification, {
      id: "installation-1",
      client: "Cliente",
      date: "2026-12-11",
    });
    await notifyAttendanceReminder(sendNotification);
    await notifySaleCompleted(sendNotification, {
      id: "sale-1",
      total: 1250,
      client: "Cliente",
    });

    expect(
      sendNotification.mock.calls.map(([notification]) => notification.tag),
    ).toEqual([
      "installation-installation-1",
      "attendance-reminder",
      "sale-sale-1",
    ]);
    expect(sendNotification.mock.calls[0][0]).toMatchObject({
      data: { type: "installation", installationId: "installation-1" },
    });
    expect(sendNotification.mock.calls[2][0]).toMatchObject({
      title: "✅ Venta Completada",
      data: { type: "sale", saleId: "sale-1" },
    });
  });
});
