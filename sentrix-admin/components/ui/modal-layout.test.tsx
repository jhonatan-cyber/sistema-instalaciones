import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ModalLayout } from "./modal-layout";

describe("ModalLayout", () => {
  it("mantiene el header y el footer fuera del área desplazable", async () => {
    render(
      <ModalLayout
        open
        onOpenChange={vi.fn()}
        title="Formulario"
        actions={[{ label: "Guardar" }]}
      >
        <div>Contenido del formulario</div>
      </ModalLayout>,
    );

    const dialog = await screen.findByRole("dialog");
    const header = dialog.querySelector(".rounded-t-lg");
    const body = dialog.querySelector(".modal-body-scroll");
    const footer = dialog.querySelector(".border-t");

    expect(header).toHaveClass("shrink-0");
    expect(body).toHaveClass("flex-1", "min-h-0", "overflow-y-auto");
    expect((body as HTMLElement).style.maxHeight).toBe("calc(90vh - 180px)");
    expect(footer).toHaveClass("shrink-0");
  });
});