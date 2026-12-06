import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { WithdrawalsFilters } from "./withdrawals-filters";

function renderFilters(overrides: Partial<Parameters<typeof WithdrawalsFilters>[0]> = {}) {
  const callbacks = {
    setSearchQuery: vi.fn(),
    setUserFilter: vi.fn(),
    setBranchFilter: vi.fn(),
    setDateFrom: vi.fn(),
    setDateTo: vi.fn(),
    setItemsPerPage: vi.fn(),
  };
  render(
    <WithdrawalsFilters
      searchQuery=""
      setSearchQuery={callbacks.setSearchQuery}
      userFilter="all"
      setUserFilter={callbacks.setUserFilter}
      branchFilter="all"
      setBranchFilter={callbacks.setBranchFilter}
      dateFrom={undefined}
      setDateFrom={callbacks.setDateFrom}
      dateTo={undefined}
      setDateTo={callbacks.setDateTo}
      itemsPerPage={10}
      setItemsPerPage={callbacks.setItemsPerPage}
      users={[
        { id: "u1", firstName: "Ana", lastName: "Gómez" },
        { id: "u2", firstName: "Luis", lastName: "Pérez" },
      ] as any}
      branches={[
        { id: "b1", name: "Sucursal Centro", active: true },
        { id: "b2", name: "Sucursal Norte", active: true },
      ] as any}
      {...overrides}
    />
  );
  return callbacks;
}

describe("WithdrawalsFilters", () => {
  it("busca por texto", () => {
    const callbacks = renderFilters();
    // Input controlado (searchQuery es prop): disparar el cambio con el valor completo
    fireEvent.change(screen.getByLabelText("Buscar:"), {
      target: { value: "cámara" },
    });
    expect(callbacks.setSearchQuery).toHaveBeenCalledWith("cámara");
  });

  it("limpia la búsqueda con el botón X", async () => {
    const user = userEvent.setup();
    const callbacks = renderFilters({ searchQuery: "cámara" });
    await user.click(screen.getByRole("button", { name: "Limpiar búsqueda" }));
    expect(callbacks.setSearchQuery).toHaveBeenCalledWith("");
  });

  it("no muestra el botón limpiar sin búsqueda", () => {
    renderFilters();
    expect(
      screen.queryByRole("button", { name: "Limpiar búsqueda" })
    ).not.toBeInTheDocument();
  });

  it("muestra los placeholders de fecha sin valores", () => {
    renderFilters();
    expect(screen.getByText("Fecha inicio")).toBeInTheDocument();
    expect(screen.getByText("Fecha fin")).toBeInTheDocument();
  });

  it("muestra las fechas formateadas y permite limpiarlas", async () => {
    const user = userEvent.setup();
    const callbacks = renderFilters({
      // Constructor local para evitar el desfase de TZ del parseo de strings
      dateFrom: new Date(2026, 7, 5),
      dateTo: new Date(2026, 7, 10),
    });
    expect(screen.getByText("05/08/2026")).toBeInTheDocument();
    expect(screen.getByText("10/08/2026")).toBeInTheDocument();

    // La X de limpieza vive dentro del botón de fecha (stopPropagation);
    // fireEvent.click porque userEvent hace hit-testing sobre el botón padre
    const fromButton = screen.getByRole("button", { name: /05\/08\/2026/ });
    fireEvent.click(fromButton.querySelector("svg.lucide-x")!);
    expect(callbacks.setDateFrom).toHaveBeenCalledWith(undefined);
  });

  it("filtra por usuario", async () => {
    const user = userEvent.setup();
    const callbacks = renderFilters();
    await user.click(screen.getAllByRole("combobox")[0]);
    await user.click(await screen.findByRole("option", { name: "Ana Gómez" }));
    expect(callbacks.setUserFilter).toHaveBeenCalledWith("u1");
  });

  it("filtra por sucursal", async () => {
    const user = userEvent.setup();
    const callbacks = renderFilters();
    await user.click(screen.getAllByRole("combobox")[1]);
    await user.click(await screen.findByRole("option", { name: "Sucursal Norte" }));
    expect(callbacks.setBranchFilter).toHaveBeenCalledWith("b2");
  });

  it("cambia los registros por página", async () => {
    const user = userEvent.setup();
    const callbacks = renderFilters();
    await user.click(screen.getAllByRole("combobox")[2]);
    await user.click(await screen.findByRole("option", { name: "20 por página" }));
    expect(callbacks.setItemsPerPage).toHaveBeenCalledWith(20);
  });

  it("abre el calendario de fecha desde y selecciona un día", async () => {
    const user = userEvent.setup();
    const callbacks = renderFilters();
    await user.click(screen.getByText("Fecha inicio"));
    // Los días del mes actual no tienen data-outside en su <td> padre
    await waitFor(() => expect(document.querySelector("button[data-day]")).not.toBeNull());
    const dayButton = Array.from(document.querySelectorAll("button[data-day]")).find(
      (b) => b.closest("td")?.getAttribute("data-outside") !== "true"
    ) as HTMLElement;
    fireEvent.click(dayButton);
    expect(callbacks.setDateFrom).toHaveBeenCalled();
  });
});
