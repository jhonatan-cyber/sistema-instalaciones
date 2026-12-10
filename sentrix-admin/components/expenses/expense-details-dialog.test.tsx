import { render, screen } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import type { Expense } from "@/lib/types";
import { ExpenseDetailsDialog } from "./expense-details-dialog";

const expense: Expense = {
  id: "EXP-001",
  date: "2026-08-05",
  description: "Pago de Internet",
  amount: 150,
  category: "Servicios",
  responsibleUserId: "u1",
  responsible: { id: "u1", firstName: "Ana", lastName: "Lopez", role: "admin" } as any,
  branchName: "Sucursal Centro",
  notes: "Factura de agosto",
  createdAt: new Date("2026-08-05T10:00:00"),
} as Expense;

describe("ExpenseDetailsDialog", () => {
  it("renders nothing without an expense", () => {
    const { container } = render(
      <ExpenseDetailsDialog open onOpenChange={vi.fn()} expense={null} />
    );
    expect(container.firstChild).toBeNull();
  });

  it("renders the full details of the expense", () => {
    render(<ExpenseDetailsDialog open onOpenChange={vi.fn()} expense={expense} />);
    expect(screen.getByText("Detalles del Gasto")).toBeInTheDocument();
    expect(screen.getByText("Pago de Internet")).toBeInTheDocument();
    expect(screen.getByText("Monto")).toBeInTheDocument();
    expect(screen.getByText("Bs 150")).toBeInTheDocument();
    expect(screen.getByText("Categoría")).toBeInTheDocument();
    expect(screen.getByText("Servicios")).toBeInTheDocument();
    expect(screen.getByText("Responsable")).toBeInTheDocument();
    expect(screen.getByText("Ana Lopez")).toBeInTheDocument();
    expect(screen.getByText("Sucursal")).toBeInTheDocument();
    expect(screen.getByText("Sucursal Centro")).toBeInTheDocument();
    expect(screen.getByText("Notas")).toBeInTheDocument();
    expect(screen.getByText("Factura de agosto")).toBeInTheDocument();
    expect(screen.getByText(/Registrado el/)).toBeInTheDocument();
  });

  it("falls back to 'No asignado' without a responsible", () => {
    render(
      <ExpenseDetailsDialog
        open
        onOpenChange={vi.fn()}
        expense={{ ...expense, responsible: undefined, branchName: undefined, notes: null }}
      />
    );
    expect(screen.getByText("No asignado")).toBeInTheDocument();
    expect(screen.queryByText("Sucursal")).not.toBeInTheDocument();
    expect(screen.queryByText("Notas")).not.toBeInTheDocument();
  });

  it("closes with the Cerrar button", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(<ExpenseDetailsDialog open onOpenChange={onOpenChange} expense={expense} />);
    await user.click(screen.getByRole("button", { name: "Cerrar" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
