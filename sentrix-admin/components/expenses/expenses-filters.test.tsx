import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import { ExpensesFilters } from "./expenses-filters";

function renderFilters(overrides: Partial<Parameters<typeof ExpensesFilters>[0]> = {}) {
  const callbacks = {
    onSearchChange: vi.fn(),
    onCategoryFilterChange: vi.fn(),
    onDateFilterChange: vi.fn(),
    onItemsPerPageChange: vi.fn(),
  };
  render(
    <ExpensesFilters
      search=""
      onSearchChange={callbacks.onSearchChange}
      categoryFilter="all"
      onCategoryFilterChange={callbacks.onCategoryFilterChange}
      dateFilter="all"
      onDateFilterChange={callbacks.onDateFilterChange}
      itemsPerPage={10}
      onItemsPerPageChange={callbacks.onItemsPerPageChange}
      categories={["Servicios", "Alquiler"]}
      {...overrides}
    />
  );
  return callbacks;
}

describe("ExpensesFilters", () => {
  it("types in the search input", () => {
    const callbacks = renderFilters();
    // Input controlado (search es prop): disparar el cambio con el valor completo
    fireEvent.change(screen.getByLabelText("Buscar:"), {
      target: { value: "internet" },
    });
    expect(callbacks.onSearchChange).toHaveBeenCalledWith("internet");
  });

  it("clears the search with the clear button", async () => {
    const user = userEvent.setup();
    const callbacks = renderFilters({ search: "internet" });
    await user.click(screen.getByRole("button", { name: "Limpiar búsqueda" }));
    expect(callbacks.onSearchChange).toHaveBeenCalledWith("");
  });

  it("does not render the clear button without search", () => {
    renderFilters();
    expect(screen.queryByRole("button", { name: "Limpiar búsqueda" })).not.toBeInTheDocument();
  });

  it("selects a category", async () => {
    const user = userEvent.setup();
    const callbacks = renderFilters();
    await user.click(screen.getAllByRole("combobox")[0]);
    await user.click(await screen.findByRole("option", { name: "Servicios" }));
    expect(callbacks.onCategoryFilterChange).toHaveBeenCalledWith("Servicios");
  });

  it("selects a date period", async () => {
    const user = userEvent.setup();
    const callbacks = renderFilters();
    await user.click(screen.getAllByRole("combobox")[1]);
    await user.click(await screen.findByRole("option", { name: "Hoy" }));
    expect(callbacks.onDateFilterChange).toHaveBeenCalledWith("today");
  });

  it("selects items per page", async () => {
    const user = userEvent.setup();
    const callbacks = renderFilters();
    await user.click(screen.getAllByRole("combobox")[2]);
    await user.click(await screen.findByRole("option", { name: "20 por página" }));
    expect(callbacks.onItemsPerPageChange).toHaveBeenCalledWith(20);
  });
});
