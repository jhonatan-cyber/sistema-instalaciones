import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { UserDialog } from "./user-form-dialog";

const mocks = vi.hoisted(() => ({ apiFetchJson: vi.fn() }));

vi.mock("@/lib/api-config", () => ({ apiFetchJson: mocks.apiFetchJson }));
vi.mock("@/lib/server/logger", () => ({
  logger: { info: vi.fn(), error: vi.fn() },
}));
vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

describe("UserDialog", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.apiFetchJson.mockImplementation((path: string) => {
      if (path === "/api/roles") {
        return Promise.resolve({
          data: [{ id: "role-admin", name: "Administrador" }],
          pagination: {},
        });
      }
      if (path === "/api/branches") {
        return Promise.resolve([{ id: "branch-1", name: "La Paz" }]);
      }
      return Promise.resolve([]);
    });
  });

  it("loads role and branch options for the create form", async () => {
    render(<UserDialog open onOpenChange={vi.fn()} onSuccess={vi.fn()} />);

    expect(
      await screen.findByRole("heading", { name: "Nuevo usuario" }),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(mocks.apiFetchJson).toHaveBeenCalledWith("/api/roles");
      expect(mocks.apiFetchJson).toHaveBeenCalledWith("/api/branches");
    });
    expect(screen.getByLabelText("C.I.")).toHaveValue("");
    expect(screen.getByLabelText("Nombre(s)")).toHaveValue("");
    expect(screen.getByLabelText("Apellido(s)")).toHaveValue("");
  });

  it("validates identity, name, surname and email before submitting", async () => {
    render(<UserDialog open onOpenChange={vi.fn()} onSuccess={vi.fn()} />);
    await screen.findByRole("heading", { name: "Nuevo usuario" });

    fireEvent.click(screen.getByRole("button", { name: "Guardar" }));

    expect(await screen.findByText("El CI es requerido")).toBeInTheDocument();
    expect(screen.getByText("El nombre es requerido")).toBeInTheDocument();
    expect(screen.getByText("El apellido es requerido")).toBeInTheDocument();
    expect(screen.getByText("Email inválido")).toBeInTheDocument();
  });
});
