import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { QuotationDetailDialog } from "./quotation-detail-dialog";
import type { Product, Quotation } from "@/lib/types";

const mocks = vi.hoisted(() => ({
  generatePdf: vi.fn(),
  print: vi.fn(),
  toastLoading: vi.fn(),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
}));

vi.mock("@/lib/pdf-generator", () => ({
  generateQuotationPDF: mocks.generatePdf,
}));
vi.mock("react-to-print", () => ({ useReactToPrint: () => mocks.print }));
vi.mock("sonner", () => ({
  toast: {
    loading: mocks.toastLoading,
    success: mocks.toastSuccess,
    error: mocks.toastError,
  },
}));
vi.mock("next/image", () => ({
  default: ({ alt, src }: { alt: string; src: string }) => (
    <img alt={alt} src={src} />
  ),
}));
vi.mock("@/components/ui/modal-layout", () => ({
  ModalLayout: ({
    title,
    description,
    actions,
    children,
  }: {
    title: string;
    description: string;
    actions: Array<{ label: string; onClick: () => unknown }>;
    children: React.ReactNode;
  }) => (
    <section role="dialog" aria-label={title}>
      <h2>{title}</h2>
      <p>{description}</p>
      {actions.map((action) => (
        <button key={action.label} type="button" onClick={action.onClick}>
          {action.label}
        </button>
      ))}
      {children}
    </section>
  ),
}));

const quotation: Quotation = {
  id: "quote-1",
  date: "2026-12-01",
  clientId: null,
  clientName: "Ada Lovelace",
  clientPhone: "555-0100",
  clientAddress: "Main Street 1",
  sellerUserId: "user-1",
  sellerName: "Grace Hopper",
  items: [
    {
      id: "item-1",
      quotationId: "quote-1",
      productId: "product-1",
      product: {
        name: "Cámara HD",
        brand: "Sentrix",
        model: "S-100",
      } as Product,
      quantity: 2,
      price: 100,
      subtotal: 200,
    },
  ],
  subtotal: 200,
  tax: 0,
  discount: 0,
  total: 200,
  validUntil: "2026-12-31",
  status: "pending",
  createdAt: new Date("2026-12-01T10:00:00.000Z"),
};

describe("QuotationDetailDialog", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.generatePdf.mockResolvedValue(undefined);
    mocks.toastLoading.mockReturnValue("toast-1");
  });

  it("renders product and client details and supports print/close actions", () => {
    const onOpenChange = vi.fn();
    render(
      <QuotationDetailDialog
        open
        onOpenChange={onOpenChange}
        quotation={quotation}
      />,
    );

    expect(
      screen.getByRole("dialog", { name: "Detalle Cotización" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Código: quote-1")).toBeInTheDocument();
    expect(screen.getAllByText("Ada Lovelace").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Cámara HD").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Sentrix").length).toBeGreaterThan(0);
    expect(screen.getAllByText("S-100").length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole("button", { name: "Imprimir" }));
    expect(mocks.print).toHaveBeenCalledOnce();

    fireEvent.click(screen.getByRole("button", { name: "Cerrar" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("generates a PDF and reports the result through the toast contract", async () => {
    render(
      <QuotationDetailDialog
        open
        onOpenChange={vi.fn()}
        quotation={quotation}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "PDF" }));

    await waitFor(() =>
      expect(mocks.generatePdf).toHaveBeenCalledWith(quotation),
    );
    expect(mocks.toastLoading).toHaveBeenCalledWith("Generando PDF...");
    expect(mocks.toastSuccess).toHaveBeenCalledWith(
      "PDF generado correctamente",
      { id: "toast-1" },
    );
  });
});
