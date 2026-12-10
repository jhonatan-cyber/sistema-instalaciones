import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { Sale } from "@/lib/types";
import { InstallationScheduledDetailsSection } from "./installation-scheduled-details-section";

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

describe("InstallationScheduledDetailsSection", () => {
  it("muestra los datos del cliente y los detalles de instalación", () => {
    render(
      <InstallationScheduledDetailsSection
        sale={makeSale({
          client: {
            firstName: "Ana",
            lastName: "López",
            phone: "555-0101",
            address: "Calle 123",
            ci: "123456",
          } as Sale["client"],
          installationScheduledAt: "2026-12-11T12:00:00.000Z",
          timeStart: "10:00",
          timeEnd: "12:00",
          shift: "morning",
          installers: [
            {
              id: "installer-1",
              firstName: "Luis",
              lastName: "Técnico",
            } as NonNullable<Sale["installers"]>[number],
          ],
          installationCost: 1250,
          installationDetails: "Revisar el montaje existente",
        })}
      />,
    );

    expect(screen.getByText("Información del Cliente")).toBeTruthy();
    expect(screen.getByText("Ana López")).toBeTruthy();
    expect(screen.getByText("555-0101")).toBeTruthy();
    expect(screen.getByText("123456")).toBeTruthy();
    expect(screen.getByText("Calle 123")).toBeTruthy();
    expect(screen.getByText("Detalles Técnicos")).toBeTruthy();
    expect(screen.getByText("10:00 a 12:00")).toBeTruthy();
    expect(screen.getByText("Luis Técnico")).toBeTruthy();
    expect(screen.getByText("Notas de instalación:")).toBeTruthy();
    expect(screen.getByText("Revisar el montaje existente")).toBeTruthy();
  });

  it("muestra los campos específicos para visitas técnicas", () => {
    render(
      <InstallationScheduledDetailsSection
        sale={makeSale({
          serviceType: "technical_visit",
          installationCost: 500,
          technicalDescription: "Revisar el equipo",
          technicalDiagnosis: "El sistema requiere ajuste",
        })}
      />,
    );

    expect(screen.getByText("Costo:")).toBeTruthy();
    expect(screen.getByText("Descripción del servicio:")).toBeTruthy();
    expect(screen.getByText("Revisar el equipo")).toBeTruthy();
    expect(screen.getByText("Diagnóstico y checklist:")).toBeTruthy();
    expect(screen.getByText("El sistema requiere ajuste")).toBeTruthy();
  });
});
