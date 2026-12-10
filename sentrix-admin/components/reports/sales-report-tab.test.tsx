import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { SalesReportTab } from "./sales-report-tab";
import { apiFetchJson } from "@/lib/api-config";
import { useToast } from "@/hooks/use-toast";
import { exportSalesReportPDF } from "@/lib/export-sales-report-pdf";
import { toLocalDateStr } from "@/lib/format-utils";

vi.mock("@/lib/api-config", () => ({ apiFetchJson: vi.fn() }));

vi.mock("@/hooks/use-toast", () => ({ useToast: vi.fn() }));

vi.mock("@/lib/export-sales-report-pdf", () => ({
  exportSalesReportPDF: vi.fn(),
}));

// El modal de detalle usa react-to-print / jspdf / html2canvas
vi.mock("react-to-print", () => ({ useReactToPrint: () => vi.fn() }));
vi.mock("jspdf", () => ({
  default: class {
    addImage() {}
    addPage() {}
    save() {}
  },
}));
vi.mock("html2canvas", () => ({
  default: () =>
    Promise.resolve({
      toDataURL: () => "data:image/png;base64,AAAA",
      width: 794,
      height: 1123,
    }),
}));

// Ambos paths de lazy-charts apuntan al mock compartido
vi.mock("@/components/charts/lazy-charts", () => import("../../test/reports-charts-mock"));
vi.mock("@/components/reports/lazy-charts", () => import("../../test/reports-charts-mock"));

const branches = [
  { id: "1", name: "Sucursal Centro" },
  { id: "2", name: "Sucursal Norte" },
];

const salesData = {
  totalSales: 12500,
  totalOrders: 42,
  averageTicket: 297.6,
  totalCustomers: 31,
  totalItems: 88,
  cancelledSales: 2,
  totalInvestment: 8000,
  totalProfit: 4500,
  profitMargin: 36,
  salesByDay: [{ date: "2026-08-01", total: 1500, orders: 5 }],
  topProducts: [
    { name: "Cámara HD", quantity: 8, total: 3200, investment: 1500, profit: 800 },
  ],
  salesByBranch: [{ branch: "Sucursal Centro", total: 9000, count: 30 }],
  salesByPaymentMethod: [
    { method: "efectivo", total: 8000, count: 30, percentage: 64 },
  ],
  salesByHour: [{ hour: "12:00", total: 2000, orders: 8 }],
  salesList: [
    {
      id: "V-001", date: "2026-08-01T10:00:00", client: "Ana Gómez",
      seller: "Luis Pérez", branch: "Centro", paymentMethod: "efectivo",
      products: "Cámara HD x1", subtotal: 1000, discount: 0, total: 1000,
      investment: 600, profit: 400,
    },
  ],
  comparison: { totalSales: 10000, totalOrders: 35, averageTicket: 280, totalCustomers: 25 },
};

const toast = vi.fn();

describe("SalesReportTab", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useToast).mockReturnValue({ toast, dismiss: vi.fn(), toasts: [] });
    vi.mocked(apiFetchJson).mockResolvedValue(salesData);
  });

  it("muestra el skeleton mientras carga sin datos", () => {
    render(<SalesReportTab branches={branches} isLoading={false} />);
    // isLoading inicial = true y sin datos → ReportSkeleton (Skeleton usa animate-pulse)
    expect(document.querySelector(".animate-pulse")).toBeInTheDocument();
  });

  it("carga los datos tras el debounce y renderiza KPIs, gráficos y listado", async () => {
    render(<SalesReportTab branches={branches} isLoading={false} />);

    const start = toLocalDateStr(new Date(new Date().getFullYear(), new Date().getMonth(), 1));
    await waitFor(() =>
      expect(apiFetchJson).toHaveBeenCalledWith(
        `/api/reports/sales?startDate=${start}&endDate=${toLocalDateStr()}`
      )
    );
    await waitFor(() => expect(screen.getByText("Listado de Ventas")).toBeInTheDocument());

    // KPIs (Bs 12.500 aparece también en los tooltips renderizados por el stub)
    expect(screen.getByText("Total Ventas")).toBeInTheDocument();
    expect(screen.getAllByText(/Bs\s*12\.500/).length).toBeGreaterThan(0);
    expect(screen.getByText("Total Órdenes")).toBeInTheDocument();
    // Gráficos (stubs)
    expect(screen.getAllByTestId("chart-stub").length).toBeGreaterThan(0);
    // Ventas por sucursal (selectedBranch === "all")
    expect(screen.getByText("Ventas por Sucursal")).toBeInTheDocument();
    // Listado de ventas
    expect(screen.getByText("Ana Gómez")).toBeInTheDocument();
    expect(screen.getByText("V-001")).toBeInTheDocument();
    // Sin skeleton
    expect(document.querySelector(".animate-pulse")).not.toBeInTheDocument();
  });

  it("muestra el desglose de pagos divididos en la columna Pago del listado", async () => {
    vi.mocked(apiFetchJson).mockResolvedValue({
      ...salesData,
      salesList: [
        {
          ...salesData.salesList[0],
          paymentMethod: "mixto",
          payments: [
            { method: "efectivo", amount: 25 },
            { method: "qr", amount: 15 },
          ],
        },
      ],
    });
    render(<SalesReportTab branches={branches} isLoading={false} />);

    await waitFor(() => expect(screen.getByText("Mixto")).toBeInTheDocument());
    expect(screen.getByText("Efectivo Bs 25 + QR Bs 15")).toBeInTheDocument();
  });

  it("usa labels legibles para los métodos de pago en el gráfico", async () => {
    vi.mocked(apiFetchJson).mockResolvedValue({
      ...salesData,
      salesByPaymentMethod: [
        { method: "transferencia", total: 8000, count: 20, percentage: 64 },
        { method: "qr", total: 4500, count: 15, percentage: 36 },
      ],
    });
    render(<SalesReportTab branches={branches} isLoading={false} />);

    await waitFor(() => expect(screen.getByText(/Transferencia:/)).toBeInTheDocument());
    expect(screen.getByText(/QR:/)).toBeInTheDocument();
    // El tooltip (SAMPLE_PAYLOAD con method "efectivo") usa el label legible
    expect(screen.getAllByText("Efectivo").length).toBeGreaterThan(0);
  });

  it("muestra la leyenda personalizada con monto y porcentaje por método", async () => {
    vi.mocked(apiFetchJson).mockResolvedValue({
      ...salesData,
      salesByPaymentMethod: [
        { method: "efectivo", total: 8000, count: 30, percentage: 64 },
        { method: "qr", total: 4500, count: 15, percentage: 36 },
      ],
    });
    render(<SalesReportTab branches={branches} isLoading={false} />);

    // La leyenda ordena por total desc y muestra label + monto + porcentaje
    await waitFor(() => expect(screen.getAllByText("Bs 8.000").length).toBeGreaterThan(0));
    expect(screen.getAllByText("64.0%").length).toBeGreaterThan(0);
    expect(screen.getAllByText("36.0%").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Bs 4.500").length).toBeGreaterThan(0);
  });

  it("oculta un método al hacer click en la leyenda y lo vuelve a mostrar", async () => {
    const user = userEvent.setup();
    vi.mocked(apiFetchJson).mockResolvedValue({
      ...salesData,
      salesByPaymentMethod: [
        { method: "efectivo", total: 8000, count: 30, percentage: 64 },
        { method: "qr", total: 4500, count: 15, percentage: 36 },
      ],
    });
    render(<SalesReportTab branches={branches} isLoading={false} />);

    await waitFor(() => expect(screen.getByText(/Efectivo:/)).toBeInTheDocument());
    // El pie inicial muestra ambos métodos con sus colores
    expect(screen.getByText(/QR:/)).toBeInTheDocument();
    let cells = screen.getAllByTestId("chart-cell");
    expect(cells.some((el) => el.dataset.fill === "#3b82f6")).toBe(true);
    expect(cells.some((el) => el.dataset.fill === "#d1d5db")).toBe(false);

    // Ocultar QR desde la leyenda: el segmento del pie queda atenuado (gris,
    // como el BarChart del dashboard) y aparece "Mostrar todos"
    await user.click(screen.getByRole("button", { name: /QR/ }));
    expect(screen.getByText("Mostrar todos")).toBeInTheDocument();
    expect(screen.getByText(/QR:/)).toBeInTheDocument();
    cells = screen.getAllByTestId("chart-cell");
    expect(cells.some((el) => el.dataset.fill === "#d1d5db")).toBe(true);
    // Efectivo conserva su color
    expect(cells.some((el) => el.dataset.fill === "#10b981")).toBe(true);
    // El dot de la leyenda de QR también pasa a gris (coherente con el segmento)
    const qrDot = screen
      .getByRole("button", { name: /QR/ })
      .querySelector("[data-color]");
    expect(qrDot?.getAttribute("data-color")).toBe("#d1d5db");
    const efectivoDot = screen
      .getByRole("button", { name: /Efectivo/ })
      .querySelector("[data-color]");
    expect(efectivoDot?.getAttribute("data-color")).toBe("#10b981");

    // Re-mostrar con "Mostrar todos": QR recupera su color
    await user.click(screen.getByRole("button", { name: "Mostrar todos" }));
    expect(screen.getByText(/QR:/)).toBeInTheDocument();
    expect(screen.queryByText("Mostrar todos")).not.toBeInTheDocument();
    cells = screen.getAllByTestId("chart-cell");
    expect(cells.some((el) => el.dataset.fill === "#d1d5db")).toBe(false);
    expect(cells.some((el) => el.dataset.fill === "#3b82f6")).toBe(true);
  });

  it("muestra el porcentaje oculto en el tooltip del pie de métodos", async () => {
    const user = userEvent.setup();
    vi.mocked(apiFetchJson).mockResolvedValue({
      ...salesData,
      salesByPaymentMethod: [
        { method: "efectivo", total: 8000, count: 30, percentage: 64 },
        { method: "qr", total: 4500, count: 15, percentage: 36 },
      ],
    });
    render(<SalesReportTab branches={branches} isLoading={false} />);

    await waitFor(() => expect(screen.getByText(/Efectivo:/)).toBeInTheDocument());
    // Sin ocultos: el tooltip del pie no muestra la línea "Oculto"
    expect(screen.queryByText(/Oculto:/)).not.toBeInTheDocument();

    // Ocultar QR (4500/12500 = 36% del total)
    await user.click(screen.getByRole("button", { name: /QR/ }));
    expect(screen.getByText(/Oculto:/)).toBeInTheDocument();
    expect(screen.getByText(/36.0% del total/)).toBeInTheDocument();

    // Re-mostrar todos → desaparece
    await user.click(screen.getByRole("button", { name: "Mostrar todos" }));
    expect(screen.queryByText(/Oculto:/)).not.toBeInTheDocument();
  });

  it("muestra el desglose de ventas por sucursal con monto, % y transacciones", async () => {
    vi.mocked(apiFetchJson).mockResolvedValue({
      ...salesData,
      salesByBranch: [
        { branch: "Sucursal Centro", total: 8000, count: 25 },
        { branch: "Sucursal Norte", total: 2000, count: 5 },
      ],
    });
    render(<SalesReportTab branches={branches} isLoading={false} />);

    await waitFor(() => expect(screen.getByText("Ventas por Sucursal")).toBeInTheDocument());
    // Monto y %: Centro 64% (8000/12500), Norte 16% (2000/12500)
    expect(screen.getAllByText("Bs 8.000").length).toBeGreaterThan(0);
    expect(screen.getAllByText("64.0%").length).toBeGreaterThan(0);
    expect(screen.getAllByText("16.0%").length).toBeGreaterThan(0);
    expect(screen.getByText("25 venta(s)")).toBeInTheDocument();
    expect(screen.getByText("5 venta(s)")).toBeInTheDocument();
  });

  it("muestra la leyenda de colores del miniBar", async () => {
    render(<SalesReportTab branches={branches} isLoading={false} />);

    await waitFor(() => expect(screen.getByText("Ventas por Sucursal")).toBeInTheDocument());
    expect(screen.getByText("Sin filtro")).toBeInTheDocument();
    expect(screen.getByText("Sucursal filtrada")).toBeInTheDocument();
    expect(screen.getByText("Venta abierta")).toBeInTheDocument();
    expect(screen.getByText("Atenuado")).toBeInTheDocument();
  });

  it("filtra la tabla de sucursales al hacer click en una fila y la restaura", async () => {
    vi.mocked(apiFetchJson).mockResolvedValue({
      ...salesData,
      salesByBranch: [
        { branch: "Sucursal Centro", total: 8000, count: 25 },
        { branch: "Sucursal Norte", total: 2000, count: 5 },
      ],
    });
    const user = userEvent.setup();
    render(<SalesReportTab branches={branches} isLoading={false} />);

    await waitFor(() => expect(screen.getByText("Ventas por Sucursal")).toBeInTheDocument());
    expect(screen.getByText(/Click en una barra para ver la primera venta de esa sucursal/)).toBeInTheDocument();

    // Ambas filas visibles como botones
    expect(screen.getByRole("button", { name: /Sucursal Centro/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Sucursal Norte/ })).toBeInTheDocument();

    // Click en Sucursal Norte → solo esa fila, con la selección marcada
    await user.click(screen.getByRole("button", { name: /Sucursal Norte/ }));
    expect(screen.getByRole("button", { name: "Mostrar todas las sucursales" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Sucursal Centro/ })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Sucursal Norte/ })).toHaveAttribute("aria-pressed", "true");

    // Click de nuevo en la misma fila → vuelve a mostrar todas
    await user.click(screen.getByRole("button", { name: /Sucursal Norte/ }));
    expect(screen.queryByText("Mostrar todas las sucursales")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Sucursal Centro/ })).toBeInTheDocument();

    // Y el botón "Mostrar todas" también restaura
    await user.click(screen.getByRole("button", { name: /Sucursal Norte/ }));
    await user.click(screen.getByRole("button", { name: "Mostrar todas las sucursales" }));
    expect(screen.getByRole("button", { name: /Sucursal Centro/ })).toBeInTheDocument();
    expect(screen.queryByText("Mostrar todas las sucursales")).not.toBeInTheDocument();
  });

  it("abre el modal de detalle con el desglose por sucursal al hacer click en una fila", async () => {
    const user = userEvent.setup();
    render(<SalesReportTab branches={branches} isLoading={false} />);

    await waitFor(() => expect(screen.getByText("Listado de Ventas")).toBeInTheDocument());
    expect(screen.getByText(/Click en una fila para ver el detalle/)).toBeInTheDocument();

    // Click en la fila V-001
    await user.click(screen.getByText("V-001"));
    expect(screen.getByText("Detalle de Venta #V-001")).toBeInTheDocument();
    // Desglose por sucursal en el modal (también está en la tabla → getAllByText)
    expect(screen.getAllByText("Sucursal").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Centro").length).toBeGreaterThan(0);
    expect(screen.getByText("Venta del reporte")).toBeInTheDocument();
    // Método de pago de la venta
    expect(screen.getAllByText("Efectivo").length).toBeGreaterThan(0);

    // Cerrar el modal
    await user.click(screen.getByRole("button", { name: "Cerrar" }));
    expect(screen.queryByText("Detalle de Venta #V-001")).not.toBeInTheDocument();
  });

  it("abre el detalle de la primera venta de la sucursal al hacer click en la barra", async () => {
    const user = userEvent.setup();
    vi.mocked(apiFetchJson).mockResolvedValue({
      ...salesData,
      salesByBranch: [{ branch: "Sucursal Centro", total: 9000, count: 30 }],
      salesList: [
        {
          ...salesData.salesList[0],
          id: "V-001",
          branch: "Sucursal Centro",
        },
        {
          ...salesData.salesList[0],
          id: "V-002",
          branch: "Sucursal Centro",
        },
      ],
    });
    render(<SalesReportTab branches={branches} isLoading={false} />);

    await waitFor(() => expect(screen.getByText("Ventas por Sucursal")).toBeInTheDocument());
    // El stub expone la barra clicable (SAMPLE_PAYLOAD.branch = "Sucursal Centro")
    await user.click(screen.getByTestId("chart-bar-click"));

    expect(screen.getByText("Detalle de Venta #V-001")).toBeInTheDocument();
    expect(screen.getAllByText("Sucursal Centro").length).toBeGreaterThan(0);
  });

  it("resalta en ámbar la sucursal de la venta abierta en el modal y atenúa el resto", async () => {
    const user = userEvent.setup();
    vi.mocked(apiFetchJson).mockResolvedValue({
      ...salesData,
      salesByBranch: [
        { branch: "Sucursal Centro", total: 9000, count: 30 },
        { branch: "Sucursal Norte", total: 2000, count: 5 },
      ],
      salesList: [
        { ...salesData.salesList[0], id: "V-001", branch: "Sucursal Centro" },
      ],
    });
    render(<SalesReportTab branches={branches} isLoading={false} />);

    await waitFor(() => expect(screen.getByText("Ventas por Sucursal")).toBeInTheDocument());
    // Sin modal: todas las barras en verde
    let cells = screen.getAllByTestId("chart-cell");
    expect(cells.some((el) => el.dataset.fill === "#10b981")).toBe(true);
    expect(cells.some((el) => el.dataset.fill === "#d97706")).toBe(false);

    // Abrir el modal desde la barra (SAMPLE_PAYLOAD.branch = "Sucursal Centro")
    await user.click(screen.getByTestId("chart-bar-click"));
    expect(screen.getByText("Detalle de Venta #V-001")).toBeInTheDocument();

    // La sucursal de la venta abierta en ámbar, la otra atenuada
    cells = screen.getAllByTestId("chart-cell");
    expect(cells.some((el) => el.dataset.fill === "#d97706")).toBe(true);
    expect(cells.some((el) => el.dataset.fill === "#d1d5db")).toBe(true);

    // Cerrar el modal: se restaura el verde
    await user.click(screen.getByRole("button", { name: "Cerrar" }));
    cells = screen.getAllByTestId("chart-cell");
    expect(cells.some((el) => el.dataset.fill === "#10b981")).toBe(true);
    expect(cells.some((el) => el.dataset.fill === "#d97706")).toBe(false);
  });

  it("sincroniza el estado de la fila con la barra al abrir el modal (ámbar) y al filtrar", async () => {
    const user = userEvent.setup();
    vi.mocked(apiFetchJson).mockResolvedValue({
      ...salesData,
      salesByBranch: [
        { branch: "Sucursal Centro", total: 9000, count: 30 },
        { branch: "Sucursal Norte", total: 2000, count: 5 },
      ],
      salesList: [
        { ...salesData.salesList[0], id: "V-001", branch: "Sucursal Centro" },
      ],
    });
    render(<SalesReportTab branches={branches} isLoading={false} />);

    await waitFor(() => expect(screen.getByText("Ventas por Sucursal")).toBeInTheDocument());
    // Radix oculta el fondo con aria-hidden cuando el modal está abierto, así
    // que las consultas de filas usan hidden: true.
    const rowState = (name: RegExp) =>
      screen.getByRole("button", { name, hidden: true }).getAttribute("data-state");

    // Sin modal ni filtro: ambas filas en estado default
    expect(rowState(/Sucursal Centro/)).toBe("default");
    expect(rowState(/Sucursal Norte/)).toBe("default");

    // Abrir el modal desde la barra → la fila de la sucursal pasa a "detail"
    await user.click(screen.getByTestId("chart-bar-click"));
    expect(screen.getByText("Detalle de Venta #V-001")).toBeInTheDocument();
    expect(rowState(/Sucursal Centro/)).toBe("detail");
    expect(rowState(/Sucursal Norte/)).toBe("default");

    // Cerrar el modal → vuelve a default
    await user.click(screen.getByRole("button", { name: "Cerrar" }));
    expect(rowState(/Sucursal Centro/)).toBe("default");

    // Click en la fila → pasa a "filtered" (foco de tabla)
    await user.click(screen.getByRole("button", { name: /Sucursal Norte/ }));
    expect(rowState(/Sucursal Norte/)).toBe("filtered");
  });

  it("mantiene visible el resaltado de la sucursal del modal al navegar con la tabla filtrada", async () => {
    const user = userEvent.setup();
    vi.mocked(apiFetchJson).mockResolvedValue({
      ...salesData,
      salesByBranch: [
        { branch: "Sucursal Centro", total: 9000, count: 30 },
        { branch: "Sucursal Norte", total: 2000, count: 5 },
      ],
      salesList: [
        { ...salesData.salesList[0], id: "V-001", branch: "Sucursal Centro" },
        {
          ...salesData.salesList[0],
          id: "V-002",
          client: "Carlos Ruiz",
          branch: "Sucursal Centro",
        },
      ],
    });
    render(<SalesReportTab branches={branches} isLoading={false} />);

    await waitFor(() => expect(screen.getByText("Ventas por Sucursal")).toBeInTheDocument());
    const rowState = (name: RegExp) =>
      screen.getByRole("button", { name, hidden: true }).getAttribute("data-state");

    // Filtrar la tabla a Sucursal Norte → la fila Centro desaparece
    await user.click(screen.getByRole("button", { name: /Sucursal Norte/ }));
    expect(
      screen.queryByRole("button", { name: /Sucursal Centro/, hidden: true }),
    ).not.toBeInTheDocument();

    // Abrir el modal desde la barra (Sucursal Centro) → su fila reaparece en ámbar
    await user.click(screen.getByTestId("chart-bar-click"));
    expect(screen.getByText("Detalle de Venta #V-001")).toBeInTheDocument();
    expect(rowState(/Sucursal Centro/)).toBe("detail");
    expect(rowState(/Sucursal Norte/)).toBe("filtered");

    // Navegar dentro del modal (misma sucursal) → el resaltado se mantiene
    await user.click(screen.getByRole("button", { name: "Siguiente →" }));
    expect(screen.getByText("Detalle de Venta #V-002")).toBeInTheDocument();
    expect(rowState(/Sucursal Centro/)).toBe("detail");

    // Cerrar el modal → la fila Centro vuelve a ocultarse por el filtro
    await user.click(screen.getByRole("button", { name: "Cerrar" }));
    expect(
      screen.queryByRole("button", { name: /Sucursal Centro/, hidden: true }),
    ).not.toBeInTheDocument();
    expect(rowState(/Sucursal Norte/)).toBe("filtered");
  });

  it("filtra la tabla como fallback cuando la sucursal de la barra no tiene filas en el listado", async () => {
    const user = userEvent.setup();
    vi.mocked(apiFetchJson).mockResolvedValue({
      ...salesData,
      salesByBranch: [{ branch: "Sucursal Centro", total: 9000, count: 30 }],
      // El listado no incluye ventas de "Sucursal Centro" → no hay detalle
      salesList: [
        {
          ...salesData.salesList[0],
          id: "V-003",
          branch: "Otra Sucursal",
        },
      ],
    });
    render(<SalesReportTab branches={branches} isLoading={false} />);

    await waitFor(() => expect(screen.getByText("Ventas por Sucursal")).toBeInTheDocument());
    await user.click(screen.getByTestId("chart-bar-click"));

    // No abre el modal; filtra la tabla a la sucursal de la barra
    expect(screen.queryByText(/Detalle de Venta/)).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Mostrar todas las sucursales" })).toBeInTheDocument();
  });

  it("navega entre ventas de la misma sucursal desde el modal de detalle", async () => {
    const user = userEvent.setup();
    vi.mocked(apiFetchJson).mockResolvedValue({
      ...salesData,
      salesList: [
        { ...salesData.salesList[0], id: "V-001", branch: "Sucursal Centro" },
        {
          ...salesData.salesList[0],
          id: "V-002",
          client: "Carlos Ruiz",
          branch: "Sucursal Centro",
        },
      ],
    });
    render(<SalesReportTab branches={branches} isLoading={false} />);

    await waitFor(() => expect(screen.getByText("Listado de Ventas")).toBeInTheDocument());
    await user.click(screen.getByText("V-001"));
    expect(screen.getByText("Detalle de Venta #V-001")).toBeInTheDocument();

    // Navegar a la siguiente venta de la misma sucursal
    await user.click(screen.getByRole("button", { name: "Siguiente →" }));
    expect(screen.getByText("Detalle de Venta #V-002")).toBeInTheDocument();
    expect(screen.getAllByText("Carlos Ruiz").length).toBeGreaterThan(0);
  });

  it("sin datos de sucursales no muestra el card de Ventas por Sucursal", async () => {
    vi.mocked(apiFetchJson).mockResolvedValue({ ...salesData, salesByBranch: [] });
    render(<SalesReportTab branches={branches} isLoading={false} />);
    await waitFor(() => expect(screen.getByText("Total Ventas")).toBeInTheDocument());
    expect(screen.queryByText("Ventas por Sucursal")).not.toBeInTheDocument();
  });

  it("muestra toast de error cuando falla la carga", async () => {
    vi.mocked(apiFetchJson).mockRejectedValue(new Error("network"));
    render(<SalesReportTab branches={branches} isLoading={false} />);
    await waitFor(() =>
      expect(toast).toHaveBeenCalledWith(
        expect.objectContaining({ title: "Error al cargar datos", variant: "destructive" })
      )
    );
    // Sin skeleton: el contenido se renderiza con ceros
    await waitFor(() => expect(screen.getByText("Total Ventas")).toBeInTheDocument());
    expect(document.querySelector(".animate-pulse")).not.toBeInTheDocument();
  });

  it("exporta el PDF con el rango y la sucursal", async () => {
    const user = userEvent.setup();
    render(<SalesReportTab branches={branches} isLoading={false} />);
    await waitFor(() => expect(screen.getByRole("button", { name: /Exportar PDF/ })).toBeInTheDocument());

    await user.click(screen.getByRole("button", { name: /Exportar PDF/ }));
    expect(exportSalesReportPDF).toHaveBeenCalledWith(
      salesData,
      expect.objectContaining({ branchName: "Todas las sucursales" })
    );      expect(toast).toHaveBeenCalledWith(
        expect.objectContaining({ title: "PDF exportado" })
      );
  });

  it("al cambiar la sucursal re-fetcha con branchId", async () => {
    const user = userEvent.setup();
    render(<SalesReportTab branches={branches} isLoading={false} />);
    await waitFor(() => expect(screen.getByText("Total Ventas")).toBeInTheDocument());

    await user.click(screen.getAllByRole("combobox")[0]);
    const option = screen
      .getAllByRole("option")
      .find((o) => o.textContent?.trim() === "Sucursal Norte");
    expect(option).toBeTruthy();
    await user.click(option!);

    await waitFor(() =>
      expect(apiFetchJson).toHaveBeenCalledWith(expect.stringContaining("branchId=2"))
    );
    // Con sucursal específica el card se muestra con la sucursal del filtro global
    expect(screen.getByText("Ventas por Sucursal")).toBeInTheDocument();
    expect(screen.getByText(/Rendimiento de Sucursal Norte/)).toBeInTheDocument();
    const cells = screen.getAllByTestId("chart-cell");
    expect(cells.some((el) => el.dataset.fill === "#059669")).toBe(true);
    // La fila de la sucursal queda sincronizada en estado "filtered"
    expect(
      screen.getByRole("button", { name: /Sucursal Norte/ }).getAttribute("data-state"),
    ).toBe("filtered");
  });

  it("habilita la comparación y muestra los trends del período anterior", async () => {
    const user = userEvent.setup();
    render(<SalesReportTab branches={branches} isLoading={false} />);
    await waitFor(() => expect(screen.getByText("Total Ventas")).toBeInTheDocument());

    await user.click(screen.getByRole("button", { name: /Comparar meses/ }));

    await waitFor(() =>
      expect(apiFetchJson).toHaveBeenCalledWith(expect.stringContaining("compare=true"))
    );
    // El trend de Total Ventas: (12500-10000)/10000 = 25% positivo
    await waitFor(() => expect(screen.getByText("25.0%")).toBeInTheDocument());
    expect(screen.getAllByText("vs período anterior").length).toBeGreaterThan(0);
  });
});
