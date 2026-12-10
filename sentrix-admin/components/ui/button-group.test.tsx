import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  ButtonGroup,
  ButtonGroupSeparator,
  ButtonGroupText,
  buttonGroupVariants,
} from "./button-group";

describe("ButtonGroup", () => {
  it("renderiza un grupo horizontal por defecto", () => {
    const { container } = render(<ButtonGroup>Contenido</ButtonGroup>);
    const group = container.querySelector('[data-slot="button-group"]');
    expect(group).toHaveAttribute("role", "group");
    // Sin orientación explícita React no pinta el atributo (default horizontal)
    expect(group).not.toHaveAttribute("data-orientation");
    expect(screen.getByText("Contenido")).toBeInTheDocument();
  });

  it("soporta orientación vertical", () => {
    const { container } = render(<ButtonGroup orientation="vertical">X</ButtonGroup>);
    expect(container.querySelector('[data-slot="button-group"]')).toHaveAttribute(
      "data-orientation",
      "vertical"
    );
  });

  it("combina className personalizado", () => {
    const { container } = render(<ButtonGroup className="custom">X</ButtonGroup>);
    expect(container.querySelector('[data-slot="button-group"]')).toHaveClass("custom");
  });

  it("buttonGroupVariants expone la variante vertical", () => {
    expect(buttonGroupVariants({ orientation: "vertical" })).toContain("flex-col");
  });
});

describe("ButtonGroupText", () => {
  it("renderiza texto como div", () => {
    render(<ButtonGroupText>Total: 100</ButtonGroupText>);
    expect(screen.getByText("Total: 100")).toBeInTheDocument();
  });

  it("renderiza como hijo cuando asChild", () => {
    render(
      <ButtonGroupText asChild>
        <span>Como span</span>
      </ButtonGroupText>
    );
    expect(screen.getByText("Como span").tagName).toBe("SPAN");
  });
});

describe("ButtonGroupSeparator", () => {
  it("renderiza un separador vertical", () => {
    const { container } = render(<ButtonGroupSeparator />);
    const separator = container.querySelector('[data-slot="button-group-separator"]');
    expect(separator).toHaveAttribute("data-orientation", "vertical");
  });
});
