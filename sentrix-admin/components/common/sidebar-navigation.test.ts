import { describe, expect, it } from "vitest";
import { taskNavigationSections } from "./sidebar-navigation";

describe("sidebar navigation", () => {
  it("maps every task group to configured routes", () => {
    expect(taskNavigationSections.map((section) => section.title)).toEqual([
      "Inicio",
      "Comercial",
      "Operaciones",
      "Contactos",
      "Inventario",
      "Finanzas",
      "Personal",
      "Análisis",
      "Administración",
    ]);
    expect(
      taskNavigationSections.every((section) => section.items.length > 0),
    ).toBe(true);
  });

  it("keeps route mappings unique and preserves required areas", () => {
    const routes = taskNavigationSections.flatMap((section) =>
      section.items.map((item) => item.href),
    );

    expect(new Set(routes).size).toBe(routes.length);
    expect(routes).toContain("/dashboard");
    expect(routes).toContain("/inventory/transfers");
    expect(routes).toContain("/cash");
    expect(routes).toContain("/permissions");
  });
});
