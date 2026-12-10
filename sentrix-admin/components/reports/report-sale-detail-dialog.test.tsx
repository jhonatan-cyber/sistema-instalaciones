import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  ReportSaleDetailDialog,
  type ReportSaleRow,
} from "./report-sale-detail-dialog";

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

const mockToast = vi.hoisted(() => ({
  loading: vi.fn(),
  dismiss: vi.fn(),
  success: vi.fn(),
  error: vi.fn(),
}));
vi.mock("sonner", () => ({ toast: mockToast }));

const splitSale: ReportSaleRow = {
  id: "V-00012345",
  date: "2026-08-01T10:30:00",
  client: "Ana Gómez",
  seller: "Vendedor Uno",
  branch: "Sucursal Centro",
  paymentMethod: "mixto",
  payments: [
    { method: "efectivo", amount: 25 },
    { method: "qr", amount: 15 },
  ],
  products: "2× Cámara HD\n1× Cable HDMI",
  subtotal: 40,
  discount: 5,
  total: 35,
  investment: 12,
  profit: 23,
};

// El diálogo renderiza la vista en pantalla y la vista de impresión, así que
// muchos textos aparecen más de una vez: usamos getAllByText.
function expectText(text: string | RegExp) {
  expect(screen.getAllByText(text).length).toBeGreaterThan(0);
}

const secondSale: ReportSaleRow = {
  ...splitSale,
  id: "V-00099999",
  client: "Carlos Ruiz",
  paymentMethod: "efectivo",
  payments: null,
  total: 80,
  subtotal: 80,
  profit: 50,
};

function renderDialog(
  sale: ReportSaleRow | null = splitSale,
  open = true,
  overrides: Partial<Parameters<typeof ReportSaleDetailDialog>[0]> = {},
) {
  const onOpenChange = vi.fn();
  const utils = render(
    <ReportSaleDetailDialog
      open={open}
      onOpenChange={onOpenChange}
      sale={sale}
      {...overrides}
    />,
  );
  return { onOpenChange, ...utils };
}

describe("ReportSaleDetailDialog", () => {
  beforeEach(() => {
    vi.clearAllMocks();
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

  it("muestra el desglose por sucursal destacado con la sucursal de la venta", () => {
    renderDialog();
    expectText("Sucursal");
    expectText("Sucursal Centro");
  });

  it("muestra el desglose de pagos divididos en el método de pago", () => {
    renderDialog();
    expectText("Mixto");
    // El desglose está en un span dentro del método de pago
    expectText(/Efectivo Bs 25/);
    expectText(/QR Bs 15/);
  });

  it("muestra la información general, productos y totales", () => {
    renderDialog();
    expectText("Ana Gómez");
    expectText("Vendedor Uno");
    expectText(/2× Cámara HD/);
    expectText(/1× Cable HDMI/);
    expectText("Bs 35");
    expectText("Bs 23");
    expectText("Bs 12");
  });

  it("cierra al hacer click en Cerrar", async () => {
    const user = userEvent.setup();
    const { onOpenChange } = renderDialog();
    await user.click(screen.getByRole("button", { name: "Cerrar" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("muestra el método único sin desglose cuando no hay pagos divididos", () => {
    renderDialog({
      ...splitSale,
      paymentMethod: "efectivo",
      payments: null,
    });
    expectText("Efectivo");
    expect(screen.queryByText("Mixto")).not.toBeInTheDocument();
  });

  it("descarga el PDF con el id de la venta al hacer click en PDF", async () => {
    const user = userEvent.setup();
    renderDialog();

    await user.click(screen.getByRole("button", { name: "PDF" }));
    await waitFor(() => expect(mockHtml2canvas).toHaveBeenCalled());
    await waitFor(() => expect(mockSave).toHaveBeenCalledWith("Venta-V-00012345.pdf"));
    expect(mockToast.success).toHaveBeenCalledWith("PDF descargado correctamente");
  });

  it("muestra toast de error si falla la generación del PDF", async () => {
    const user = userEvent.setup();
    mockHtml2canvas.mockRejectedValue(new Error("boom"));
    renderDialog();

    await user.click(screen.getByRole("button", { name: "PDF" }));
    await waitFor(() => expect(mockToast.error).toHaveBeenCalledWith("Error al generar el PDF"));
  });

  it("navega a la venta siguiente/anterior de la misma sucursal", async () => {
    const user = userEvent.setup();
    const onNavigate = vi.fn();
    renderDialog(splitSale, true, {
      branchSales: [splitSale, secondSale],
      onNavigate,
    });

    // Primera venta de la sucursal: Anterior deshabilitado, Siguiente habilitado
    expect(screen.getByRole("button", { name: "← Anterior" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Siguiente →" })).toBeEnabled();
    expectText(/1 de 2/);

    await user.click(screen.getByRole("button", { name: "Siguiente →" }));
    expect(onNavigate).toHaveBeenCalledWith(secondSale);
  });

  it("deshabilita la navegación en los extremos de la lista", async () => {
    renderDialog(secondSale, true, {
      branchSales: [splitSale, secondSale],
      onNavigate: vi.fn(),
    });

    expect(screen.getByRole("button", { name: "← Anterior" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Siguiente →" })).toBeDisabled();
  });

  it("deshabilita ambos botones sin lista de la misma sucursal", async () => {
    renderDialog();

    expect(screen.getByRole("button", { name: "← Anterior" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Siguiente →" })).toBeDisabled();
  });
});
