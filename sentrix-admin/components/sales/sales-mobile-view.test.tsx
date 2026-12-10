import { render, screen, waitFor } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import type { Sale } from "@/lib/types";
import { SalesMobileView } from "./sales-mobile-view";

function saleFixture(overrides: Partial<Sale> = {}): Sale {
  return {
    id: "SALE-001",
    date: "2026-08-05",
    clientName: "Juan Perez",
    client: { id: "c1", firstName: "Juan", lastName: "Perez", active: true, totalPurchases: 0, creditBalance: 0, createdAt: new Date() },
    sellerName: "Maria Lopez",
    seller: { id: "u1", firstName: "Maria", lastName: "Lopez", role: "vendedor" } as any,
    branchName: "Sucursal Centro",
    subtotal: 100,
    tax: 13,
    discount: 0,
    total: 113,
    paymentMethod: "efectivo",
    status: "completada",
    clientId: "c1",
    sellerUserId: "u1",
    installationCost: 0,
    installerCommission: 0,
    items: [],
    createdAt: new Date(),
    ...overrides,
  };
}

function renderMobile(props: Partial<Parameters<typeof SalesMobileView>[0]> = {}) {
  const callbacks = {
    onEdit: vi.fn(),
    onDelete: vi.fn(),
    onView: vi.fn(),
    onCancel: vi.fn(),
  };
  render(
    <SalesMobileView
      sales={props.sales ?? []}
      isLoading={props.isLoading ?? false}
      emptyMessage={props.emptyMessage}
      onEdit={callbacks.onEdit}
      onDelete={callbacks.onDelete}
      onView={callbacks.onView}
      onCancel={callbacks.onCancel}
      canEdit={props.canEdit}
      canDelete={props.canDelete}
      canViewDetails={props.canViewDetails}
      canToggleStatus={props.canToggleStatus}
    />
  );
  return callbacks;
}

describe("SalesMobileView", () => {
  it("shows loading spinner", () => {
    renderMobile({ isLoading: true });
    expect(screen.getByText("Cargando ventas…")).toBeInTheDocument();
  });

  it("shows empty state with custom message", () => {
    renderMobile({ emptyMessage: "Sin ventas en este período" });
    expect(screen.getByText("Sin ventas en este período")).toBeInTheDocument();
  });

  it("shows default empty message", () => {
    renderMobile();
    expect(screen.getByText("No hay ventas registradas")).toBeInTheDocument();
  });

  it("renders a completed sale with formatted data", () => {
    renderMobile({ sales: [saleFixture()] });
    expect(screen.queryByText(/SALE-001/)).not.toBeInTheDocument();
    expect(screen.getByText("Completada")).toBeInTheDocument();
    expect(screen.getByText(/Efectivo Bs/)).toBeInTheDocument();
    expect(screen.getByText("Cliente:")).toBeInTheDocument();
    expect(screen.getAllByText("Juan Perez").length).toBeGreaterThan(0);
    expect(screen.getByText("Maria Lopez")).toBeInTheDocument();
    expect(screen.getByText("Sucursal Centro")).toBeInTheDocument();
    expect(screen.getByText("Subtotal:")).toBeInTheDocument();
    expect(screen.getByText("Bs 100")).toBeInTheDocument();
    expect(screen.getByText("Bs 13")).toBeInTheDocument();
    expect(screen.getByText("Bs 113")).toBeInTheDocument();
  });

  it("shows pending and cancelled statuses", () => {
    const { rerender } = render(
      <SalesMobileView
        sales={[saleFixture({ status: "pendiente" })]}
        isLoading={false}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onView={vi.fn()}
        onCancel={vi.fn()}
      />
    );
    expect(screen.getByText("Pendiente")).toBeInTheDocument();

    rerender(
      <SalesMobileView
        sales={[saleFixture({ status: "cancelada" })]}
        isLoading={false}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onView={vi.fn()}
        onCancel={vi.fn()}
      />
    );
    expect(screen.getByText("Cancelada")).toBeInTheDocument();
  });

  it("shows discount when greater than zero", () => {
    renderMobile({ sales: [saleFixture({ discount: 20, total: 93 })] });
    expect(screen.getByText("Descuento:")).toBeInTheDocument();
    expect(screen.getByText("-Bs 20")).toBeInTheDocument();
  });

  it("shows raw payment method for unknown methods", () => {
    renderMobile({ sales: [saleFixture({ paymentMethod: "criptomoneda" })] });
    expect(screen.getByText(/criptomoneda Bs/)).toBeInTheDocument();
  });

  it("opens dropdown and triggers view/edit/annul actions", async () => {
    const user = userEvent.setup();
    const callbacks = renderMobile({ sales: [saleFixture()] });

    await user.click(screen.getByRole("button", { name: "Más acciones" }));
    await user.click(await screen.findByText("Ver detalle"));
    expect(callbacks.onView).toHaveBeenCalledWith(
      expect.objectContaining({ id: "SALE-001" })
    );

    await user.click(screen.getByRole("button", { name: "Más acciones" }));
    await user.click(await screen.findByText("Editar"));
    expect(callbacks.onEdit).toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Más acciones" }));
    await user.click(await screen.findByText("Anular venta"));
    expect(callbacks.onCancel).toHaveBeenCalled();
  }, 10000);

  it("hides view and annul actions without permissions", async () => {
    const user = userEvent.setup();
    renderMobile({
      sales: [saleFixture()],
      canViewDetails: false,
      canToggleStatus: false,
    });

    await user.click(screen.getByRole("button", { name: "Más acciones" }));
    expect(screen.queryByText("Ver detalle")).not.toBeInTheDocument();
    expect(screen.queryByText("Anular venta")).not.toBeInTheDocument();
    // Editar sigue disponible
    await waitFor(() => expect(screen.getByText("Editar")).toBeInTheDocument());
  });

  it("does not offer edit or annul for cancelled sales", async () => {
    const user = userEvent.setup();
    renderMobile({ sales: [saleFixture({ status: "cancelada" })] });

    await user.click(screen.getByRole("button", { name: "Más acciones" }));
    expect(screen.queryByText("Editar")).not.toBeInTheDocument();
    expect(screen.queryByText("Anular venta")).not.toBeInTheDocument();
    // Ver detalle sí
    await waitFor(() => expect(screen.getByText("Ver detalle")).toBeInTheDocument());
  });
});
