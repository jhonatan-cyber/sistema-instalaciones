import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { WebSalesReportTab } from "./web-sales-report-tab";
import { apiFetchJson } from "@/lib/api-config";
import { useToast } from "@/hooks/use-toast";
import { saveAs } from "file-saver";

vi.mock("@/lib/api-config", () => ({ apiFetchJson: vi.fn() }));
vi.mock("@/hooks/use-toast", () => ({ useToast: vi.fn() }));
vi.mock("@/components/reports/lazy-charts", () => import("../../test/reports-charts-mock"));
vi.mock("exceljs", () => ({
  Workbook: vi.fn().mockImplementation(() => ({
    creator: "",
    addWorksheet: vi.fn(() => ({ addRow: vi.fn() })),
    xlsx: { writeBuffer: vi.fn().mockResolvedValue(new ArrayBuffer(8)) },
  })),
}));
vi.mock("file-saver", () => ({ saveAs: vi.fn() }));

const branches = [{ id: "1", name: "Sucursal Centro" }];

const webData = {
  totalSales: 15000,
  totalOrders: 60,
  completedOrders: 50,
  pendingOrders: 6,
  cancelledOrders: 4,
  averageTicket: 250,
  cancellationRate: 6.7,
  itemsSold: 120,
  salesByDay: [{ date: "2026-08-01", total: 800, orders: 4 }],
  ordersByStatus: [
    { status: "completed", value: 50 },
    { status: "pending", value: 6 },
    { status: "cancelled", value: 4 },
  ],
  salesByPaymentMethod: [{ method: "qr", total: 9000, count: 40, percentage: 60 }],
  ordersByDeliveryMethod: [{ method: "pickup", count: 30 }],
  topProducts: [{ name: "Cámara HD", quantity: 20, total: 8000 }],
  ordersList: [
    {
      id: "1", code: "WEB-001", customerName: "María Pérez",
      createdAt: "2026-08-01T10:00:00", total: 500,
      businessStatus: "completed", paymentMethod: "qr",
      deliveryMethod: "pickup", itemsCount: 2,
    },
    {
      id: "2", code: "WEB-002", customerName: "Pedro Gómez",
      createdAt: "2026-08-02T10:00:00", total: 300,
      businessStatus: "cancelled", paymentMethod: "efectivo",
      deliveryMethod: "delivery", itemsCount: 1,
    },
    {
      id: "3", code: "WEB-003", customerName: "Sofía Rojas",
      createdAt: "2026-08-03T10:00:00", total: 200,
      businessStatus: "pending", paymentMethod: "tarjeta",
      deliveryMethod: "pickup", itemsCount: 3,
    },
  ],
};

const toast = vi.fn();

describe("WebSalesReportTab", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useToast).mockReturnValue({ toast, dismiss: vi.fn(), toasts: [] });
    vi.mocked(apiFetchJson).mockResolvedValue(webData);
  });

  it("muestra el skeleton mientras carga", () => {
    render(<WebSalesReportTab branches={branches} isLoading={false} />);
    expect(document.querySelector(".animate-pulse")).toBeInTheDocument();
  });

  it("carga los datos y renderiza KPIs, estados y el listado", async () => {
    render(<WebSalesReportTab branches={branches} isLoading={false} />);

    await waitFor(() =>
      expect(apiFetchJson).toHaveBeenCalledWith(
        expect.stringContaining("/api/reports/web-sales?startDate=")
      )
    );
    await waitFor(() => expect(screen.getByText("WEB-001")).toBeInTheDocument());

    // KPIs
    expect(screen.getByText("Ventas Web")).toBeInTheDocument();
    expect(screen.getByText(/Bs\s*15\.000/)).toBeInTheDocument();
    expect(screen.getByText("6.7%")).toBeInTheDocument(); // cancelación
    expect(screen.getByText("Completados")).toBeInTheDocument();
    expect(screen.getByText("50")).toBeInTheDocument();
    expect(screen.getByText("Pendientes")).toBeInTheDocument();
    expect(screen.getByText("6")).toBeInTheDocument();
    // Gráficos
    expect(screen.getAllByTestId("chart-stub").length).toBeGreaterThan(0);
    // Top productos
    expect(screen.getByText("Cámara HD")).toBeInTheDocument();
    // Listado con badges de estado y métodos de entrega
    expect(screen.getByText("María Pérez")).toBeInTheDocument();
    expect(screen.getByText("Completado")).toBeInTheDocument();
    expect(screen.getByText("Cancelado")).toBeInTheDocument();
    expect(screen.getByText("Pendiente")).toBeInTheDocument();
    // 2 pedidos con pickup y 1 con envío
    expect(screen.getAllByText("Recojo")).toHaveLength(2);
    expect(screen.getAllByText("Envío")).toHaveLength(1);
    expect(screen.queryByText("No hay pedidos web en este período.")).not.toBeInTheDocument();
  });

  it("muestra el vacío de top productos y de pedidos", async () => {
    vi.mocked(apiFetchJson).mockResolvedValue({ ...webData, topProducts: [], ordersList: [] });
    render(<WebSalesReportTab branches={branches} isLoading={false} />);
    await waitFor(() =>
      expect(screen.getByText("No hay pedidos web en este período.")).toBeInTheDocument()
    );
    expect(screen.getByText("No hay productos vendidos en el período.")).toBeInTheDocument();
  });

  it("muestra toast de error cuando falla la carga", async () => {
    vi.mocked(apiFetchJson).mockRejectedValue(new Error("network"));
    render(<WebSalesReportTab branches={branches} isLoading={false} />);
    await waitFor(() =>
      expect(toast).toHaveBeenCalledWith(
        expect.objectContaining({ title: "Error al cargar reporte", variant: "destructive" })
      )
    );
  });

  it("exporta el Excel con saveAs y notifica", async () => {
    const user = userEvent.setup();
    render(<WebSalesReportTab branches={branches} isLoading={false} />);
    await waitFor(() => expect(screen.getByText("WEB-001")).toBeInTheDocument());

    await user.click(screen.getByRole("button", { name: /Exportar PDF/ }));
    await waitFor(() =>
      expect(saveAs).toHaveBeenCalledWith(
        expect.any(Blob),
        expect.stringContaining("reporte-ventas-web-")
      )
    );
    expect(toast).toHaveBeenCalledWith(
      expect.objectContaining({ title: "Reporte exportado" })
    );
  });

  it("muestra toast de error si falla la exportación", async () => {
    const user = userEvent.setup();
    vi.mocked(saveAs).mockImplementation(() => {
      throw new Error("disk full");
    });
    render(<WebSalesReportTab branches={branches} isLoading={false} />);
    await waitFor(() => expect(screen.getByText("WEB-001")).toBeInTheDocument());

    await user.click(screen.getByRole("button", { name: /Exportar PDF/ }));
    await waitFor(() =>
      expect(toast).toHaveBeenCalledWith(
        expect.objectContaining({ title: "Error al exportar", variant: "destructive" })
      )
    );
  });
});
