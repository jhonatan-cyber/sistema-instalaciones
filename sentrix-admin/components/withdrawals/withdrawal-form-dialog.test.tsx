import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { WithdrawalFormDialog } from "./withdrawal-form-dialog";
import { apiFetchJson } from "@/lib/api-config";
import type { Withdrawal } from "@/lib/types";

const mockHookState = {
  products: [] as any[],
  isLoading: false,
};

vi.mock("@/lib/api-config", () => ({
  apiFetchJson: vi.fn(),
}));

vi.mock("@/hooks/use-product-search", () => ({
  useProductSearch: () => ({
    searchQuery: "",
    setSearchQuery: vi.fn(),
    products: mockHookState.products,
    isLoading: mockHookState.isLoading,
    hasMore: false,
    refresh: vi.fn(),
  }),
}));

const users = [
  { id: "u1", firstName: "Ana", lastName: "Gómez", status: "active" },
  { id: "u2", firstName: "Luis", lastName: "Pérez", status: "active" },
  { id: "u3", firstName: "Inactivo", lastName: "User", status: "inactive" },
];

const branches = [
  { id: "b1", name: "Sucursal Centro", active: true },
  { id: "b2", name: "Sucursal Norte", active: true },
  { id: "b3", name: "Sucursal Cerrada", active: false },
];

const groupedProducts = [
  {
    id: "ficha-1",
    name: "Cámara HD",
    code: "CAM-001",
    brand: "Hikvision",
    model: "DS-2CD",
    totalStock: 8,
    category: { name: "Cámaras" },
    branchProducts: [
      { id: "bp-1", branchId: "b1", stock: 5, name: "Cámara HD", code: "CAM-001" },
    ],
  },
  {
    id: "ficha-2",
    name: "Router TP-Link",
    code: "RT-200",
    brand: "TP-Link",
    model: "X20",
    totalStock: 3,
    category: { name: "Redes" },
    branchProducts: [
      { id: "bp-2", branchId: "b1", stock: 2, name: "Router TP-Link", code: "RT-200" },
    ],
  },
];

function mockFormData() {
  const mocked = vi.mocked(apiFetchJson);
  mocked.mockReset();
  mocked.mockResolvedValueOnce(users); // /api/users
  mocked.mockResolvedValueOnce(branches); // /api/branches
  return mocked;
}

async function submitForm() {
  fireEvent.submit(document.getElementById("withdrawal-form")!);
}

/** Selecciona sucursal + usuario + producto del catálogo */
async function fillWithdrawal(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getAllByRole("combobox")[0]); // sucursal
  await user.click(await screen.findByRole("option", { name: "Sucursal Centro" }));
  await user.click(screen.getAllByRole("combobox")[1]); // quién recibe
  await user.click(await screen.findByRole("option", { name: "Ana Gómez" }));
  await user.click(screen.getAllByRole("combobox")[2]); // producto
  await user.click(await screen.findByRole("option", { name: /Cámara HD/ }));
  await waitFor(() =>
    expect(screen.getByText("Stock disponible: 5")).toBeInTheDocument()
  );
}

describe("WithdrawalFormDialog", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockHookState.products = groupedProducts;
    mockHookState.isLoading = false;
  });

  it("muestra el modo nuevo retiro y carga usuarios y sucursales", async () => {
    const mocked = mockFormData();
    render(
      <WithdrawalFormDialog
        open
        onOpenChange={vi.fn()}
        onSubmit={vi.fn()}
        isSubmitting={false}
      />
    );
    await waitFor(() =>
      expect(screen.getByText("Registrar Retiro de Producto")).toBeInTheDocument()
    );
    expect(
      screen.getByRole("button", { name: "Confirmar Retiro" })
    ).toBeInTheDocument();
    expect(screen.getByText("Productos a Retirar")).toBeInTheDocument();
    // Los datos se cargan al abrir
    await waitFor(() => expect(mocked).toHaveBeenCalledWith("/api/users"));
    expect(mocked).toHaveBeenCalledWith("/api/branches");
  });

  it("muestra el modo edición con los datos precargados y notas limpiadas", async () => {
    mockFormData();
    const editingWithdrawal = {
      id: "w-1",
      productId: "bp-1",
      quantity: 2,
      userId: "u1",
      branchId: "b1",
      reason: "Garantía",
      notes:
        "Nota de prueba (123e4567-e89b-12d3-a456-426614174000) [registered_by_id:abc123] [registered_by_name:Admin] extra",
      status: "completed",
    } as Withdrawal;

    render(
      <WithdrawalFormDialog
        open
        onOpenChange={vi.fn()}
        onSubmit={vi.fn()}
        isSubmitting={false}
        editingWithdrawal={editingWithdrawal}
      />
    );

    await waitFor(() =>
      expect(screen.getByText("Editar Retiro de Producto")).toBeInTheDocument()
    );
    expect(
      screen.getByRole("button", { name: "Actualizar Retiro" })
    ).toBeInTheDocument();

    await waitFor(() =>
      expect(screen.getByLabelText("Motivo / Razón del Retiro")).toHaveValue(
        "Garantía"
      )
    );
    // Las notas se limpian de marcadores internos (uuid, registered_by_*)
    await waitFor(() =>
      expect(
        screen.getByLabelText("Observaciones adicionales (Opcional)")
      ).toHaveValue("Nota de prueba extra")
    );
    // Sucursal y usuario precargados (los options solo existen al abrir el select)
    const user = userEvent.setup();
    await user.click(screen.getAllByRole("combobox")[0]);
    await user.click(await screen.findByRole("option", { name: "Sucursal Centro" }));
    // El trigger del producto muestra el nombre porque bp-1 está en el catálogo
    expect(screen.getByText("Cámara HD")).toBeInTheDocument();
  });

  it("muestra 'Producto seleccionado' cuando el producto no está en la búsqueda", async () => {
    mockFormData();
    const editingWithdrawal = {
      id: "w-1",
      productId: "bp-99",
      quantity: 1,
      userId: "u1",
      branchId: "b1",
      reason: "Garantía",
      status: "completed",
    } as Withdrawal;

    render(
      <WithdrawalFormDialog
        open
        onOpenChange={vi.fn()}
        onSubmit={vi.fn()}
        isSubmitting={false}
        editingWithdrawal={editingWithdrawal}
      />
    );
    await waitFor(() =>
      expect(screen.getByText("Producto seleccionado")).toBeInTheDocument()
    );
  });

  it("bloquea el envío sin datos completos", async () => {
    mockFormData();
    const onSubmit = vi.fn();
    render(
      <WithdrawalFormDialog
        open
        onOpenChange={vi.fn()}
        onSubmit={onSubmit}
        isSubmitting={false}
      />
    );
    await screen.findByText("Registrar Retiro de Producto");
    await submitForm();
    await new Promise((r) => setTimeout(r, 50));
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("registra un retiro completo con producto, sucursal y receptor", async () => {
    const user = userEvent.setup();
    mockFormData();
    const onSubmit = vi.fn().mockResolvedValue(true);
    const onOpenChange = vi.fn();
    render(
      <WithdrawalFormDialog
        open
        onOpenChange={onOpenChange}
        onSubmit={onSubmit}
        isSubmitting={false}
      />
    );
    await screen.findByText("Registrar Retiro de Producto");

    await fillWithdrawal(user);
    // Los inactivos no aparecen en el selector de quién recibe
    expect(screen.queryByText("Inactivo User")).not.toBeInTheDocument();

    // Cantidad y razón
    fireEvent.change(screen.getByLabelText("Cantidad a retirar"), {
      target: { value: "3" },
    });
    fireEvent.change(screen.getByLabelText("Motivo / Razón del Retiro"), {
      target: { value: "Instalación programada" },
    });

    await submitForm();
    await waitFor(() => expect(onSubmit).toHaveBeenCalled());

    const data = onSubmit.mock.calls[0][0];
    expect(data.products).toEqual([{ productId: "bp-1", quantity: 3 }]);
    expect(data.userId).toBe("u1");
    expect(data.branchId).toBe("b1");
    expect(data.reason).toBe("Instalación programada");
    expect(data.status).toBe("completed");
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
  });

  it("no cierra el diálogo cuando onSubmit devuelve false", async () => {
    const user = userEvent.setup();
    mockFormData();
    const onSubmit = vi.fn().mockResolvedValue(false);
    const onOpenChange = vi.fn();
    render(
      <WithdrawalFormDialog
        open
        onOpenChange={onOpenChange}
        onSubmit={onSubmit}
        isSubmitting={false}
      />
    );
    await screen.findByText("Registrar Retiro de Producto");

    await fillWithdrawal(user);
    fireEvent.change(screen.getByLabelText("Motivo / Razón del Retiro"), {
      target: { value: "Devolución" },
    });

    await submitForm();
    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    expect(onOpenChange).not.toHaveBeenCalledWith(false);
  });

  it("advierte de stock insuficiente en la sucursal", async () => {
    const user = userEvent.setup();
    mockFormData();
    render(
      <WithdrawalFormDialog
        open
        onOpenChange={vi.fn()}
        onSubmit={vi.fn()}
        isSubmitting={false}
      />
    );
    await screen.findByText("Registrar Retiro de Producto");

    await fillWithdrawal(user);
    fireEvent.change(screen.getByLabelText("Cantidad a retirar"), {
      target: { value: "10" },
    });
    expect(
      screen.getByText("Stock insuficiente en sucursal. Disponible: 5")
    ).toBeInTheDocument();
  });

  it("agrega y quita productos de la lista", async () => {
    const user = userEvent.setup();
    mockFormData();
    render(
      <WithdrawalFormDialog
        open
        onOpenChange={vi.fn()}
        onSubmit={vi.fn()}
        isSubmitting={false}
      />
    );
    await screen.findByText("Registrar Retiro de Producto");

    // El botón de agregar está deshabilitado sin sucursal
    expect(
      screen.getByRole("button", { name: /Agregar otro ítem/ })
    ).toBeDisabled();

    await user.click(screen.getAllByRole("combobox")[0]);
    await user.click(await screen.findByRole("option", { name: "Sucursal Centro" }));

    await user.click(screen.getByRole("button", { name: /Agregar otro ítem/ }));
    expect(screen.getByText("Producto #2")).toBeInTheDocument();

    // Quitar el segundo producto. El diálogo vive en un portal de Radix, así
    // que se consulta document.body (Trash2 -> clase lucide-trash2 en 0.454)
    const trash = document.body.querySelector("svg.lucide-trash2")!.closest("button")!;
    await user.click(trash);
    expect(screen.queryByText("Producto #2")).not.toBeInTheDocument();
    expect(screen.getByText("Producto #1")).toBeInTheDocument();
  });

  it("limpia los productos seleccionados al cambiar de sucursal", async () => {
    const user = userEvent.setup();
    mockFormData();
    render(
      <WithdrawalFormDialog
        open
        onOpenChange={vi.fn()}
        onSubmit={vi.fn()}
        isSubmitting={false}
      />
    );
    await screen.findByText("Registrar Retiro de Producto");

    await fillWithdrawal(user);

    // Cambiar de sucursal: la selección de producto se reinicia
    await user.click(screen.getAllByRole("combobox")[0]);
    await user.click(await screen.findByRole("option", { name: "Sucursal Norte" }));
    await waitFor(() =>
      expect(screen.getByText("Buscar ficha comercial...")).toBeInTheDocument()
    );
    expect(screen.queryByText("Stock disponible: 5")).not.toBeInTheDocument();
  });

  it("muestra el buscador con estado de carga", async () => {
    const user = userEvent.setup();
    mockFormData();
    mockHookState.isLoading = true;
    render(
      <WithdrawalFormDialog
        open
        onOpenChange={vi.fn()}
        onSubmit={vi.fn()}
        isSubmitting={false}
      />
    );
    await screen.findByText("Registrar Retiro de Producto");

    await user.click(screen.getAllByRole("combobox")[0]);
    await user.click(await screen.findByRole("option", { name: "Sucursal Centro" }));
    await user.click(screen.getAllByRole("combobox")[2]);
    await waitFor(() =>
      expect(screen.getByText("Buscando en catálogo...")).toBeInTheDocument()
    );
  });

  it("muestra el mensaje vacío sin stock en la sucursal", async () => {
    const user = userEvent.setup();
    mockFormData();
    mockHookState.products = [];
    render(
      <WithdrawalFormDialog
        open
        onOpenChange={vi.fn()}
        onSubmit={vi.fn()}
        isSubmitting={false}
      />
    );
    await screen.findByText("Registrar Retiro de Producto");

    await user.click(screen.getAllByRole("combobox")[0]);
    await user.click(await screen.findByRole("option", { name: "Sucursal Centro" }));
    await user.click(screen.getAllByRole("combobox")[2]);
    await waitFor(() =>
      expect(
        screen.getByText("No hay productos con stock en la sucursal seleccionada.")
      ).toBeInTheDocument()
    );
  });

  it("muestra el botón en estado cargando cuando isSubmitting", () => {
    mockFormData();
    render(
      <WithdrawalFormDialog
        open
        onOpenChange={vi.fn()}
        onSubmit={vi.fn()}
        isSubmitting
      />
    );
    expect(screen.getByRole("button", { name: /Cargando/ })).toBeDisabled();
  });
});
