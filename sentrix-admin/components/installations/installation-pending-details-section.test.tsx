import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { Sale } from "@/lib/types";
import { InstallationPendingDetailsSection } from "./installation-pending-details-section";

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
    status: "pending",
    createdAt: new Date("2026-12-10T00:00:00.000Z"),
    ...overrides,
  };
}

describe("InstallationPendingDetailsSection", () => {
  it("muestra cliente, horario, técnico y precio de instalación", () => {
    render(
      <InstallationPendingDetailsSection
        sale={makeSale({
          client: {
            firstName: "Ana",
            lastName: "López",
            phone: "555-0101",
            address: "Calle 123",
          } as Sale["client"],
          installationScheduledAt: "2026-12-11T12:00:00.000Z",
          timeStart: "10:00",
          timeEnd: "12:00",
          installers: [
            {
              id: "installer-1",
              firstName: "Luis",
              lastName: "Técnico",
            } as NonNullable<Sale["installers"]>[number],
          ],
          installationCost: 1250,
        })}
      />,
    );

    expect(screen.getByText("Información del Cliente")).toBeTruthy();
    expect(screen.getByText("Ana López")).toBeTruthy();
    expect(screen.getByText("555-0101")).toBeTruthy();
    expect(screen.getByText("Calle 123")).toBeTruthy();
    expect(screen.getByText("10:00 a 12:00")).toBeTruthy();
    expect(screen.getByText("Luis Técnico")).toBeTruthy();
    expect(screen.getByText("Precio:")).toBeTruthy();
  });

  it("usa los datos heredados y etiqueta el costo de visita técnica", () => {
    render(
      <InstallationPendingDetailsSection
        sale={makeSale({
          serviceType: "technical_visit",
          clientName: "Cliente anterior",
          clientPhone: "555-0199",
          clientAddress: "Avenida 456",
          installationCost: 500,
        })}
      />,
    );

    expect(screen.getByText("Cliente anterior")).toBeTruthy();
    expect(screen.getByText("555-0199")).toBeTruthy();
    expect(screen.getByText("Avenida 456")).toBeTruthy();
    expect(screen.getByText("Información de Servicio")).toBeTruthy();
    expect(screen.getByText("Costo:")).toBeTruthy();
  });
});
