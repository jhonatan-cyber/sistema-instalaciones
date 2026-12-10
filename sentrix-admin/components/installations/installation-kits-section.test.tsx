import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  InstallationKitsSection,
  type SaleKitItem,
} from "./installation-kits-section";

const kit: SaleKitItem = {
  name: "Kit de prueba",
  features: ["Instalación rápida"],
  components: ["Control remoto"],
  quantity: 2,
  unitPrice: 100,
  kit: {
    code: "KIT-01",
    features: [],
    components: [],
  },
};

describe("InstallationKitsSection", () => {
  it("muestra los kits y etiqueta correctamente la visita técnica", () => {
    render(
      <InstallationKitsSection items={[kit]} serviceType="technical_visit" />,
    );

    expect(screen.getByText("Equipos de Servicio")).toBeTruthy();
    expect(screen.getByText("Kit de prueba")).toBeTruthy();
    expect(screen.getByText("Instalación rápida")).toBeTruthy();
    expect(screen.getByText("Control remoto")).toBeTruthy();
  });

  it("no renderiza la sección cuando no hay kits", () => {
    const { container } = render(<InstallationKitsSection items={[]} />);

    expect(container.firstChild).toBeNull();
  });
});