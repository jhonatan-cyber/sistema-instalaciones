import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CreateCommissionDialog } from "./create-commission-dialog";

const mocks = vi.hoisted(() => ({
  apiFetchJson: vi.fn(),
  toastError: vi.fn(),
  toastSuccess: vi.fn(),
}));

vi.mock("@/lib/api-config", () => ({ apiFetchJson: mocks.apiFetchJson }));
vi.mock("sonner", () => ({
  toast: { error: mocks.toastError, success: mocks.toastSuccess },
}));

describe("CreateCommissionDialog", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.apiFetchJson.mockImplementation((path: string) => {
      if (path === "/api/users") {
        return Promise.resolve([
          {
            id: "user-1",
            firstName: "Ada",
            lastName: "Lovelace",
            role: { name: "Admin" },
          },
        ]);
      }
      if (path === "/api/sales") {
        return Promise.resolve([{ id: "sale-1", total: 100, client: null }]);
      }
      return Promise.resolve({ success: true });
    });
  });

  it("loads users and sales and validates required commission fields", async () => {
    render(
      <CreateCommissionDialog
        open
        onOpenChange={vi.fn()}
        onSuccess={vi.fn()}
      />,
    );

    expect(
      await screen.findByRole("heading", { name: "Crear Nueva Comisión" }),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(mocks.apiFetchJson).toHaveBeenCalledWith("/api/users");
      expect(mocks.apiFetchJson).toHaveBeenCalledWith("/api/sales");
    });

    fireEvent.submit(document.getElementById("create-commission-form")!);
    expect(
      await screen.findByText("El usuario es requerido"),
    ).toBeInTheDocument();
    expect(screen.getByText("El monto debe ser mayor a 0")).toBeInTheDocument();
    expect(mocks.apiFetchJson).not.toHaveBeenCalledWith(
      "/api/commissions",
      expect.anything(),
    );
  });

  it("shows installation-specific fields when the commission type changes", async () => {
    const user = userEvent.setup();
    render(
      <CreateCommissionDialog
        open
        onOpenChange={vi.fn()}
        onSuccess={vi.fn()}
      />,
    );
    await screen.findByRole("heading", { name: "Crear Nueva Comisión" });

    await user.click(screen.getAllByRole("combobox")[1]);
    await user.click(
      await screen.findByRole("option", { name: "Instalación" }),
    );

    expect(
      await screen.findByText("Detalles de Instalación"),
    ).toBeInTheDocument();
    expect(screen.getByText("Nombre del Cliente")).toBeInTheDocument();
    expect(screen.getByText("Comisión del Instalador")).toBeInTheDocument();
  });
});
