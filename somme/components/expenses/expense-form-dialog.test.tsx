import { screen, waitFor, render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ExpenseFormDialog } from "./expense-form-dialog";
import { apiFetchJson } from "@/lib/api-config";
import type { Expense } from "@/lib/types";

let mockUser: any = {
  id: "u1",
  firstName: "Admin",
  lastName: "Test",
  role: "admin",
  branchId: "b1",
  phone: "70012345",
};

vi.mock("@/lib/api-config", () => ({
  apiFetchJson: vi.fn(),
}));

vi.mock("@/lib/auth-context", () => ({
  useAuth: () => ({ user: mockUser }),
}));

vi.mock("sonner", () => ({
  toast: { error: vi.fn(), success: vi.fn(), warning: vi.fn() },
}));
import { toast } from "sonner";
const mockedToast = vi.mocked(toast) as unknown as {
  error: ReturnType<typeof vi.fn>
  success: ReturnType<typeof vi.fn>
  warning: ReturnType<typeof vi.fn>
}

const branch = { id: "b1", name: "Sucursal Centro", active: true };

function mockFetch() {
  const mocked = vi.mocked(apiFetchJson);
  mocked.mockReset();
  mocked.mockResolvedValueOnce([branch]); // /api/branches
  return mocked;
}

const expenseFixture = {
  id: "EXP-001",
  date: "2026-08-05",
  description: "Pago de Internet",
  amount: 150,
  category: "Servicios",
  responsibleUserId: "u1",
  branchId: "b1",
  notes: "Factura de agosto",
  createdAt: new Date(),
} as unknown as Expense;

async function fillForm(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText("Descripción *"), "Pago de internet");
  await user.type(screen.getByLabelText("Monto *"), "150");
  await user.click(screen.getAllByRole("combobox")[0]); // categoría
  await user.click(await screen.findByRole("option", { name: "Servicios" }));
  await user.click(screen.getAllByRole("combobox")[1]); // sucursal
  await user.click(await screen.findByRole("option", { name: "Sucursal Centro" }));
}

describe("ExpenseFormDialog", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUser = {
      id: "u1",
      firstName: "Admin",
      lastName: "Test",
      role: "admin",
      branchId: "b1",
      phone: "70012345",
    };
  });

  it("muestra el modo nuevo gasto", async () => {
    mockFetch();
    render(<ExpenseFormDialog open onOpenChange={vi.fn()} onSuccess={vi.fn()} />);
    await waitFor(() => expect(screen.getByText("Nuevo Gasto")).toBeInTheDocument());
    expect(
      screen.getByText("Completa el formulario para registrar un nuevo gasto")
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Crear" })).toBeInTheDocument();
  });

  it("muestra el modo edición con los datos del gasto", async () => {
    mockFetch();
    render(
      <ExpenseFormDialog
        open
        expense={expenseFixture}
        onOpenChange={vi.fn()}
        onSuccess={vi.fn()}
      />
    );
    await waitFor(() => expect(screen.getByText("Editar Gasto")).toBeInTheDocument());
    await waitFor(() => expect(screen.getByLabelText("Descripción *")).toHaveValue("Pago de Internet"));
    expect(screen.getByRole("button", { name: "Actualizar" })).toBeInTheDocument();
  });

  it("bloquea el envío cuando faltan campos", async () => {
    const mocked = mockFetch();
    render(<ExpenseFormDialog open onOpenChange={vi.fn()} onSuccess={vi.fn()} />);
    await screen.findByText("Nuevo Gasto");

    const { fireEvent } = await import("@testing-library/react");
    fireEvent.submit(document.getElementById("expense-dialog-form")!);

    await new Promise((r) => setTimeout(r, 50));
    expect(
      mocked.mock.calls.filter((call) => call[0] === "/api/expenses")
    ).toHaveLength(0);
  });

  it("crea un gasto y cierra el diálogo", async () => {
    const user = userEvent.setup();
    const mocked = mockFetch();
    mocked.mockResolvedValueOnce({ cashRecordUpdated: true }); // POST /api/expenses

    const onSuccess = vi.fn();
    const onOpenChange = vi.fn();
    render(
      <ExpenseFormDialog open onOpenChange={onOpenChange} onSuccess={onSuccess} />
    );

    await screen.findByText("Nuevo Gasto");
    await fillForm(user);

    const { fireEvent } = await import("@testing-library/react");
    fireEvent.submit(document.getElementById("expense-dialog-form")!);

    await waitFor(() => expect(onSuccess).toHaveBeenCalled());
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(mockedToast.success).toHaveBeenCalledWith(
      "Gasto creado exitosamente",
      expect.objectContaining({
        description: expect.stringContaining("y registrado en caja"),
      }),
    );
    const postCall = mocked.mock.calls.find((call) => call[0] === "/api/expenses");
    expect(postCall![1]?.method).toBe("POST");
    const body = JSON.parse(postCall![1]!.body as string);
    expect(body.description).toBe("Pago de internet");
    expect(body.amount).toBe(150);
    expect(body.category).toBe("Servicios");
    expect(body.branchId).toBe("b1");
  });

  it("muestra el mensaje de caja cerrada cuando no hubo registro en caja", async () => {
    const user = userEvent.setup();
    const mocked = mockFetch();
    mocked.mockResolvedValueOnce({ cashRecordUpdated: false });
    render(<ExpenseFormDialog open onOpenChange={vi.fn()} onSuccess={vi.fn()} />);

    await screen.findByText("Nuevo Gasto");
    await fillForm(user);

    const { fireEvent } = await import("@testing-library/react");
    fireEvent.submit(document.getElementById("expense-dialog-form")!);

    await waitFor(() =>
      expect(mockedToast.success).toHaveBeenCalledWith(
        "Gasto creado exitosamente",
        expect.objectContaining({
          description: expect.stringContaining("(sin caja abierta en esta sucursal)"),
        }),
      ),
    );
  });

  it("muestra error cuando falla la API", async () => {
    const user = userEvent.setup();
    const mocked = mockFetch();
    mocked.mockRejectedValueOnce(new Error("Network error"));
    render(<ExpenseFormDialog open onOpenChange={vi.fn()} onSuccess={vi.fn()} />);

    await screen.findByText("Nuevo Gasto");
    await fillForm(user);

    const { fireEvent } = await import("@testing-library/react");
    fireEvent.submit(document.getElementById("expense-dialog-form")!);

    await waitFor(() =>
      expect(mockedToast.error).toHaveBeenCalledWith(
        "Error al guardar gasto",
        expect.objectContaining({ description: "Network error" }),
      ),
    );
  });

  it("para un vendedor muestra la sucursal asignada y envía con ella", async () => {
    mockUser = {
      id: "u2",
      firstName: "Vendedor",
      lastName: "Test",
      role: "vendedor",
      branchId: "b1",
      phone: "700",
    };
    const user = userEvent.setup();
    const mocked = mockFetch();
    mocked.mockResolvedValueOnce({ cashRecordUpdated: true });

    const onSuccess = vi.fn();
    render(<ExpenseFormDialog open onOpenChange={vi.fn()} onSuccess={onSuccess} />);

    await waitFor(() => expect(screen.getByText("Nuevo Gasto")).toBeInTheDocument());
    // Sin selector de sucursal: muestra la asignada
    expect(screen.getByText(/Sucursal:/)).toBeInTheDocument();
    expect(screen.getByText("Sucursal Centro")).toBeInTheDocument();

    await user.type(screen.getByLabelText("Descripción *"), "Pago de internet");
    await user.type(screen.getByLabelText("Monto *"), "150");
    await user.click(screen.getAllByRole("combobox")[0]); // categoría
    await user.click(await screen.findByRole("option", { name: "Servicios" }));

    const { fireEvent } = await import("@testing-library/react");
    fireEvent.submit(document.getElementById("expense-dialog-form")!);

    await waitFor(() => expect(onSuccess).toHaveBeenCalled());
    const postCall = mocked.mock.calls.find((call) => call[0] === "/api/expenses");
    const body = JSON.parse(postCall![1]!.body as string);
    expect(body.branchId).toBe("b1");
  });
});
