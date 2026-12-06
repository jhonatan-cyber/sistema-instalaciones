import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Avatar, AvatarFallback, AvatarImage } from "./avatar";
import { Checkbox } from "./checkbox";
import { RadioGroup, RadioGroupItem } from "./radio-group";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./tabs";
import { Toggle } from "./toggle";
import { ToggleGroup, ToggleGroupItem } from "./toggle-group";
import { ScrollArea, ScrollBar } from "./scroll-area";
import { Slider } from "./slider";
import { Progress } from "./progress";

describe("Avatar", () => {
  it("muestra el fallback cuando no hay imagen", () => {
    render(
      <Avatar>
        <AvatarImage src="x.png" alt="Ana" />
        <AvatarFallback>AB</AvatarFallback>
      </Avatar>
    );
    expect(screen.getByText("AB")).toHaveAttribute("data-slot", "avatar-fallback");
    expect(document.querySelector('[data-slot="avatar"]')).toBeInTheDocument();
  });
});

describe("Checkbox", () => {
  it("alterna su estado con onCheckedChange", async () => {
    const user = userEvent.setup();
    const onCheckedChange = vi.fn();
    render(<Checkbox onCheckedChange={onCheckedChange} aria-label="Acepto" />);
    const checkbox = screen.getByRole("checkbox", { name: "Acepto" });
    expect(checkbox).toHaveAttribute("data-state", "unchecked");
    await user.click(checkbox);
    expect(onCheckedChange).toHaveBeenCalledWith(true);
  });

  it("respeta el estado controlado y disabled", () => {
    const { rerender } = render(<Checkbox checked aria-label="Acepto" />);
    expect(screen.getByRole("checkbox", { name: "Acepto" })).toHaveAttribute(
      "data-state",
      "checked"
    );
    rerender(<Checkbox disabled aria-label="Acepto" />);
    expect(screen.getByRole("checkbox", { name: "Acepto" })).toBeDisabled();
  });
});

describe("RadioGroup", () => {
  it("selecciona un ítem y notifica", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <RadioGroup defaultValue="a" onValueChange={onValueChange}>
        <RadioGroupItem value="a" id="a" />
        <RadioGroupItem value="b" id="b" />
      </RadioGroup>
    );
    const radios = screen.getAllByRole("radio");
    expect(radios).toHaveLength(2);
    await user.click(radios[1]);
    expect(onValueChange).toHaveBeenCalledWith("b");
  });

  it("respeta ítems deshabilitados", () => {
    render(
      <RadioGroup>
        <RadioGroupItem value="a" disabled />
      </RadioGroup>
    );
    expect(screen.getByRole("radio")).toBeDisabled();
  });
});

describe("Tabs", () => {
  it("cambia de contenido al pulsar un trigger", async () => {
    const user = userEvent.setup();
    render(
      <Tabs defaultValue="tab1">
        <TabsList>
          <TabsTrigger value="tab1">Uno</TabsTrigger>
          <TabsTrigger value="tab2">Dos</TabsTrigger>
        </TabsList>
        <TabsContent value="tab1">Contenido 1</TabsContent>
        <TabsContent value="tab2">Contenido 2</TabsContent>
      </Tabs>
    );
    expect(screen.getByText("Contenido 1")).toBeInTheDocument();
    await user.click(screen.getByRole("tab", { name: "Dos" }));
    expect(screen.getByText("Contenido 2")).toBeInTheDocument();
    expect(screen.queryByText("Contenido 1")).not.toBeInTheDocument();
  });
});

describe("Toggle", () => {
  it("alterna el estado pressed", async () => {
    const user = userEvent.setup();
    const onPressedChange = vi.fn();
    render(<Toggle onPressedChange={onPressedChange}>Negrita</Toggle>);
    const button = screen.getByRole("button", { name: "Negrita" });
    expect(button).toHaveAttribute("data-state", "off");
    await user.click(button);
    expect(onPressedChange).toHaveBeenCalledWith(true);
    expect(button).toHaveAttribute("data-state", "on");
  });
});

describe("ToggleGroup", () => {
  it("agrupa ítems multiple", async () => {
    const user = userEvent.setup();
    render(
      <ToggleGroup type="multiple">
        <ToggleGroupItem value="bold">B</ToggleGroupItem>
        <ToggleGroupItem value="italic">I</ToggleGroupItem>
      </ToggleGroup>
    );
    const bold = screen.getByRole("button", { name: "B" });
    await user.click(bold);
    expect(bold).toHaveAttribute("data-state", "on");
  });

  it("propaga variant y size al ítem", () => {
    const { container } = render(
      <ToggleGroup type="single" variant="outline" size="sm">
        <ToggleGroupItem value="a">A</ToggleGroupItem>
      </ToggleGroup>
    );
    expect(container.querySelector("[data-slot=toggle-group]")).toHaveAttribute(
      "data-variant",
      "outline"
    );
    expect(container.querySelector("[data-slot=toggle-group-item]")).toHaveAttribute(
      "data-size",
      "sm"
    );
  });
});

describe("ScrollArea", () => {
  it("renderiza viewport y scrollbar vertical con type=always", () => {
    const { container } = render(
      <ScrollArea type="always">Contenido</ScrollArea>
    );
    expect(screen.getByText("Contenido")).toBeInTheDocument();
    expect(container.querySelector('[data-slot="scroll-area-viewport"]')).toBeInTheDocument();
    expect(container.querySelector('[data-slot="scroll-area-scrollbar"]')).toHaveAttribute(
      "data-orientation",
      "vertical"
    );
    // Radix solo monta el Thumb cuando hay overflow real, que jsdom nunca reporta
  });

  it("renderiza scrollbar horizontal con ScrollBar dentro del Root", () => {
    const { container } = render(
      <ScrollArea type="always">
        <ScrollBar orientation="horizontal" />
      </ScrollArea>
    );
    const scrollbars = container.querySelectorAll('[data-slot="scroll-area-scrollbar"]');
    expect(scrollbars.length).toBeGreaterThanOrEqual(2);
    const horizontal = Array.from(scrollbars).find(
      (el) => el.getAttribute("data-orientation") === "horizontal"
    );
    expect(horizontal).toBeTruthy();
  });
});

describe("Slider", () => {
  it("crea dos thumbs por defecto (min/max)", () => {
    const { container } = render(<Slider />);
    expect(container.querySelectorAll('[data-slot="slider-thumb"]')).toHaveLength(2);
  });

  it("crea un thumb por valor controlado", () => {
    const { container } = render(<Slider value={[30]} />);
    expect(container.querySelectorAll('[data-slot="slider-thumb"]')).toHaveLength(1);
  });

  it("usa defaultValue para el número de thumbs", () => {
    const { container } = render(<Slider defaultValue={[10, 50, 90]} />);
    expect(container.querySelectorAll('[data-slot="slider-thumb"]')).toHaveLength(3);
  });
});

describe("Progress", () => {
  it("aplica el desplazamiento según el valor", () => {
    const { container } = render(<Progress value={60} />);
    // El indicator lleva el transform inline (sin data-slot)
    const indicator = container.querySelector('[style*="translateX"]');
    expect(indicator).toBeInTheDocument();
    expect(indicator).toHaveStyle("transform: translateX(-40%)");
  });

  it("sin valor usa 0", () => {
    const { container } = render(<Progress />);
    const indicator = container.querySelector('[style*="translateX"]');
    expect(indicator).toHaveStyle("transform: translateX(-100%)");
  });
});
