import { render, screen } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import type { Expense } from "@/lib/types";
import { ExpensesTable } from "./expenses-table";

function expenseFixture(overrides: Partial<Expense> = {}): Expense {
  return {
    id: "EXP-001",
    date: "2026-08-05",
    description: "Pago de Internet",
    amount: 150,
    category: "Servicios",
    responsibleUserId: "u1",
    responsible: { id: "u1", firstName: "Ana", lastName: "Lopez", role: "admin" } as any,
    branchName: "Sucursal Centro",
    notes: null,
    createdAt: new Date(),
    ...overrides,
  };
}

function renderTable(props: Partial<Parameters<typeof ExpensesTable>[0]> = {}) {
  const callbacks = {
    onEdit: vi.fn(),
    onDelete: vi.fn(),
    onView: vi.fn(),
  };
  render(
    <ExpensesTable
      expenses={props.expenses ?? []}
      isLoading={props.isLoading ?? false}
      search={props.search ?? ""}
      onEdit={callbacks.onEdit}
      onDelete={callbacks.onDelete}
      onView={callbacks.onView}
    />
  );
  return callbacks;
}

describe("ExpensesTable", () => {
  it("shows loading state", () => {
    renderTable({ isLoading: true });
    expect(screen.getByText("Cargando...")).toBeInTheDocument();
  });

  it("shows the default empty message", () => {
    renderTable();
    expect(screen.getByText("No hay gastos registrados")).toBeInTheDocument();
  });

  it("shows the search empty message", () => {
    renderTable({ search: "internet" });
    expect(
      screen.getByText("No se encontraron gastos que coincidan con tu búsqueda")
    ).toBeInTheDocument();
  });

  it("renders a row with formatted data and headers", () => {
    renderTable({ expenses: [expenseFixture()] });
    expect(screen.getByText("Fecha y Hora")).toBeInTheDocument();
    expect(screen.getByText("Descripción")).toBeInTheDocument();
    expect(screen.getByText("Categoría")).toBeInTheDocument();
    expect(screen.getByText("Pago de Internet")).toBeInTheDocument();
    expect(screen.getByText("Servicios")).toBeInTheDocument();
    expect(screen.getByText("Sucursal Centro")).toBeInTheDocument();
    expect(screen.getByText("Bs 150")).toBeInTheDocument();
  });

  it("falls back to 'Sin sucursal' without branch", () => {
    renderTable({ expenses: [expenseFixture({ branchName: undefined })] });
    expect(screen.getByText("Sin sucursal")).toBeInTheDocument();
  });

  it("highlights the search term in the description", () => {
    renderTable({ expenses: [expenseFixture()], search: "Internet" });
    const mark = document.querySelector("mark");
    expect(mark).toBeInTheDocument();
    expect(mark).toHaveTextContent("Internet");
  });

  it("triggers view, edit and delete actions", async () => {
    const user = userEvent.setup();
    const callbacks = renderTable({ expenses: [expenseFixture()] });
    const [view, edit, del] = screen.getAllByRole("button", { name: "" });
    await user.click(view);
    expect(callbacks.onView).toHaveBeenCalledWith(expect.objectContaining({ id: "EXP-001" }));
    await user.click(edit);
    expect(callbacks.onEdit).toHaveBeenCalledWith(expect.objectContaining({ id: "EXP-001" }));
    await user.click(del);
    expect(callbacks.onDelete).toHaveBeenCalledWith(expect.objectContaining({ id: "EXP-001" }));
  });
});
