import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { Sale } from "@/lib/types";
import { InstallationProgressSection } from "./installation-progress-section";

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

describe("InstallationProgressSection", () => {
  it("muestra quién inició la visita técnica y cuándo", () => {
    render(
      <InstallationProgressSection
        sale={makeSale({
          serviceType: "technical_visit",
          startedBy: {
            firstName: "Ana",
            lastName: "Técnica",
          } as Sale["startedBy"],
          startedAt: "2026-12-10T12:34:56.000Z",
        })}
      />,
    );

    expect(screen.getByText("Estado del Servicio Técnico")).toBeTruthy();
    expect(screen.getByText("Ana Técnica")).toBeTruthy();
    expect(screen.getByText("Fecha y hora de inicio:")).toBeTruthy();
    expect(screen.queryByText("Fecha no disponible")).toBeNull();
  });

  it("conserva los textos de respaldo cuando faltan datos de inicio", () => {
    render(<InstallationProgressSection sale={makeSale()} />);

    expect(screen.getByText("Estado de Instalación")).toBeTruthy();
    expect(screen.getByText("Usuario no disponible")).toBeTruthy();
    expect(screen.getByText("Fecha no disponible")).toBeTruthy();
  });
});
