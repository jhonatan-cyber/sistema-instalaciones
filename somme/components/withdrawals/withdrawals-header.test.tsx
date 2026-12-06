import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { WithdrawalsHeader } from "./withdrawals-header";

describe("WithdrawalsHeader", () => {
  it("muestra el título y la descripción", () => {
    render(<WithdrawalsHeader onNew={vi.fn()} onExport={vi.fn()} />);
    expect(screen.getByText("Retiros de Productos")).toBeInTheDocument();
    expect(
      screen.getByText(/Gestione y registre la salida de productos/)
    ).toBeInTheDocument();
  });

  it("abre el formulario con Nuevo Retiro", async () => {
    const user = userEvent.setup();
    const onNew = vi.fn();
    render(<WithdrawalsHeader onNew={onNew} onExport={vi.fn()} />);
    await user.click(screen.getByRole("button", { name: /Nuevo Retiro/ }));
    expect(onNew).toHaveBeenCalled();
  });

  it("exporta con el botón Exportar PDF", async () => {
    const user = userEvent.setup();
    const onExport = vi.fn();
    render(<WithdrawalsHeader onNew={vi.fn()} onExport={onExport} />);
    await user.click(screen.getByRole("button", { name: /Exportar PDF/ }));
    expect(onExport).toHaveBeenCalled();
  });
});
