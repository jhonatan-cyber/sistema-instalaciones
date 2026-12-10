import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SaleDetailDialog } from "./sale-detail-dialog";
import type { Sale } from "@/lib/types";
import { apiFetchJson } from "@/lib/api-config";

vi.mock("@/lib/api-config", () => ({
  apiFetchJson: vi.fn(),
}));

vi.mock("react-to-print", () => ({
  useReactToPrint: () => vi.fn(),
}));

const mockSave = vi.fn();
const mockAddPage = vi.fn();
vi.mock("jspdf", () => ({
  default: class {
    addImage() {}
    addPage() {
      mockAddPage();
    }
    save(...args: any[]) {
      mockSave(...args);
    }
  },
}));

const mockHtml2canvas = vi.fn();
vi.mock("html2canvas", () => ({
  default: (el: any, opts: any) => mockHtml2canvas(el, opts),
}));

const fullSale = {
  id: "SALE-00012345",
  date: "2026-08-01T10:30:00",
  clientName: "Ana Gómez",
  sellerName: "Vendedor Uno",
  branchName: "Sucursal Centro",
  paymentMethod: "efectivo",
  subtotal: 100,
  tax: 16,
  discount: 10,
  installationCost: 50,
  total: 156,
  saleDetails: "Detalle de la venta",
  installationDetails: "Detalle de instalación",
  notes: "Nota adicional",
  installer: { firstName: "Carlos", lastName: "Lima", phone: "71111111" },
  installerCommission: 20,
  installationScheduledAt: "2026-08-05T09:00:00",
  items: [
    {
      productId: "p1",
      product: { name: "Cámara HD", brand: "Hikvision", model: "DS-2CD" },
      quantity: 2,
      price: 50,
      subtotal: 100,
    },
  ],
} as unknown as Sale;

// El diálogo renderiza la vista en pantalla y la vista de impresión, así que
// muchos textos aparecen más de una vez: usamos getAllByText.
function expectText(text: string | RegExp) {
  expect(screen.getAllByText(text).length).toBeGreaterThan(0);
}

function renderDialog(sale: Sale | null = fullSale, open = true) {
  const onOpenChange = vi.fn();
  const utils = render(
    <SaleDetailDialog open={open} onOpenChange={onOpenChange} sale={sale} />,
  );
  return { onOpenChange, ...utils };
}

describe("SaleDetailDialog", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(apiFetchJson).mockImplementation(
      () => new Promise<Sale>(() => undefined),
    );
    mockHtml2canvas.mockResolvedValue({
      toDataURL: () => "data:image/png;base64,AAAA",
      width: 794,
      height: 1123,
    });
  });

  it("no renderiza nada cuando no hay venta", () => {
    const { container } = renderDialog(null);
    expect(container).toBeEmptyDOMElement();
  });

  it("muestra la información general y los productos", () => {
    renderDialog();

    expect(screen.getByText("Detalle Venta")).toBeInTheDocument();
    expect(screen.getByText("Código: SALE-00012345")).toBeInTheDocument();
    expectText("Ana Gómez");
    expectText("Vendedor Uno");
    expectText("Sucursal Centro");
    expectText("Efectivo");

    // Productos
    expectText("Cámara HD");
    expectText("Hikvision");
    expectText("DS-2CD");
    expectText("2"); // cantidad

    // Totales (subtotal, IVA, costo de instalación, TOTAL)
    expectText("Bs 100");
    expectText("Bs 16");
    expectText("Bs 50");
    expectText("Bs 156");
    expect(screen.queryByText("Detalle de Pagos")).not.toBeInTheDocument();
  });

  it("desglosa cada metodo y monto cuando la venta es mixta", () => {
    const mixedSale = {
      ...fullSale,
      paymentMethod: "mixto",
      payments: [
        { method: "efectivo", amount: 100 },
        { method: "qr", amount: 56 },
      ],
    } as unknown as Sale;

    renderDialog(mixedSale);

    expect(screen.getByText("Detalle de Pagos")).toBeInTheDocument();
    expectText("Efectivo");
    expectText("QR");
    expectText("Bs 100");
    expectText("Bs 56");
  });

  it("consulta el detalle actualizado cuando la lista mixta viene sin pagos", async () => {
    const staleListSale = {
      ...fullSale,
      id: "3e0dc8c9-bd17-4c15-9b30-52f0fa09ec3d",
      paymentMethod: "mixto",
      total: 2722,
      payments: undefined,
    } as Sale;
    vi.mocked(apiFetchJson).mockResolvedValueOnce({
      ...staleListSale,
      payments: [
        { method: "efectivo", amount: 1800 },
        { method: "qr", amount: 922 },
      ],
    });

    renderDialog(staleListSale);

    await waitFor(() => {
      expect(apiFetchJson).toHaveBeenCalledWith(
        "/api/sales/3e0dc8c9-bd17-4c15-9b30-52f0fa09ec3d",
        expect.objectContaining({ cache: "no-store" }),
      );
      expectText("Bs 1.800");
      expectText("Bs 922");
    });
  });

  it("muestra la información del instalador", () => {
    renderDialog();
    expectText("Información de Instalación");
    expectText("Carlos Lima");
    expectText("71111111");
    expectText("Bs 20"); // comisión
    expectText(/Fecha Programada/);
  });

  it("indica si la venta fue a instalador o cliente", () => {
    const installerSale = {
      ...fullSale,
      items: [
        {
          productId: "p1",
          product: { name: "Cámara HD", brand: "Hikvision", model: "DS-2CD" },
          quantity: 2,
          price: 50,
          priceType: "installer",
          subtotal: 100,
        },
      ],
    } as unknown as Sale;

    renderDialog(installerSale);

    expectText("Tipo de Venta");
    expectText("Instalador");
    expectText("Precio Instalador");
  });

  it("indica tipo de venta cliente y marca items mixtos", () => {
    const customerSale = {
      ...fullSale,
      items: [
        {
          productId: "p1",
          product: { name: "Cámara HD" },
          quantity: 1,
          price: 100,
          priceType: "customer",
          subtotal: 100,
        },
      ],
    } as unknown as Sale;

    renderDialog(customerSale);
    expectText("Tipo de Venta");
    expectText("Cliente");
    expectText("Precio Cliente");

    const mixedSale = {
      ...fullSale,
      items: [
        {
          productId: "p1",
          product: { name: "Cámara HD" },
          quantity: 1,
          price: 50,
          priceType: "installer",
          subtotal: 50,
        },
        {
          productId: "p2",
          product: { name: "Sensor" },
          quantity: 1,
          price: 50,
          priceType: "customer",
          subtotal: 50,
        },
      ],
    } as unknown as Sale;

    renderDialog(mixedSale);
    expectText("Tipo de Venta");
    expectText("Mixto");
  });

  it("indica que el tipo no está registrado en ventas anteriores", () => {
    renderDialog();
    expectText("Tipo de Venta");
    expectText("Sin registrar");
  });

  it("muestra la instalación pendiente cuando hay costo sin instalador", () => {
    const sale = { ...fullSale, installer: undefined } as unknown as Sale;
    renderDialog(sale);
    expect(screen.getByText("Instalación Pendiente")).toBeInTheDocument();
    expectText(/Costo: Bs 50/);
  });

  it("muestra los detalles y notas", () => {
    renderDialog();
    expectText("Detalles de Venta");
    expectText("Detalle de la venta");
    expectText("Detalles de Instalación");
    expectText("Detalle de instalación");
    expectText("Notas Adicionales");
    expectText("Nota adicional");
  });

  it("cierra el diálogo con el botón Cerrar", async () => {
    const user = userEvent.setup();
    const { onOpenChange } = renderDialog();
    await user.click(screen.getByRole("button", { name: "Cerrar" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("descarga el PDF con jsPDF y html2canvas", async () => {
    const user = userEvent.setup();

    // El componente crea un iframe y espera a que sus imágenes carguen; en
    // jsdom las imágenes del iframe (otro realm) nunca cargan, así que
    // simulamos un iframe cuyo documento no tiene imágenes.
    const fakeIframeDoc = {
      open: vi.fn(),
      write: vi.fn(),
      close: vi.fn(),
      querySelectorAll: () => [],
      body: {},
    };
    const fakeIframe = {
      style: {},
      contentWindow: { document: fakeIframeDoc },
    } as unknown as HTMLElement;

    const originalCreateElement = document.createElement.bind(document);
    vi.spyOn(document, "createElement").mockImplementation(((
      tag: string,
      options?: any,
    ) => {
      if (tag.toLowerCase() === "iframe")
        return fakeIframe as unknown as HTMLElement;
      return originalCreateElement(tag, options);
    }) as any);

    const originalAppendChild = document.body.appendChild.bind(document.body);
    vi.spyOn(document.body, "appendChild").mockImplementation(((node: Node) => {
      if (node === fakeIframe) return fakeIframe as unknown as Node;
      return originalAppendChild(node);
    }) as any);

    const originalRemoveChild = document.body.removeChild.bind(document.body);
    vi.spyOn(document.body, "removeChild").mockImplementation(((node: Node) => {
      if (node === fakeIframe) return fakeIframe as unknown as Node;
      return originalRemoveChild(node);
    }) as any);

    renderDialog();

    await user.click(screen.getByRole("button", { name: "PDF" }));

    await waitFor(() => expect(mockHtml2canvas).toHaveBeenCalled(), {
      timeout: 5000,
    });
    await waitFor(() => expect(mockSave).toHaveBeenCalled(), { timeout: 5000 });
    expect(mockSave).toHaveBeenCalledWith("Venta-00012345.pdf");
  });
});
