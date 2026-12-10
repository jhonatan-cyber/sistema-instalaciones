import { render, screen } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import type { Expense } from "@/lib/types";
import { ExpensesDialogs } from "./expenses-dialogs";

const expense: Expense = {
  id: "EXP-001",
  date: "2026-08-05",
  description: "Internet",
  amount: 150,
  category: "Servicios",
  responsibleUserId: "u1",
  createdAt: new Date(),
} as Expense;

vi.mock("./expense-form-dialog", () => ({
  ExpenseFormDialog: (props: any) => (
    <div data-testid="expense-form-dialog">
      <span data-testid="form-expense-id">{props.expense?.id ?? "null"}</span>
      <span data-testid="form-open">{String(props.open)}</span>
    </div>
  ),
}));

vi.mock("./expense-details-dialog", () => ({
  ExpenseDetailsDialog: (props: any) => (
    <div data-testid="expense-details-dialog">
      <span data-testid="details-expense-id">{props.expense?.id ?? "null"}</span>
      <span data-testid="details-open">{String(props.open)}</span>
    </div>
  ),
}));

vi.mock("@/components/ui/confirm-dialog", () => ({
  ConfirmDialog: ({ open, onConfirm, onOpenChange, title, confirmLabel, cancelLabel, children }: any) => (
    <div>
      <h4>{title}</h4>
      {open ? (
        <>
          {children}
          <button onClick={onConfirm}>{confirmLabel}</button>
          <button onClick={() => onOpenChange(false)}>{cancelLabel}</button>
        </>
      ) : null}
    </div>
  ),
}));

function renderDialogs(overrides: Partial<Parameters<typeof ExpensesDialogs>[0]> = {}) {
  const callbacks = {
    onFormOpenChange: vi.fn(),
    onFormSuccess: vi.fn(),
    onDeleteDialogOpenChange: vi.fn(),
    onDeleteConfirm: vi.fn(),
    onDetailsOpenChange: vi.fn(),
  };
  render(
    <ExpensesDialogs
      formOpen={false}
      onFormOpenChange={callbacks.onFormOpenChange}
      selectedExpense={null}
      onFormSuccess={callbacks.onFormSuccess}
      deleteDialogOpen={false}
      onDeleteDialogOpenChange={callbacks.onDeleteDialogOpenChange}
      onDeleteConfirm={callbacks.onDeleteConfirm}
      expenseToDelete={null}
      detailsOpen={false}
      onDetailsOpenChange={callbacks.onDetailsOpenChange}
      expenseToView={null}
      {...overrides}
    />
  );
  return callbacks;
}

describe("ExpensesDialogs", () => {
  it("passes open and expense to the form and details dialogs", () => {
    renderDialogs({
      formOpen: true,
      selectedExpense: expense,
      detailsOpen: true,
      expenseToView: expense,
    });
    expect(screen.getByTestId("expense-form-dialog")).toBeInTheDocument();
    expect(screen.getByTestId("form-open")).toHaveTextContent("true");
    expect(screen.getByTestId("form-expense-id")).toHaveTextContent("EXP-001");
    expect(screen.getByTestId("details-open")).toHaveTextContent("true");
    expect(screen.getByTestId("details-expense-id")).toHaveTextContent("EXP-001");
  });

  it("shows the delete confirmation with the expense id and confirms", async () => {
    const user = userEvent.setup();
    const callbacks = renderDialogs({ deleteDialogOpen: true, expenseToDelete: expense });
    expect(screen.getByText("¿Eliminar gasto?")).toBeInTheDocument();
    expect(screen.getByText("EXP-001")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Eliminar" }));
    expect(callbacks.onDeleteConfirm).toHaveBeenCalled();
  });

  it("closes the delete confirmation with cancel", async () => {
    const user = userEvent.setup();
    const callbacks = renderDialogs({ deleteDialogOpen: true, expenseToDelete: expense });
    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(callbacks.onDeleteDialogOpenChange).toHaveBeenCalledWith(false);
  });
});
