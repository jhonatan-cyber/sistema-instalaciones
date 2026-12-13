import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { InstallationKitDialog } from "./installation-kit-dialog";

const mocks = vi.hoisted(() => ({
  createKit: vi.fn(),
  updateKit: vi.fn(),
}));

vi.mock("@/hooks/use-installation-kits", () => ({
  useCreateInstallationKit: () => ({
    isPending: false,
    mutateAsync: mocks.createKit,
  }),
  useUpdateInstallationKit: () => ({
    isPending: false,
    mutateAsync: mocks.updateKit,
  }),
}));

vi.mock("@/hooks/use-products-query", () => ({
  useProducts: () => ({ data: { data: [] }, isLoading: false }),
}));

vi.mock("@/hooks/use-debounce", () => ({
  useDebounce: (value: string) => value,
}));
vi.mock("@/lib/server/logger", () => ({ logger: { error: vi.fn() } }));

describe("InstallationKitDialog", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders the coordinated form, preview, and dynamic benefit section", () => {
    render(<InstallationKitDialog open onOpenChange={vi.fn()} />);

    expect(
      screen.getByRole("heading", { name: "Nuevo Kit de Instalación" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Componentes del Kit")).toBeInTheDocument();
    expect(screen.getByText("Vista Previa")).toBeInTheDocument();
    expect(screen.getAllByText("1 ítems")).toHaveLength(2);
    expect(screen.getByRole("button", { name: "Crear Kit" })).toBeDisabled();

    fireEvent.change(screen.getByLabelText("Nombre del Kit"), {
      target: { value: "Kit CCTV" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Agregar Beneficio" }));
    fireEvent.change(
      screen.getByPlaceholderText("Ej: Acceso remoto desde móvil"),
      { target: { value: "Asistencia 24/7" } },
    );

    expect(screen.getByText("Kit CCTV")).toBeInTheDocument();
    expect(screen.getByDisplayValue("Asistencia 24/7")).toBeInTheDocument();
  });
});
