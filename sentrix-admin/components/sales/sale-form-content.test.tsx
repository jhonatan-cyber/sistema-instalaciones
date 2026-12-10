import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "@testing-library/react";
import { SaleFormContent } from "./sale-form-content";
import { apiFetchJson } from "@/lib/api-config";

const mockUser = {
  id: "u1",
  firstName: "Admin",
  lastName: "Test",
  role: "admin",
  branchId: "b1",
  phone: "70012345",
};

const mockProducts = [
  {
    id: "f1",
    name: "Cámara HD",
    code: "CAM-001",
    brand: "Hikvision",
    model: "DS-2CD",
    branchProducts: [
      {
        id: "bp1",
        branchId: "b1",
        name: "Cámara HD",
        stock: 10,
        salePrice: 50,
        unit: "unid",
        code: "CAM-001",
      },
    ],
  },
];

vi.mock("@/lib/api-config", () => ({
  apiFetchJson: vi.fn(),
}));

vi.mock("@/lib/auth-context", () => ({
  useAuth: () => ({ user: mockUser }),
}));

vi.mock("@/hooks/use-product-search", () => ({
  useProductSearch: () => ({
    searchQuery: "",
    setSearchQuery: vi.fn(),
    products: mockProducts,
    isLoading: false,
  }),
}));

vi.mock("sonner", () => ({
  toast: { error: vi.fn(), success: vi.fn(), warning: vi.fn() },
}));
import { toast } from "sonner";
const mockedToast = vi.mocked(toast) as unknown as {
  error: ReturnType<typeof vi.fn>;
  success: ReturnType<typeof vi.fn>;
  warning: ReturnType<typeof vi.fn>;
};

const branch = { id: "b1", name: "Sucursal Centro", active: true };

function mockFetchSequence() {
  const mocked = vi.mocked(apiFetchJson);
  mocked.mockReset();
  mocked
    .mockResolvedValueOnce([]) // /api/clients
    .mockResolvedValueOnce([branch]) // /api/branches
    .mockResolvedValueOnce([{ branchId: "b1" }]); // /api/cash-records?status=open
  return mocked;
}

describe("SaleFormContent", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUser.role = "admin";
    mockUser.branchId = "b1";
  });

  it("muestra productos al asesor usando la sucursal asignada", async () => {
    mockUser.role = "asesor comercial";
    const mocked = vi.mocked(apiFetchJson);
    mocked
      .mockResolvedValueOnce([]) // /api/clients
      .mockResolvedValueOnce([branch]) // /api/branches
      .mockResolvedValueOnce({ isOpen: true }); // /api/cash-records/open?checkOnly=true

    const user = userEvent.setup();
    render(<SaleFormContent sale={null} onSuccess={vi.fn()} />);

    await user.click(await screen.findByText("Buscar en catálogo..."));
    expect(
      await screen.findByRole("option", { name: /Cámara HD/ }),
    ).toBeInTheDocument();
  });

  it("renderiza las secciones del formulario y el botón de cancelar", async () => {
    mockFetchSequence();
    render(
      <SaleFormContent sale={null} onSuccess={vi.fn()} onCancel={vi.fn()} />,
    );

    await waitFor(() =>
      expect(screen.getByText("Cliente")).toBeInTheDocument(),
    );
    expect(screen.getByText("Origen y Contacto")).toBeInTheDocument();
    expect(screen.getByText("Productos")).toBeInTheDocument();
    expect(screen.getByText("Resumen y Pago")).toBeInTheDocument();
    expect(screen.getByLabelText(/Nota de venta/)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Confirmar Venta" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Cancelar" }),
    ).toBeInTheDocument();
  });

  it("bloquea el envío cuando no hay productos", async () => {
    const user = userEvent.setup();
    const mocked = mockFetchSequence();
    render(<SaleFormContent sale={null} onSuccess={vi.fn()} />);

    await user.click(
      await screen.findByRole("button", { name: "Confirmar Venta" }),
    );
    // La validación de zod bloquea el submit: no se llama a la API de ventas
    expect(
      mocked.mock.calls.filter((call) => call[0] === "/api/sales"),
    ).toHaveLength(0);
  });

  it("crea una venta seleccionando sucursal y producto", async () => {
    const user = userEvent.setup();
    const mocked = mockFetchSequence();
    mocked.mockResolvedValueOnce({ isOpen: true }); // /api/cash-records/open
    mocked.mockResolvedValueOnce({}); // POST /api/sales

    const onSuccess = vi.fn();
    render(<SaleFormContent sale={null} onSuccess={onSuccess} />);

    // Seleccionar sucursal (combobox [1] = BranchSection; [0]=cliente,
    // [2]=producto, [3]=método de pago)
    const comboboxes = screen.getAllByRole("combobox");
    await user.click(comboboxes[1]);
    await user.click(
      await screen.findByRole("option", { name: "Sucursal Centro" }),
    );

    // Abrir el catálogo de productos (combobox [2] = ItemsSection) y elegir uno
    await user.click(screen.getAllByRole("combobox")[2]);
    await user.click(await screen.findByRole("option", { name: /Cámara HD/ }));

    await user.type(
      screen.getByLabelText(/Nota de venta/),
      "Entregar por la tarde",
    );

    // Enviar la venta
    await user.click(screen.getByRole("button", { name: "Confirmar Venta" }));

    await waitFor(() => expect(onSuccess).toHaveBeenCalled());
    const postCall = mocked.mock.calls.find((call) => call[0] === "/api/sales");
    expect(postCall).toBeDefined();
    expect(postCall![1]?.method).toBe("POST");
    const body = JSON.parse(postCall![1]!.body as string);
    expect(body.branchId).toBe("b1");
    expect(body.notes).toBe("Entregar por la tarde");
    expect(body.items[0]).toMatchObject({
      productId: "bp1",
      quantity: 1,
      price: 50,
    });
  });

  it("agrega producto por evento de scanner y bloquea sin sucursal", async () => {
    const user = userEvent.setup();
    mockFetchSequence();
    render(<SaleFormContent sale={null} onSuccess={vi.fn()} />);

    // Sin sucursal: el scanner avisa
    window.dispatchEvent(
      new CustomEvent("barcode-add-to-cart", {
        detail: {
          ficha: { name: "Cámara HD", branchProducts: [{ branchId: "b1" }] },
        },
      }),
    );
    expect(mockedToast.error).toHaveBeenCalledWith(
      "Selecciona una sucursal primero para agregar productos al carrito",
    );

    // Seleccionar sucursal y escanear: se agrega el producto
    const comboboxes = screen.getAllByRole("combobox");
    await user.click(comboboxes[1]);
    await user.click(
      await screen.findByRole("option", { name: "Sucursal Centro" }),
    );

    window.dispatchEvent(
      new CustomEvent("barcode-add-to-cart", {
        detail: {
          ficha: {
            name: "Cámara HD",
            code: "CAM-001",
            branchProducts: [
              {
                branchId: "b1",
                id: "bp1",
                name: "Cámara HD",
                stock: 10,
                salePrice: 50,
                unit: "unid",
              },
            ],
          },
        },
      }),
    );
    await waitFor(() =>
      expect(screen.getByText("Cámara HD")).toBeInTheDocument(),
    );
    expect(mockedToast.success).toHaveBeenCalledWith(
      "Producto agregado: Cámara HD",
    );
  });

  it("no permite quitar el único producto", async () => {
    const user = userEvent.setup();
    mockFetchSequence();
    render(<SaleFormContent sale={null} onSuccess={vi.fn()} />);

    await screen.findByText("Productos");
    const trashButton = screen.getByRole("button", { name: "Quitar producto 1" });
    await user.click(trashButton);
    expect(mockedToast.error).toHaveBeenCalledWith(
      "Debe tener al menos un producto",
    );
  });

  it("actualiza una venta existente con PUT", async () => {
    const mocked = mockFetchSequence();
    mocked.mockResolvedValueOnce({ isOpen: true }); // /api/cash-records/open
    mocked.mockResolvedValueOnce({}); // PUT /api/sales/SALE-001

    const onSuccess = vi.fn();
    const saleFixture = {
      id: "SALE-001",
      clientId: null,
      clientName: "Ana Gómez",
      branchId: "b1",
      discount: 0,
      total: 50,
      paymentMethod: "efectivo",
      payments: [{ method: "efectivo", amount: 50 }],
      saleDetails: "",
      notes: "Nota original",
      items: [
        {
          productId: "bp1",
          product: { name: "Cámara HD" },
          quantity: 1,
          price: 50,
          subtotal: 50,
        },
      ],
    };
    render(<SaleFormContent sale={saleFixture as any} onSuccess={onSuccess} />);

    // waitFor con query fresca: el render async (fetches) puede desmontar
    // transitoriamente el nodo detectado por findBy* → referencia stale
    await waitFor(() =>
      expect(screen.getByText("Cámara HD")).toBeInTheDocument(),
    );
    expect(
      screen.getByRole("button", { name: "Actualizar Venta" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/Nota de venta/)).toHaveValue("Nota original");

    const { fireEvent } = await import("@testing-library/react");
    fireEvent.submit(document.getElementById("sale-form")!);

    await waitFor(() => expect(onSuccess).toHaveBeenCalled());
    expect(mockedToast.success).toHaveBeenCalledWith(
      "Venta actualizada correctamente",
    );
    const putCall = mocked.mock.calls.find(
      (call) => call[0] === "/api/sales/SALE-001",
    );
    expect(putCall).toBeDefined();
    expect(putCall![1]?.method).toBe("PUT");
  });
});
