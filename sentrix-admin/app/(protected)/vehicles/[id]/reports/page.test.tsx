import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import VehicleReportsPage from "./page";

const mocks = vi.hoisted(() => ({
  apiFetchJson: vi.fn(),
  routerPush: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useParams: () => ({ id: "vehicle-1" }),
  useRouter: () => ({ push: mocks.routerPush }),
}));
vi.mock("@/lib/api-config", () => ({ apiFetchJson: mocks.apiFetchJson }));
vi.mock("@/lib/server/logger", () => ({ logger: { error: vi.fn() } }));
vi.mock("@/components/common/page-transition", () => ({
  FadeIn: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
}));
vi.mock("@/components/common/page-header", () => ({
  PageHeader: ({
    title,
    description,
  }: {
    title: string;
    description: string;
  }) => (
    <header>
      <h1>{title}</h1>
      <p>{description}</p>
    </header>
  ),
}));

describe("VehicleReportsPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.apiFetchJson.mockImplementation((path: string) => {
      if (path === "/api/vehicles/vehicle-1") {
        return Promise.resolve({
          id: "vehicle-1",
          marca: "Toyota",
          modelo: "Hilux",
          placa: "ABC123",
          activo: true,
        });
      }
      if (path === "/api/vehicles/vehicle-1/reports") {
        return Promise.resolve({ withdrawals: [], supplies: [] });
      }
      return Promise.resolve({});
    });
  });

  it("loads vehicle context and renders the empty inventory report states", async () => {
    render(<VehicleReportsPage />);

    expect(
      await screen.findByText("No hay abastecimientos registrados"),
    ).toBeInTheDocument();
    expect(screen.getByText("Toyota Hilux - ABC123")).toBeInTheDocument();
    await waitFor(() => {
      expect(mocks.apiFetchJson).toHaveBeenCalledWith(
        "/api/vehicles/vehicle-1",
      );
      expect(mocks.apiFetchJson).toHaveBeenCalledWith(
        "/api/vehicles/vehicle-1/reports",
      );
    });
  });
});
