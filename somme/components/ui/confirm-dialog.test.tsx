import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ConfirmDialog } from "./confirm-dialog";

describe("ConfirmDialog", () => {
  it("muestra título, descripción y botones por defecto", async () => {
    const user = userEvent.setup();
    render(
      <ConfirmDialog
        open
        onOpenChange={vi.fn()}
        title="Anular retiro"
        description="¿Desea anular este retiro?"
      />
    );
    expect(await screen.findByText("Anular retiro")).toBeInTheDocument();
    expect(screen.getByText("¿Desea anular este retiro?")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Confirmar" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cancelar" })).toBeInTheDocument();
  });

  it("confirma y notifica", async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    render(
      <ConfirmDialog open onOpenChange={vi.fn()} title="Título" onConfirm={onConfirm} />
    );
    expect(
      screen.getByRole("alertdialog", {
        name: "Título",
        description: "Confirma que deseas continuar con esta acción.",
      })
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Confirmar" }));
    expect(onConfirm).toHaveBeenCalled();
  });

  it("cancela y cierra el diálogo", async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();
    const onOpenChange = vi.fn();
    render(
      <ConfirmDialog
        open
        onOpenChange={onOpenChange}
        title="Título"
        onCancel={onCancel}
      />
    );
    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(onCancel).toHaveBeenCalled();
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("muestra el estado de carga y deshabilita los botones", () => {
    render(<ConfirmDialog open onOpenChange={vi.fn()} title="T" isLoading />);
    expect(screen.getByText("Cargando...")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Cargando/ })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Cancelar" })).toBeDisabled();
  });

  it("soporta variantes warning, success e info", () => {
    const { rerender } = render(
      <ConfirmDialog open onOpenChange={vi.fn()} title="T" variant="warning" />
    );
    expect(document.querySelector(".from-yellow-600")).toBeInTheDocument();

    rerender(<ConfirmDialog open onOpenChange={vi.fn()} title="T" variant="success" />);
    expect(document.querySelector(".from-green-600")).toBeInTheDocument();

    rerender(<ConfirmDialog open onOpenChange={vi.fn()} title="T" variant="info" />);
    expect(document.querySelector(".from-primary")).toBeInTheDocument();
  });

  it("acepta etiquetas personalizadas e icono propio", () => {
    render(
      <ConfirmDialog
        open
        onOpenChange={vi.fn()}
        title="T"
        confirmLabel="Sí, borrar"
        cancelLabel="Volver"
        icon={<span data-testid="custom-icon">IC</span>}
      >
        <p>Contenido extra</p>
      </ConfirmDialog>
    );
    expect(screen.getByRole("button", { name: "Sí, borrar" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Volver" })).toBeInTheDocument();
    expect(screen.getByTestId("custom-icon")).toBeInTheDocument();
    expect(screen.getByText("Contenido extra")).toBeInTheDocument();
  });
});
