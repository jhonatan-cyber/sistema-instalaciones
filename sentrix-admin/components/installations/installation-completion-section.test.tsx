import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { Sale } from "@/lib/types";
import { InstallationCompletionSection } from "./installation-completion-section";

function makeSale(overrides: Partial<Sale> = {}): Sale {
  return {
    id: "sale-1",
    date: "2026-12-10",
    clientId: null,
    sellerUserId: "user-1",
    items: [],
    subtotal: 0,
    installationCost: 0,
    tax: 0,
    discount: 0,
    total: 0,
    paymentMethod: "cash",
    installerCommission: 0,
    status: "completed",
    createdAt: new Date("2026-12-10T00:00:00.000Z"),
    ...overrides,
  };
}

describe("InstallationCompletionSection", () => {
  it("muestra detalles, productos, fotos y notas para una visita técnica completada", () => {
    render(
      <InstallationCompletionSection
        sale={makeSale({
          installationStatus: "completada",
          serviceType: "technical_visit",
          clientName: "Cliente de prueba",
          startedBy: {
            firstName: "Ana",
            lastName: "Técnica",
          } as Sale["startedBy"],
          completedBy: {
            firstName: "Luis",
            lastName: "Supervisor",
          } as Sale["completedBy"],
          usedProducts: [
            {
              productId: "product-1",
              name: "Repuesto",
              quantity: 2,
              price: 10,
            },
          ],
          completionNotes:
            "Trabajo terminado. Foto: /api/uploads/files/warranties/visit-1.png",
        })}
      />,
    );

    expect(screen.getByText("Servicio Técnico Completado")).toBeTruthy();
    expect(screen.getByText("Iniciado por:")).toBeTruthy();
    expect(screen.getByText("Ana Técnica")).toBeTruthy();
    expect(screen.getByText("Luis Supervisor")).toBeTruthy();
    expect(screen.getByText("Productos/Repuestos Utilizados")).toBeTruthy();
    expect(screen.getByText("Repuesto")).toBeTruthy();
    expect(screen.getByText("2 unidades")).toBeTruthy();
    expect(screen.getByText("Fotos de la Visita")).toBeTruthy();
    expect(
      screen.getByAltText("Foto 1 de visita técnica - Cliente de prueba"),
    ).toBeTruthy();
    expect(screen.getByText("Notas del Servicio")).toBeTruthy();
    expect(screen.getByText(/Trabajo terminado/)).toBeTruthy();
  });

  it("no renderiza el resumen para estados no terminales", () => {
    const { container } = render(
      <InstallationCompletionSection
        sale={makeSale({ installationStatus: "en-progreso" })}
      />,
    );

    expect(container.firstChild).toBeNull();
  });
});