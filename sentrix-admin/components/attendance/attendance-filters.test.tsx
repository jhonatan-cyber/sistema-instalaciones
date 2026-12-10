import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { AttendanceFilters } from "./attendance-filters";

const baseProps = {
  search: "",
  onSearchChange: vi.fn(),
  statusFilter: "all",
  onStatusFilterChange: vi.fn(),
  dateFilter: "all",
  onDateFilterChange: vi.fn(),
  itemsPerPage: 10,
  onItemsPerPageChange: vi.fn(),
};

describe("AttendanceFilters", () => {
  it("busca por texto y muestra el placeholder de admin", async () => {
    const user = userEvent.setup();
    const onSearchChange = vi.fn();
    render(
      <AttendanceFilters
        {...baseProps}
        onSearchChange={onSearchChange}
        isAdmin
      />
    );
    expect(screen.getByPlaceholderText("Buscar empleado...")).toBeInTheDocument();
    await user.type(screen.getByPlaceholderText("Buscar empleado..."), "ana");
    expect(onSearchChange).toHaveBeenCalledWith("a");
  });

  it("muestra placeholder de no-admin", () => {
    render(<AttendanceFilters {...baseProps} />);
    expect(screen.getByPlaceholderText("Buscar registros...")).toBeInTheDocument();
  });

  it("limpia la búsqueda con el botón X", async () => {
    const user = userEvent.setup();
    const onSearchChange = vi.fn();
    render(
      <AttendanceFilters
        {...baseProps}
        search="ana"
        onSearchChange={onSearchChange}
      />
    );
    await user.click(screen.getByRole("button", { name: "Limpiar búsqueda" }));
    expect(onSearchChange).toHaveBeenCalledWith("");
  });

  it("cambia el filtro de estado", async () => {
    const user = userEvent.setup();
    const onStatusFilterChange = vi.fn();
    render(
      <AttendanceFilters
        {...baseProps}
        onStatusFilterChange={onStatusFilterChange}
      />
    );
    await user.click(screen.getAllByRole("combobox")[0]);
    await user.click(await screen.findByRole("option", { name: "Presentes" }));
    expect(onStatusFilterChange).toHaveBeenCalledWith("present");
  });

  it("cambia la cantidad de registros por página", async () => {
    const user = userEvent.setup();
    const onItemsPerPageChange = vi.fn();
    render(
      <AttendanceFilters
        {...baseProps}
        onItemsPerPageChange={onItemsPerPageChange}
      />
    );
    await user.click(screen.getAllByRole("combobox")[1]);
    await user.click(await screen.findByRole("option", { name: "20 registros" }));
    expect(onItemsPerPageChange).toHaveBeenCalledWith(20);
  });

  it("cambia el rango de fecha", async () => {
    const user = userEvent.setup();
    const onDateFilterChange = vi.fn();
    render(
      <AttendanceFilters {...baseProps} onDateFilterChange={onDateFilterChange} />
    );
    await user.click(screen.getAllByRole("combobox")[2]);
    await user.click(await screen.findByRole("option", { name: "Este mes" }));
    expect(onDateFilterChange).toHaveBeenCalledWith("thisMonth");
  });

  it("muestra el filtro de empleado solo para admin con usuarios", async () => {
    const user = userEvent.setup();
    const onUserFilterChange = vi.fn();
    render(
      <AttendanceFilters
        {...baseProps}
        isAdmin
        users={[
          { id: "u1", firstName: "Ana", lastName: "Gómez" },
          { id: "u2", firstName: "Luis", lastName: "Pérez" },
        ] as any}
        onUserFilterChange={onUserFilterChange}
      />
    );
    await user.click(screen.getAllByRole("combobox")[0]);
    await user.click(await screen.findByRole("option", { name: "Ana Gómez" }));
    expect(onUserFilterChange).toHaveBeenCalledWith("u1");
  });

  it("no muestra el filtro de empleado sin usuarios", () => {
    render(<AttendanceFilters {...baseProps} isAdmin users={[]} />);
    expect(screen.queryByText("Empleado")).not.toBeInTheDocument();
  });

  it("no muestra el filtro de empleado para no-admin", () => {
    render(
      <AttendanceFilters
        {...baseProps}
        users={[{ id: "u1", firstName: "Ana", lastName: "Gómez" }] as any}
      />
    );
    expect(screen.queryByText("Empleado")).not.toBeInTheDocument();
  });

  it("responde a cambios controlados del input de búsqueda", () => {
    const onSearchChange = vi.fn();
    render(
      <AttendanceFilters {...baseProps} onSearchChange={onSearchChange} />
    );
    fireEvent.change(screen.getByPlaceholderText("Buscar registros..."), {
      target: { value: "luis" },
    });
    expect(onSearchChange).toHaveBeenCalledWith("luis");
  });
});
