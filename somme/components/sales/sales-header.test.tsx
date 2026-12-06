import { render, screen } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import { SalesHeader } from "./sales-header";

describe("SalesHeader", () => {
  it("renders title and subtitle", () => {
    render(<SalesHeader onCreateNew={vi.fn()} onExport={vi.fn()} canCreate={true} />);
    expect(screen.getByRole("heading", { name: "Ventas" })).toBeInTheDocument();
    expect(screen.getByText("Gestiona las ventas a clientes")).toBeInTheDocument();
  });

  it("shows cash closed alert when cashStatusOpen is false", () => {
    render(<SalesHeader onCreateNew={vi.fn()} onExport={vi.fn()} canCreate={true} cashStatusOpen={false} />);
    expect(screen.getByText(/La caja está cerrada/)).toBeInTheDocument();
    expect(screen.getByText(/Debes abrir la caja para crear ventas/)).toBeInTheDocument();
  });

  it("hides cash alert when cashStatusOpen is true", () => {
    render(<SalesHeader onCreateNew={vi.fn()} onExport={vi.fn()} canCreate={true} cashStatusOpen={true} />);
    expect(screen.queryByText(/La caja está cerrada/)).not.toBeInTheDocument();
  });

  it("shows cash alert when cashStatusOpen is undefined (trata como cerrada)", () => {
    render(<SalesHeader onCreateNew={vi.fn()} onExport={vi.fn()} canCreate={true} />);
    expect(screen.getByText(/La caja está cerrada/)).toBeInTheDocument();
  });

  it("calls onCreateNew from the Nueva Venta button", async () => {
    const user = userEvent.setup();
    const onCreateNew = vi.fn();
    render(<SalesHeader onCreateNew={onCreateNew} onExport={vi.fn()} canCreate={true} />);
    await user.click(screen.getByRole("button", { name: /Nueva Venta/ }));
    expect(onCreateNew).toHaveBeenCalled();
  });

  it("hides the create button without permission", () => {
    render(<SalesHeader onCreateNew={vi.fn()} onExport={vi.fn()} canCreate={false} />);
    expect(screen.queryByRole("button", { name: /Nueva Venta/ })).not.toBeInTheDocument();
  });

  it("exporta las ventas completadas", async () => {
    const user = userEvent.setup();
    const onExport = vi.fn();
    render(<SalesHeader onCreateNew={vi.fn()} onExport={onExport} canCreate={false} />);

    await user.click(screen.getByRole("button", { name: "Exportar completadas" }));

    expect(onExport).toHaveBeenCalledOnce();
  });
});
