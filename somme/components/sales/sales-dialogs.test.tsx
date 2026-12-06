import { render, screen } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import type { Sale } from "@/lib/types";
import { SalesDialogs } from "./sales-dialogs";

const sale: Sale = {
  id: "SALE-001",
  date: "2026-08-05",
  clientName: "Juan",
  total: 100,
  paymentMethod: "efectivo",
  status: "completada",
  clientId: null,
  sellerUserId: "u1",
  subtotal: 100,
  installationCost: 0,
  tax: 0,
  discount: 0,
  installerCommission: 0,
  items: [],
  createdAt: new Date(),
} as Sale;

// Mocks: los diálogos hijos son pesados (form con react-hook-form, Radix).
// Aquí solo se verifica el cableado de SalesDialogs.
vi.mock("./sale-form-dialog", () => ({
  SaleFormDialog: (props: any) => (
    <div data-testid="sale-form-dialog">
      <span data-testid="form-sale-id">{props.sale?.id ?? "null"}</span>
      <span data-testid="form-open">{String(props.open)}</span>
    </div>
  ),
}));

vi.mock("./sale-detail-dialog", () => ({
  SaleDetailDialog: (props: any) => (
    <div data-testid="sale-detail-dialog">
      <span data-testid="detail-sale-id">{props.sale?.id ?? "null"}</span>
      <span data-testid="detail-open">{String(props.open)}</span>
    </div>
  ),
}));

vi.mock("@/components/ui/confirm-dialog", () => ({
  ConfirmDialog: ({ open, onConfirm, onOpenChange, title, confirmLabel, cancelLabel, children }: any) => (
    <div data-testid={`confirm-${title}`}>
      <h4>{title}</h4>
      {open ? (
        <>
          {children}
          <button onClick={onConfirm}>{confirmLabel}</button>
          <button onClick={() => onOpenChange(false)}>{cancelLabel}</button>
        </>
      ) : null}
    </div>
  ),
}));

function renderDialogs(overrides: Partial<Parameters<typeof SalesDialogs>[0]> = {}) {
  const callbacks = {
    onFormOpenChange: vi.fn(),
    onFormSuccess: vi.fn(),
    onDeleteDialogOpenChange: vi.fn(),
    onDeleteConfirm: vi.fn(),
    onDetailsOpenChange: vi.fn(),
    onCancelDialogOpenChange: vi.fn(),
    onCancelConfirm: vi.fn(),
  };
  render(
    <SalesDialogs
      formOpen={false}
      onFormOpenChange={callbacks.onFormOpenChange}
      selectedSale={null}
      onFormSuccess={callbacks.onFormSuccess}
      deleteDialogOpen={false}
      onDeleteDialogOpenChange={callbacks.onDeleteDialogOpenChange}
      onDeleteConfirm={callbacks.onDeleteConfirm}
      saleToDelete={null}
      detailsOpen={false}
      onDetailsOpenChange={callbacks.onDetailsOpenChange}
      saleToView={null}
      cancelDialogOpen={false}
      onCancelDialogOpenChange={callbacks.onCancelDialogOpenChange}
      saleToCancel={null}
      onCancelConfirm={callbacks.onCancelConfirm}
      {...overrides}
    />
  );
  return callbacks;
}

describe("SalesDialogs", () => {
  it("passes open and sale to the form and detail dialogs", () => {
    renderDialogs({ formOpen: true, selectedSale: sale, detailsOpen: true, saleToView: sale });
    expect(screen.getByTestId("sale-form-dialog")).toBeInTheDocument();
    expect(screen.getByTestId("form-open")).toHaveTextContent("true");
    expect(screen.getByTestId("form-sale-id")).toHaveTextContent("SALE-001");
    expect(screen.getByTestId("detail-open")).toHaveTextContent("true");
    expect(screen.getByTestId("detail-sale-id")).toHaveTextContent("SALE-001");
  });

  it("shows the delete confirmation with the sale id and confirms", async () => {
    const user = userEvent.setup();
    const callbacks = renderDialogs({
      deleteDialogOpen: true,
      saleToDelete: sale,
    });
    expect(screen.getByText("¿Eliminar venta?")).toBeInTheDocument();
    expect(screen.getByText("SALE-001")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Eliminar" }));
    expect(callbacks.onDeleteConfirm).toHaveBeenCalled();
  });

  it("closes the delete confirmation with cancel", async () => {
    const user = userEvent.setup();
    const callbacks = renderDialogs({ deleteDialogOpen: true, saleToDelete: sale });
    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(callbacks.onDeleteDialogOpenChange).toHaveBeenCalledWith(false);
  });

  it("shows the cancel-sale confirmation and confirms", async () => {
    const user = userEvent.setup();
    const callbacks = renderDialogs({
      cancelDialogOpen: true,
      saleToCancel: sale,
    });
    expect(screen.getByText("¿Anular venta?")).toBeInTheDocument();
    expect(screen.getByText(/Se anulará la venta/)).toBeInTheDocument();
    expect(screen.getByText(/Se devolverá el stock de todos los productos/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Anular" }));
    expect(callbacks.onCancelConfirm).toHaveBeenCalled();
  });

  it("closes the cancel-sale confirmation with cancel", async () => {
    const user = userEvent.setup();
    const callbacks = renderDialogs({ cancelDialogOpen: true, saleToCancel: sale });
    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(callbacks.onCancelDialogOpenChange).toHaveBeenCalledWith(false);
  });
});
