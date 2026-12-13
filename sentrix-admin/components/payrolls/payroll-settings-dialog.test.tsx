import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PayrollSettingsDialog } from "./payroll-settings-dialog";

const mocks = vi.hoisted(() => ({
  apiFetchJson: vi.fn(),
  toastError: vi.fn(),
  toastSuccess: vi.fn(),
}));

vi.mock("@/lib/api-config", () => ({ apiFetchJson: mocks.apiFetchJson }));
vi.mock("sonner", () => ({
  toast: { error: mocks.toastError, success: mocks.toastSuccess },
}));

const existingSettings = {
  userId: "user-1",
  salaryType: "monthly",
  baseSalary: 1200,
  hourlyRate: 40,
  standardHoursPerDay: 8,
  standardDaysPerWeek: 5,
  overtimeEnabled: true,
  overtimeMultiplier: 1.5,
  salesCommissionRate: 0,
  installCommissionRate: 0,
  taxRate: 0,
  socialSecurityRate: 0,
  transportAllowance: 50,
  foodAllowance: 40,
};

describe("PayrollSettingsDialog", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.apiFetchJson.mockImplementation((path: string) => {
      if (path === "/api/users") {
        return Promise.resolve([
          { id: "user-1", firstName: "Ada", lastName: "Lovelace" },
          { id: "user-2", firstName: "Grace", lastName: "Hopper" },
        ]);
      }
      if (path === "/api/payroll-settings/user-1") {
        return Promise.resolve(existingSettings);
      }
      if (path === "/api/payroll-settings/user-2") {
        return Promise.reject(new Error("not found"));
      }
      return Promise.resolve({});
    });
  });

  it("loads an employee's settings and patches the edited configuration", async () => {
    const onSuccess = vi.fn();
    const onOpenChange = vi.fn();
    const user = userEvent.setup();
    render(
      <PayrollSettingsDialog
        open
        onOpenChange={onOpenChange}
        onSuccess={onSuccess}
      />,
    );

    expect(
      await screen.findByRole("heading", { name: "Configuración de Planilla" }),
    ).toBeInTheDocument();
    await user.click(screen.getAllByRole("combobox")[0]);
    await user.click(
      await screen.findByRole("option", { name: "Ada Lovelace" }),
    );
    await waitFor(() =>
      expect(mocks.apiFetchJson).toHaveBeenCalledWith(
        "/api/payroll-settings/user-1",
      ),
    );
    await waitFor(() =>
      expect(mocks.apiFetchJson).toHaveBeenCalledWith(
        "/api/payroll-settings/user-1",
      ),
    );
    const salaryInput = screen.getAllByRole("spinbutton")[0];
    expect(salaryInput).toHaveValue(1200);
    fireEvent.change(salaryInput, {
      target: { value: "2500" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Guardar" }));

    await waitFor(() =>
      expect(mocks.apiFetchJson).toHaveBeenCalledWith(
        "/api/payroll-settings/user-1",
        expect.objectContaining({ method: "PATCH" }),
      ),
    );
    const saveCall = mocks.apiFetchJson.mock.calls.find(
      ([path, options]) =>
        path === "/api/payroll-settings/user-1" && options?.method === "PATCH",
    );
    expect(JSON.parse(saveCall?.[1].body as string).baseSalary).toBe(2500);
    expect(onSuccess).toHaveBeenCalledOnce();
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("creates a default configuration when the employee has no saved settings", async () => {
    const onSuccess = vi.fn();
    const user = userEvent.setup();

    render(
      <PayrollSettingsDialog
        open
        onOpenChange={vi.fn()}
        onSuccess={onSuccess}
      />,
    );

    expect(
      await screen.findByRole("heading", { name: "Configuración de Planilla" }),
    ).toBeInTheDocument();
    await user.click(screen.getAllByRole("combobox")[0]);
    await user.click(
      await screen.findByRole("option", { name: "Grace Hopper" }),
    );
    await waitFor(() =>
      expect(mocks.apiFetchJson).toHaveBeenCalledWith(
        "/api/payroll-settings/user-2",
      ),
    );
    fireEvent.click(screen.getByRole("button", { name: "Guardar" }));

    await waitFor(() =>
      expect(mocks.apiFetchJson).toHaveBeenCalledWith(
        "/api/payroll-settings",
        expect.objectContaining({ method: "POST" }),
      ),
    );
    const createCall = mocks.apiFetchJson.mock.calls.find(
      ([path, options]) =>
        path === "/api/payroll-settings" && options?.method === "POST",
    );
    expect(JSON.parse(createCall?.[1].body as string)).toMatchObject({
      userId: "user-2",
      baseSalary: 0,
      hourlyRate: 0,
    });
    expect(onSuccess).toHaveBeenCalledOnce();
  });
});
