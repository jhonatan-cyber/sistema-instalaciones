import type { ReactNode } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { StockEntryDialog } from "./stock-entry-dialog";

const mocks = vi.hoisted(() => ({
  apiFetchJson: vi.fn(),
  fetch: vi.fn(),
  toastError: vi.fn(),
  toastSuccess: vi.fn(),
}));

vi.mock("@/lib/api-config", () => ({ apiFetchJson: mocks.apiFetchJson }));
vi.mock("@/lib/auth-context", () => ({
  useAuth: () => ({ user: { id: "user-1" } }),
}));
vi.mock("sonner", () => ({
  toast: { error: mocks.toastError, success: mocks.toastSuccess },
}));
vi.mock("@/components/ui/modal-layout", () => ({
  ModalLayout: ({
    open,
    title,
    formId,
    submitLabel,
    children,
  }: {
    open: boolean;
    title: string;
    formId: string;
    submitLabel: string;
    children: ReactNode;
  }) =>
    open ? (
      <section role="dialog" aria-label={title}>
        <h2>{title}</h2>
        <button type="submit" form={formId}>
          {submitLabel}
        </button>
        {children}
      </section>
    ) : null,
}));

const productGroup = {
  id: "catalog-1",
  catalogProductId: "catalog-1",
  code: "CAM-1",
  name: "Cámara HD",
  totalStock: 5,
  stock: 5,
  minimumStock: 1,
  salePrice: 100,
  purchasePrice: 60,
  active: true,
  branchProducts: [
    {
      id: "product-1",
      branchId: "branch-1",
      branchName: "La Paz",
      stock: 5,
      active: true,
      purchasePrice: 60,
      salePrice: 100,
    },
  ],
};

describe("StockEntryDialog", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.apiFetchJson.mockResolvedValue({
      data: [productGroup],
      pagination: {},
    });
    mocks.fetch.mockResolvedValue({
      ok: true,
      json: async () => ({ success: true }),
    });
    vi.stubGlobal("fetch", mocks.fetch);
  });

  it("loads a grouped product and selects its active branch", async () => {
    const user = userEvent.setup();
    render(<StockEntryDialog open onOpenChange={vi.fn()} />);

    expect(
      await screen.findByRole("heading", { name: "Entrada de Stock" }),
    ).toBeInTheDocument();
    await user.click(screen.getAllByRole("combobox")[0]);
    await user.click(await screen.findByRole("option", { name: "Cámara HD" }));
    await screen.findByText("Stock en La Paz");
    expect(screen.getAllByText("Cámara HD")).toHaveLength(2);
    expect(screen.getByText("Stock en La Paz")).toBeInTheDocument();
    expect(screen.getByText("Proyección")).toBeInTheDocument();
    expect(mocks.apiFetchJson).toHaveBeenCalledWith(
      "/api/products?grouped=true&limit=500",
    );
  });

  it("shows purchase-specific fields after choosing the purchase reason", async () => {
    const user = userEvent.setup();
    render(<StockEntryDialog open onOpenChange={vi.fn()} />);
    await user.click(screen.getAllByRole("combobox")[0]);
    await user.click(await screen.findByRole("option", { name: "Cámara HD" }));
    await screen.findByText("Stock en La Paz");

    await user.click(screen.getAllByRole("combobox")[2]);
    await user.click(
      await screen.findByRole("option", { name: "Compra / Adquisicion" }),
    );

    expect(screen.getByText("Precio de compra")).toBeInTheDocument();
    expect(screen.getByText("Precio de venta")).toBeInTheDocument();
    expect(screen.getByText("Método de pago")).toBeInTheDocument();
  });

  it("rejects an empty reason without sending a stock entry", async () => {
    const user = userEvent.setup();
    render(<StockEntryDialog open onOpenChange={vi.fn()} />);
    await user.click(screen.getAllByRole("combobox")[0]);
    await user.click(await screen.findByRole("option", { name: "Cámara HD" }));
    await screen.findByText("Stock en La Paz");

    fireEvent.submit(document.getElementById("stock-entry-form")!);

    expect(
      await screen.findByText("La razon es requerida"),
    ).toBeInTheDocument();
    expect(mocks.fetch).not.toHaveBeenCalled();
  });
});
