import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PayrollFormDialog } from "./payroll-form-dialog";
import type { Payroll } from "@/lib/types";

const mocks = vi.hoisted(() => ({ apiFetchJson: vi.fn() }));

vi.mock("@/lib/api-config", () => ({ apiFetchJson: mocks.apiFetchJson }));

const payroll: Payroll = {
  id: "payroll-1",
  userId: "user-1",
  periodStart: "2026-03-01T12:00:00.000Z",
  periodEnd: "2026-03-15T12:00:00.000Z",
  baseSalary: 1200,
  hoursWorked: 10,
  hourlyRate: 40,
  overtimeHours: 2,
  overtimeRate: 60,
  salesCommissions: 30,
  installCommissions: 20,
  bonuses: 50,
  deductions: 100,
  grossPay: 1900,
  netPay: 1800,
  type: "monthly",
  status: "approved",
  createdAt: new Date("2026-03-17T12:00:00.000Z"),
  updatedAt: new Date("2026-03-17T12:00:00.000Z"),
};

describe("PayrollFormDialog", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.apiFetchJson.mockResolvedValue([]);
  });

  it("renders the new payroll form with the default period", async () => {
    render(
      <PayrollFormDialog open onOpenChange={vi.fn()} onSuccess={vi.fn()} />,
    );

    expect(
      await screen.findByRole("heading", { name: "Nueva Planilla" }),
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(mocks.apiFetchJson).toHaveBeenCalledWith("/api/users"),
    );
    expect(
      screen.getByLabelText<HTMLInputElement>("Periodo inicio *").value,
    ).toMatch(/^\d{4}-\d{2}-01$/);
    expect(
      screen.getByLabelText<HTMLInputElement>("Periodo fin *").value,
    ).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("loads existing payroll fields into edit mode", async () => {
    render(
      <PayrollFormDialog
        open
        payroll={payroll}
        onOpenChange={vi.fn()}
        onSuccess={vi.fn()}
      />,
    );

    expect(
      await screen.findByRole("heading", { name: "Editar Planilla" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Periodo inicio *")).toHaveValue("2026-03-01");
    expect(screen.getByLabelText("Periodo fin *")).toHaveValue("2026-03-15");
    expect(screen.getByLabelText("Salario base")).toHaveValue(1200);
  });
});
