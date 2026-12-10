import { render, screen } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import type { Expense } from "@/lib/types";
import { ExpensesMobileView } from "./expenses-mobile-view";

function expenseFixture(overrides: Partial<Expense> = {}): Expense {
  return {
    id: "EXP-001",
    date: "2026-08-05",
    description: "Pago de Internet",
    amount: 150,
    category: "Servicios",
    responsibleUserId: "u1",
    branchName: "Sucursal Centro",
    notes: null,
    createdAt: new Date(),
    ...overrides,
  };
}

function renderMobile(props: Partial<Parameters<typeof ExpensesMobileView>[0]> = {}) {
  const callbacks = {
    onEdit: vi.fn(),
    onDelete: vi.fn(),
    onView: vi.fn(),
  };
  render(
    <ExpensesMobileView
      expenses={props.expenses ?? []}
      isLoading={props.isLoading ?? false}
      search={props.search ?? ""}
      onEdit={callbacks.onEdit}
      onDelete={callbacks.onDelete}
      onView={callbacks.onView}
      canEdit={props.canEdit ?? true}
      canDelete={props.canDelete ?? true}
      canViewDetails={props.canViewDetails ?? true}
    />
  );
  return callbacks;
}

describe("ExpensesMobileView", () => {
  it("shows loading state", () => {
    renderMobile({ isLoading: true });
    expect(screen.getByText("Cargando...")).toBeInTheDocument();
  });

  it("shows the empty state", () => {
    renderMobile();
    expect(screen.getByText("No hay gastos registrados")).toBeInTheDocument();
  });

  it("shows the search empty state", () => {
    renderMobile({ search: "internet" });
    expect(
      screen.getByText("No se encontraron gastos que coincidan con tu búsqueda")
    ).toBeInTheDocument();
  });

  it("renders a card with category, amount, branch and notes", () => {
    renderMobile({
      expenses: [expenseFixture({ notes: "Factura de agosto" })],
    });
    expect(screen.getByText("Pago de Internet")).toBeInTheDocument();
    expect(screen.getByText("Servicios")).toBeInTheDocument();
    expect(screen.getByText("Bs 150")).toBeInTheDocument();
    expect(screen.getByText("Sucursal Centro")).toBeInTheDocument();
    expect(screen.getByText("Factura de agosto")).toBeInTheDocument();
  });

  it("does not render branch or notes when absent", () => {
    renderMobile({ expenses: [expenseFixture({ branchName: undefined, notes: null })] });
    expect(screen.queryByText("Sucursal Centro")).not.toBeInTheDocument();
  });

  it("highlights the search term in description and notes", () => {
    renderMobile({
      expenses: [expenseFixture({ notes: "Abono internet" })],
      search: "internet",
    });
    const marks = document.querySelectorAll("mark");
    expect(marks.length).toBe(2);
    expect(marks[0]).toHaveTextContent("Internet");
  });

  it("opens dropdown and triggers view, edit and delete", async () => {
    const user = userEvent.setup();
    const callbacks = renderMobile({ expenses: [expenseFixture()] });

    await user.click(screen.getByRole("button", { name: "Más acciones" }));
    await user.click(await screen.findByText("Ver detalles"));
    expect(callbacks.onView).toHaveBeenCalledWith(
      expect.objectContaining({ id: "EXP-001" })
    );

    await user.click(screen.getByRole("button", { name: "Más acciones" }));
    await user.click(await screen.findByText("Editar"));
    expect(callbacks.onEdit).toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Más acciones" }));
    await user.click(await screen.findByText("Eliminar"));
    expect(callbacks.onDelete).toHaveBeenCalled();
  });

  it("hides actions without permissions", async () => {
    const user = userEvent.setup();
    renderMobile({
      expenses: [expenseFixture()],
      canViewDetails: false,
      canEdit: false,
      canDelete: false,
    });

    await user.click(screen.getByRole("button", { name: "Más acciones" }));
    expect(screen.queryByText("Ver detalles")).not.toBeInTheDocument();
    expect(screen.queryByText("Editar")).not.toBeInTheDocument();
    expect(screen.queryByText("Eliminar")).not.toBeInTheDocument();
  });
});
