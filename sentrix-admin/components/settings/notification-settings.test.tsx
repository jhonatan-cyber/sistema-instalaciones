import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NotificationSettings } from "./notification-settings";

const mocks = vi.hoisted(() => ({
  role: { name: "Admin" },
  requestPermission: vi.fn(),
  subscribeToPush: vi.fn(),
  toastSuccess: vi.fn(),
  toastWarning: vi.fn(),
  toastError: vi.fn(),
}));

vi.mock("@/lib/auth-context", () => ({
  useAuth: () => ({ user: { role: mocks.role } }),
}));
vi.mock("@/lib/pwa-notifications", () => ({
  usePWANotifications: () => ({
    requestPermission: mocks.requestPermission,
    subscribeToPush: mocks.subscribeToPush,
  }),
}));
vi.mock("sonner", () => ({
  toast: {
    success: mocks.toastSuccess,
    warning: mocks.toastWarning,
    error: mocks.toastError,
  },
}));

describe("NotificationSettings", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    mocks.role = { name: "Admin" };
    mocks.requestPermission.mockResolvedValue("granted");
    mocks.subscribeToPush.mockResolvedValue(true);
  });

  it("persists the selected settings and requests browser permission", async () => {
    render(<NotificationSettings />);

    expect(
      screen.getAllByText("Notificaciones de escritorio").length,
    ).toBeGreaterThan(0);
    fireEvent.click(
      screen.getByRole("button", { name: "Guardar configuracion" }),
    );

    await waitFor(() => expect(mocks.requestPermission).toHaveBeenCalledOnce());
    expect(mocks.toastSuccess).toHaveBeenCalledWith(
      "Notificaciones configuradas",
      expect.objectContaining({ description: expect.any(String) }),
    );
    expect(
      JSON.parse(localStorage.getItem("notificationSettings") || "{}"),
    ).toMatchObject({
      desktopEnabled: true,
      notifications: { sales: true, installations: true, security: true },
    });
  });

  it("limits and persists notification types for installer roles", async () => {
    mocks.role = { name: "Instalador" };
    localStorage.setItem(
      "notificationSettings",
      JSON.stringify({
        notifications: {
          sales: true,
          installations: true,
          purchases: true,
          inventory: true,
          clients: true,
          reports: true,
          system: true,
          security: true,
        },
      }),
    );

    render(<NotificationSettings />);

    expect(screen.getAllByText("Instalaciones").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Sistema").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Seguridad").length).toBeGreaterThan(0);
    expect(screen.queryByText("Ventas")).not.toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: "Guardar configuracion" }),
    );
    await waitFor(() => expect(mocks.toastSuccess).toHaveBeenCalled());

    const saved = JSON.parse(
      localStorage.getItem("notificationSettings") || "{}",
    );
    expect(saved.notifications).toMatchObject({
      installations: true,
      system: true,
      security: true,
      sales: false,
      purchases: false,
      inventory: false,
      clients: false,
      reports: false,
    });
  });
});
