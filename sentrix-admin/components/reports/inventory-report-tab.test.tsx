import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { InventoryReportTab } from "./inventory-report-tab";
import { apiFetchJson } from "@/lib/api-config";
import { useToast } from "@/hooks/use-toast";
import { exportInventoryReportPDF } from "@/lib/export-inventory-report-pdf";

vi.mock("@/lib/api-config", () => ({ apiFetchJson: vi.fn() }));
vi.mock("@/hooks/use-toast", () => ({ useToast: vi.fn() }));
vi.mock("@/lib/export-inventory-report-pdf", () => ({
  exportInventoryReportPDF: vi.fn(),
}));
vi.mock("@/components/inventory/products-export-button", () => ({
  ProductsExportButton: () => <button>Exportar Productos</button>,
}));
vi.mock("@/components/reports/lazy-charts", () => import("../../test/reports-charts-mock"));

const branches = [
  { id: "1", name: "Sucursal Centro" },
  { id: "2", name: "Sucursal Norte" },
];

const inventoryData = {
  totalProducts: 120,
  totalValue: 50000,
  totalSaleValue: 75000,
  potentialProfit: 25000,
  lowStockCount: 3,
  outOfStockCount: 2,
  productsByCategory: [
    { category: "Electrónica", count: 30, value: 20000, saleValue: 30000 },
  ],
  productsByBranch: [
    { branch: "Centro", count: 60, value: 30000 },
    { branch: "Norte", count: 60, value: 20000 },
  ],
  lowStockProducts: [
    {
      name: "Cable HDMI", code: "C-01", category: "Electrónica", branch: "Centro",
      stock: 2, minimumStock: 5, purchasePrice: 20, salePrice: 35,
    },
  ],
  outOfStockProducts: [
    {
      name: "Webcam", code: "W-01", category: "Electrónica", branch: "Norte",
      minimumStock: 3, purchasePrice: 60, salePrice: 90,
    },
  ],
  rotation: [
    {
      name: "Cámara HD", code: "CAM-1", category: "Electrónica", branch: "Centro",
      stock: 14, soldQty90d: 25, revenue90d: 18000, profit90d: 4200,
      purchasePrice: 300, salePrice: 500,
    },
  ],
  productList: [
    {
      name: "Cable HDMI", code: "C-01", category: "Electrónica", branch: "Centro",
      stock: 2, minimumStock: 5, purchasePrice: 20, salePrice: 35,
      stockValue: 40, saleValue: 70, status: "bajo",
    },
    {
      name: "Webcam", code: "W-01", category: "Electrónica", branch: "Norte",
      stock: 0, minimumStock: 3, purchasePrice: 60, salePrice: 90,
      stockValue: 0, saleValue: 0, status: "agotado",
    },
    {
      name: "Monitor", code: "M-01", category: "Electrónica", branch: "Centro",
      stock: 10, minimumStock: 2, purchasePrice: 800, salePrice: 1000,
      stockValue: 8000, saleValue: 10000, status: "ok",
    },
  ],
};

const toast = vi.fn();

describe("InventoryReportTab", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useToast).mockReturnValue({ toast, dismiss: vi.fn(), toasts: [] });
    vi.mocked(apiFetchJson)
      .mockResolvedValueOnce({ data: [{ id: "c1", name: "Electrónica" }] })
      .mockResolvedValue(inventoryData);
  });

  it("carga categorías e inventario y renderiza KPIs, barra y tablas", async () => {
    render(<InventoryReportTab branches={branches} isLoading={false} />);

    await waitFor(() =>
      expect(apiFetchJson).toHaveBeenCalledWith(expect.stringContaining("/api/reports/inventory?"))
    );
    // Carga de categorías (inmediata) y de inventario (debounce)
    expect(apiFetchJson).toHaveBeenCalledWith("/api/categories");

    await waitFor(() => expect(screen.getByText("Listado Completo de Productos")).toBeInTheDocument());

    // KPIs
    expect(screen.getByText("Total Productos")).toBeInTheDocument();
    expect(screen.getByText("120")).toBeInTheDocument();
    // Bs 50.000 aparece en el KPI de Valor Inventario y en la barra de inversión
    expect(screen.getAllByText(/Bs\s*50\.000/).length).toBeGreaterThan(0);
    expect(screen.getByText("Stock Bajo")).toBeInTheDocument();
    expect(screen.getByText("Sin Stock")).toBeInTheDocument();

    // Barra de inversión vs ganancia
    expect(screen.getByText("Inversión vs Ganancia Potencial")).toBeInTheDocument();
    expect(screen.getByText(/Ganancia potencial: Bs\s*25\.000/)).toBeInTheDocument();

    // Gráficos
    expect(screen.getAllByTestId("chart-stub").length).toBeGreaterThan(0);
    // Inventario por sucursal (2 sucursales)
    expect(screen.getByText("Inventario por Sucursal")).toBeInTheDocument();

    // Tablas: rotación, stock bajo, agotados, listado
    expect(screen.getByText("Rotación de Productos — Últimos 90 días")).toBeInTheDocument();
    expect(screen.getByText("Stock Bajo (1)")).toBeInTheDocument();
    expect(screen.getByText("Productos Agotados (1)")).toBeInTheDocument();
    // Badges de estado
    expect(screen.getByText("Agotado")).toBeInTheDocument();
    expect(screen.getAllByText("Stock bajo").length).toBeGreaterThan(0);
    expect(screen.getByText("OK")).toBeInTheDocument();
  });

  it("muestra toast de error cuando falla la carga de inventario", async () => {
    vi.mocked(apiFetchJson).mockReset();
    vi.mocked(apiFetchJson).mockResolvedValueOnce({ data: [] });
    vi.mocked(apiFetchJson).mockRejectedValue(new Error("network"));
    render(<InventoryReportTab branches={branches} isLoading={false} />);
    await waitFor(() =>
      expect(toast).toHaveBeenCalledWith(
        expect.objectContaining({ title: "Error al cargar datos", variant: "destructive" })
      )
    );
  });

  it("exporta el PDF con sucursal y categoría", async () => {
    const user = userEvent.setup();
    render(<InventoryReportTab branches={branches} isLoading={false} />);
    await waitFor(() =>
      expect(screen.getByRole("button", { name: /Exportar PDF/ })).toBeEnabled()
    );

    await user.click(screen.getByRole("button", { name: /Exportar PDF/ }));
    expect(exportInventoryReportPDF).toHaveBeenCalledWith(
      inventoryData,
      expect.objectContaining({ branchName: "Todas las sucursales", categoryName: "Todas las categorías" })
    );
    expect(toast).toHaveBeenCalledWith(
      expect.objectContaining({ title: "PDF exportado correctamente" })
    );
  });

  it("al cambiar de sucursal re-fetcha con branchId", async () => {
    const user = userEvent.setup();
    render(<InventoryReportTab branches={branches} isLoading={false} />);
    await waitFor(() => expect(screen.getByText("Total Productos")).toBeInTheDocument());

    await user.click(screen.getAllByRole("combobox")[0]);
    const option = screen
      .getAllByRole("option")
      .find((o) => o.textContent?.trim() === "Sucursal Norte");
    expect(option).toBeTruthy();
    await user.click(option!);

    await waitFor(() =>
      expect(apiFetchJson).toHaveBeenCalledWith(expect.stringContaining("branchId=2"))
    );
  });

  it("muestra las categorías cargadas en el select", async () => {
    const user = userEvent.setup();
    render(<InventoryReportTab branches={branches} isLoading={false} />);
    await waitFor(() => expect(screen.getByText("Total Productos")).toBeInTheDocument());

    // combobox[0] = sucursal, [1] = categoría
    await user.click(screen.getAllByRole("combobox")[1]);
    expect(
      screen.getAllByRole("option").some((o) => o.textContent?.trim() === "Electrónica")
    ).toBe(true);
  });
});
