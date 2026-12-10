import { render, screen, fireEvent } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSeparator,
  FieldSet,
  FieldTitle,
} from "./field";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemFooter,
  ItemGroup,
  ItemHeader,
  ItemMedia,
  ItemSeparator,
  ItemTitle,
} from "./item";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupText,
  InputGroupTextarea,
} from "./input-group";

describe("Field", () => {
  it("renderiza la estructura completa vertical", () => {
    const { container } = render(
      <Field>
        <FieldLabel htmlFor="x">Nombre</FieldLabel>
        <FieldContent>
          <input id="x" />
          <FieldDescription>Tu nombre completo</FieldDescription>
        </FieldContent>
        <FieldError>Campo requerido</FieldError>
      </Field>
    );
    expect(container.querySelector('[data-slot="field"]')).toHaveAttribute(
      "data-orientation",
      "vertical"
    );
    expect(screen.getByText("Nombre")).toHaveAttribute("data-slot", "field-label");
    expect(screen.getByText("Tu nombre completo")).toHaveAttribute(
      "data-slot",
      "field-description"
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Campo requerido");
  });

  it("soporta orientaciones horizontal y responsive", () => {
    const { container, rerender } = render(<Field orientation="horizontal" />);
    expect(container.querySelector('[data-slot="field"]')).toHaveAttribute(
      "data-orientation",
      "horizontal"
    );
    rerender(<Field orientation="responsive" />);
    expect(container.querySelector('[data-slot="field"]')).toHaveAttribute(
      "data-orientation",
      "responsive"
    );
  });

  it("FieldError muestra múltiples errores como lista", () => {
    render(
      <FieldError
        errors={[
          { message: "Primer error" },
          undefined,
          { message: "Segundo error" },
        ]}
      />
    );
    expect(screen.getByText("Primer error")).toBeInTheDocument();
    expect(screen.getByText("Segundo error")).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
  });

  it("FieldError muestra el mensaje único sin lista", () => {
    render(<FieldError errors={[{ message: "Un solo error" }]} />);
    expect(screen.getByRole("alert")).toHaveTextContent("Un solo error");
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
  });

  it("FieldError con children gana sobre errors, y vacío no renderiza", () => {
    const { container, rerender } = render(
      <FieldError errors={[{ message: "X" }]}>Error personalizado</FieldError>
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Error personalizado");
    rerender(<FieldError />);
    expect(container.firstChild).toBeNull();
  });

  it("FieldSet, FieldLegend, FieldGroup y FieldSeparator", () => {
    const { container } = render(
      <FieldSet>
        <FieldLegend>Datos personales</FieldLegend>
        <FieldGroup>
          <Field>
            <input />
          </Field>
        </FieldGroup>
        <FieldSeparator>o</FieldSeparator>
        <FieldSeparator />
      </FieldSet>
    );
    expect(screen.getByText("Datos personales")).toHaveAttribute(
      "data-slot",
      "field-legend"
    );
    expect(container.querySelector('[data-slot="field-set"]')).toBeInTheDocument();
    expect(container.querySelector('[data-slot="field-group"]')).toBeInTheDocument();
    expect(container.querySelector('[data-slot="field-separator"]')).toHaveAttribute(
      "data-content",
      "true"
    );
    expect(
      container.querySelectorAll('[data-slot="field-separator"]')[1]
    ).toHaveAttribute("data-content", "false");
    expect(screen.getByText("o")).toHaveAttribute(
      "data-slot",
      "field-separator-content"
    );
  });

  it("FieldTitle y variantes de legend", () => {
    const { container } = render(
      <>
        <FieldTitle>Subtítulo</FieldTitle>
        <FieldLegend variant="label">Mini legend</FieldLegend>
      </>
    );
    expect(screen.getByText("Subtítulo")).toHaveAttribute("data-slot", "field-label");
    expect(container.querySelector('[data-variant="label"]')).toHaveTextContent(
      "Mini legend"
    );
  });
});

describe("Item", () => {
  it("renderiza la estructura completa de ítem", () => {
    render(
      <ItemGroup>
        <Item>
          <ItemMedia variant="icon">IC</ItemMedia>
          <ItemContent>
            <ItemTitle>Cámara HD</ItemTitle>
            <ItemDescription>Stock: 5</ItemDescription>
          </ItemContent>
          <ItemActions>
            <button>Editar</button>
          </ItemActions>
        </Item>
        <ItemSeparator />
      </ItemGroup>
    );
    expect(screen.getByRole("list")).toBeInTheDocument();
    expect(screen.getByText("Cámara HD")).toHaveAttribute("data-slot", "item-title");
    expect(screen.getByText("Stock: 5")).toHaveAttribute(
      "data-slot",
      "item-description"
    );
    expect(screen.getByRole("button", { name: "Editar" })).toBeInTheDocument();
    expect(document.querySelector('[data-slot="item-separator"]')).toBeInTheDocument();
  });

  it("soporta variantes y tamaños", () => {
    const { container, rerender } = render(<Item variant="outline" size="sm" />);
    expect(container.querySelector('[data-slot="item"]')).toHaveAttribute(
      "data-variant",
      "outline"
    );
    expect(container.querySelector('[data-slot="item"]')).toHaveAttribute(
      "data-size",
      "sm"
    );
    rerender(<Item variant="muted" />);
    expect(container.querySelector('[data-slot="item"]')).toHaveAttribute(
      "data-variant",
      "muted"
    );
  });

  it("soporta asChild y media image", () => {
    const { container } = render(
      <>
        <Item asChild>
          <a href="/x">Enlace ítem</a>
        </Item>
        <ItemMedia variant="image">
          <img src="x.jpg" alt="foto" />
        </ItemMedia>
      </>
    );
    expect(screen.getByRole("link", { name: "Enlace ítem" })).toBeInTheDocument();
    expect(container.querySelector('[data-variant="image"]')).toBeInTheDocument();
  });

  it("renderiza header y footer", () => {
    render(
      <Item>
        <ItemHeader>
          <span>Izquierda</span>
          <span>Derecha</span>
        </ItemHeader>
        <ItemFooter>
          <span>Pie</span>
        </ItemFooter>
      </Item>
    );
    expect(document.querySelector('[data-slot="item-header"]')).toBeInTheDocument();
    expect(document.querySelector('[data-slot="item-footer"]')).toBeInTheDocument();
  });
});

describe("InputGroup", () => {
  it("renderiza con addon, texto, botón e input", () => {
    render(
      <InputGroup>
        <InputGroupAddon align="inline-start">
          <InputGroupText>$</InputGroupText>
        </InputGroupAddon>
        <InputGroupInput placeholder="Monto" />
        <InputGroupButton>%</InputGroupButton>
        <InputGroupAddon align="inline-end">Bs</InputGroupAddon>
      </InputGroup>
    );
    expect(document.querySelector('[data-slot="input-group"]')).toHaveAttribute(
      "role",
      "group"
    );
    expect(screen.getByText("$")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Monto")).toHaveAttribute(
      "data-slot",
      "input-group-control"
    );
    expect(screen.getByRole("button", { name: "%" })).toBeInTheDocument();
    const addons = document.querySelectorAll('[data-slot="input-group-addon"]');
    expect(addons[0]).toHaveAttribute("data-align", "inline-start");
    expect(addons[1]).toHaveAttribute("data-align", "inline-end");
  });

  it("soporta alineaciones block", () => {
    render(
      <InputGroup>
        <InputGroupAddon align="block-start">Top</InputGroupAddon>
        <InputGroupInput />
      </InputGroup>
    );
    expect(document.querySelector('[data-align="block-start"]')).toBeInTheDocument();
  });

  it("el click en el addon enfoca el input", () => {
    render(
      <InputGroup>
        <InputGroupAddon align="inline-start">@</InputGroupAddon>
        <InputGroupInput placeholder="Usuario" />
      </InputGroup>
    );
    const input = screen.getByPlaceholderText("Usuario");
    fireEvent.click(screen.getByText("@"));
    expect(document.activeElement).toBe(input);
  });

  it("el click en un botón del addon no enfoca el input", () => {
    render(
      <InputGroup>
        <InputGroupAddon align="inline-start">
          <InputGroupButton>🔍</InputGroupButton>
        </InputGroupAddon>
        <InputGroupInput placeholder="Buscar" />
      </InputGroup>
    );
    const input = screen.getByPlaceholderText("Buscar");
    fireEvent.click(screen.getByRole("button", { name: "🔍" }));
    expect(document.activeElement).not.toBe(input);
  });

  it("soporta textarea y sizes de botón", () => {
    const { container } = render(
      <InputGroup>
        <InputGroupTextarea placeholder="Notas" />
        <InputGroupButton size="sm">OK</InputGroupButton>
      </InputGroup>
    );
    expect(screen.getByPlaceholderText("Notas")).toHaveAttribute(
      "data-slot",
      "input-group-control"
    );
    expect(screen.getByRole("button", { name: "OK" })).toHaveAttribute(
      "data-size",
      "sm"
    );
    expect(container.querySelector('[data-slot="input-group"]')).toHaveClass(
      "has-[>textarea]:h-auto"
    );
  });
});
