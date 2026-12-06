import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import {
  ModalSafePopover,
  ModalSafePopoverContent,
  ModalSafePopoverTrigger,
} from "./modal-safe-popover";

describe("ModalSafePopover", () => {
  it("no renderiza contenido hasta el montaje (portal a body)", () => {
    render(
      <ModalSafePopover>
        <ModalSafePopoverTrigger asChild>
          <button>Abrir</button>
        </ModalSafePopoverTrigger>
        <ModalSafePopoverContent>Contenido seguro</ModalSafePopoverContent>
      </ModalSafePopover>
    );
    // Antes de montar el efecto, no hay contenido
    expect(screen.queryByText("Contenido seguro")).not.toBeInTheDocument();
  });

  it("abre el contenido en un portal tras el montaje", async () => {
    const user = userEvent.setup();
    render(
      <ModalSafePopover>
        <ModalSafePopoverTrigger asChild>
          <button>Abrir</button>
        </ModalSafePopoverTrigger>
        <ModalSafePopoverContent>Contenido seguro</ModalSafePopoverContent>
      </ModalSafePopover>
    );
    // Cerrado: el contenido no existe (el portal solo monta el Content al abrir)
    expect(screen.queryByText("Contenido seguro")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Abrir" }));
    expect(await screen.findByText("Contenido seguro")).toBeInTheDocument();
    // Vive en un portal montado en body, no en el container de render
    expect(document.body).toContainHTML("Contenido seguro");
  });

  it("cierra con el trigger cuando está abierto", async () => {
    const user = userEvent.setup();
    render(
      <ModalSafePopover defaultOpen>
        <ModalSafePopoverTrigger asChild>
          <button>Abrir</button>
        </ModalSafePopoverTrigger>
        <ModalSafePopoverContent>Contenido seguro</ModalSafePopoverContent>
      </ModalSafePopover>
    );
    await screen.findByText("Contenido seguro");
    await user.click(screen.getByRole("button", { name: "Abrir" }));
    expect(screen.queryByText("Contenido seguro")).not.toBeInTheDocument();
  });
});
