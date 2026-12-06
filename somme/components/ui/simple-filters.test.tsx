import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { SimpleFilters } from "./simple-filters";

function renderFilters(overrides: Partial<Parameters<typeof SimpleFilters>[0]> = {}) {
  const callbacks = {
    onSearchChange: vi.fn(),
    onItemsPerPageChange: vi.fn(),
  };
  render(
    <SimpleFilters
      search=""
      onSearchChange={callbacks.onSearchChange}
      itemsPerPage={10}
      onItemsPerPageChange={callbacks.onItemsPerPageChange}
      {...overrides}
    />
  );
  return callbacks;
}

describe("SimpleFilters", () => {
  it("renderiza las variantes móvil y desktop del buscador", () => {
    renderFilters();
    // Dos inputs con label "Buscar:" (móvil + desktop)
    expect(screen.getAllByLabelText("Buscar:")).toHaveLength(2);
    expect(screen.getAllByPlaceholderText("Buscar...")).toHaveLength(2);
  });

  it("usa el placeholder personalizado", () => {
    renderFilters({ searchPlaceholder: "Filtrar..." });
    expect(screen.getAllByPlaceholderText("Filtrar...")).toHaveLength(2);
  });

  it("busca desde cualquiera de los dos inputs", () => {
    const callbacks = renderFilters();
    const [mobileInput, desktopInput] = screen.getAllByLabelText("Buscar:");
    fireEvent.change(mobileInput, { target: { value: "ana" } });
    expect(callbacks.onSearchChange).toHaveBeenCalledWith("ana");
    fireEvent.change(desktopInput, { target: { value: "luis" } });
    expect(callbacks.onSearchChange).toHaveBeenCalledWith("luis");
  });

  it("limpia la búsqueda con la X en ambas variantes", async () => {
    const user = userEvent.setup();
    const callbacks = renderFilters({ search: "ana" });
    const clearButtons = screen.getAllByRole("button", { name: "Limpiar busqueda" });
    expect(clearButtons).toHaveLength(2);
    await user.click(clearButtons[0]);
    expect(callbacks.onSearchChange).toHaveBeenCalledWith("");
  });

  it("no muestra la X sin búsqueda", () => {
    renderFilters();
    expect(
      screen.queryByRole("button", { name: "Limpiar busqueda" })
    ).not.toBeInTheDocument();
  });

  it("cambia los registros por página desde ambos selects", async () => {
    const user = userEvent.setup();
    const callbacks = renderFilters();
    const comboboxes = screen.getAllByRole("combobox");
    expect(comboboxes).toHaveLength(2);

    await user.click(comboboxes[0]);
    await user.click(await screen.findByRole("option", { name: "20 por pagina" }));
    expect(callbacks.onItemsPerPageChange).toHaveBeenCalledWith(20);
  });
});
