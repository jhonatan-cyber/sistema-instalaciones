import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi } from "vitest";
import { DashboardCharts } from "./dashboard-charts";

vi.mock("@/components/reports/lazy-charts", () => ({
  LineChart: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="line-chart">{children}</div>
  ),
  BarChart: ({
    children,
    data,
  }: {
    children: React.ReactNode;
    data?: { name: string }[];
  }) => (
    <div data-testid="bar-chart">
      {data?.map((item) => (
        <span key={item.name}>{item.name}</span>
      ))}
      {children}
    </div>
  ),
  PieChart: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="pie-chart">{children}</div>
  ),
  Line: () => <div data-testid="chart-line" />,
  Bar: ({ children }: { children?: React.ReactNode }) => (
    <div data-testid="chart-bar">{children}</div>
  ),
  Pie: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="chart-pie">{children}</div>
  ),
  Cell: ({ fill }: { fill?: string }) => (
    <div data-testid="chart-cell" data-fill={fill} />
  ),
  XAxis: () => <div data-testid="chart-x-axis" />,
  YAxis: () => <div data-testid="chart-y-axis" />,
  CartesianGrid: () => <div data-testid="chart-grid" />,
  Tooltip: ({ content }: { content?: unknown }) => {
    if (typeof content !== "function") {
      return <div data-testid="chart-tooltip" />;
    }
    // Solo el tooltip de métodos pasa content: se invoca con un payload real
    return (
      <div data-testid="chart-tooltip">
        {content({
          active: true,
          label: "Efectivo",
          payload: [{ payload: { name: "Efectivo", count: 5, total: 8000 } }],
        })}
      </div>
    );
  },
  ResponsiveContainer: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="responsive-container">{children}</div>
  ),
}));

const baseData = {
  salesByDay: [
    { date: "2026-08-04", total: 100 },
    { date: "2026-08-05", total: 200 },
  ],
  topProducts: [
    { name: "Camara", quantity: 2, total: 150 },
    { name: "DVR", quantity: 1, total: 300 },
  ],
  salesByCategory: [
    { category: "Seguridad", total: 500 },
    { category: "Accesorios", total: 100 },
  ],
  paymentMethods: [
    { method: "efectivo", count: 5 },
    { method: "qr", count: 2 },
    { method: "otro", count: 1 },
  ],
};

describe("DashboardCharts", () => {
  it("oculta un método al hacer click en la leyenda y lo vuelve a mostrar", async () => {
    const user = userEvent.setup();
    render(
      <DashboardCharts
        salesByDay={[]}
        topProducts={[]}
        salesByCategory={[]}
        paymentMethods={[
          { method: "efectivo", count: 5, total: 8000 },
          { method: "qr", count: 2, total: 4500 },
        ]}
      />,
    );

    // Ambos métodos en el BarChart y en la leyenda
    expect(screen.getAllByText("Efectivo").length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText("QR").length).toBeGreaterThanOrEqual(2);

    // Ocultar QR desde la leyenda: la barra queda atenuada (gris) en el
    // BarChart, sincronizada con la fila tachada, y aparece "Mostrar todos"
    await user.click(screen.getAllByRole("button", { name: /QR/ })[0]);
    expect(screen.getByText("Mostrar todos")).toBeInTheDocument();
    const cells = screen.getAllByTestId("chart-cell");
    expect(cells.some((el) => el.dataset.fill === "#d1d5db")).toBe(true);
    // Efectivo conserva su color (#10b981)
    expect(cells.some((el) => el.dataset.fill === "#10b981")).toBe(true);
    // El label QR sigue en el eje X del BarChart (barra atenuada) + leyenda
    expect(screen.getAllByText("QR").length).toBeGreaterThanOrEqual(2);
    // El dot de la leyenda de QR también pasa a gris (coherente con la barra)
    const qrDot = screen
      .getAllByRole("button", { name: /QR/ })[0]
      .querySelector("[data-color]");
    expect(qrDot?.getAttribute("data-color")).toBe("#d1d5db");

    // Re-mostrar con "Mostrar todos": la barra recupera su color
    await user.click(screen.getByRole("button", { name: "Mostrar todos" }));
    expect(screen.getAllByText("QR").length).toBeGreaterThanOrEqual(2);
    expect(screen.queryByText("Mostrar todos")).not.toBeInTheDocument();
    const restoredCells = screen.getAllByTestId("chart-cell");
    expect(restoredCells.some((el) => el.dataset.fill === "#d1d5db")).toBe(
      false,
    );
    expect(restoredCells.some((el) => el.dataset.fill === "#3b82f6")).toBe(
      true,
    );
  });

  it("muestra la leyenda de estados con el estado oculto", () => {
    render(<DashboardCharts {...baseData} />);
    expect(screen.getByText("Oculto (atenuado)")).toBeInTheDocument();
  });

  it("muestra el porcentaje oculto en el tooltip del BarChart de métodos", async () => {
    const user = userEvent.setup();
    render(
      <DashboardCharts
        salesByDay={[]}
        topProducts={[]}
        salesByCategory={[]}
        paymentMethods={[
          { method: "efectivo", count: 5, total: 8000 },
          { method: "qr", count: 2, total: 4500 },
        ]}
      />,
    );

    // Sin ocultos: el tooltip no muestra la línea "Oculto"
    expect(screen.queryByText(/Oculto:/)).not.toBeInTheDocument();
    // Muestra total y % del método del tooltip (8000/12500 = 64%;
    // también aparece en la leyenda → getAllByText)
    expect(screen.getAllByText(/64.0%/).length).toBeGreaterThan(0);

    // Ocultar QR (4500/12500 = 36% del total)
    await user.click(screen.getAllByRole("button", { name: /QR/ })[0]);
    expect(screen.getByText(/Oculto:/)).toBeInTheDocument();
    expect(screen.getByText(/36.0% del total/)).toBeInTheDocument();

    // Re-mostrar todos → desaparece la línea Oculto
    await user.click(screen.getByRole("button", { name: "Mostrar todos" }));
    expect(screen.queryByText(/Oculto:/)).not.toBeInTheDocument();
  });

  it("renders the four chart cards with titles", () => {
    render(<DashboardCharts {...baseData} />);
    expect(
      screen.getByText("Ventas por Día (Últimos 7 días)"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Top 5 Productos Más Vendidos"),
    ).toBeInTheDocument();
    expect(screen.getByText("Ventas por Categoría")).toBeInTheDocument();
    expect(screen.getByText("Métodos de Pago")).toBeInTheDocument();

    expect(screen.getAllByTestId("responsive-container").length).toBe(4);
  });

  it("omits category cards while keeping the charts", () => {
    render(<DashboardCharts {...baseData} />);
    expect(screen.queryByText("83.3%")).not.toBeInTheDocument();
    expect(screen.queryByText("16.7%")).not.toBeInTheDocument();
    expect(screen.getAllByTestId("responsive-container")).toHaveLength(4);
  });

  it("maps payment method labels and keeps unknown as-is", () => {
    render(<DashboardCharts {...baseData} />);
    // El label aparece en el eje X del BarChart y en la leyenda personalizada
    expect(screen.getAllByText("Efectivo").length).toBeGreaterThan(0);
    expect(screen.getAllByText("QR").length).toBeGreaterThan(0);
    expect(screen.getAllByText("otro").length).toBeGreaterThan(0);
  });

  it("muestra la leyenda personalizada con monto y porcentaje por método", () => {
    render(
      <DashboardCharts
        salesByDay={[]}
        topProducts={[]}
        salesByCategory={[]}
        paymentMethods={[
          { method: "efectivo", count: 5, total: 8000 },
          { method: "qr", count: 2, total: 4500 },
        ]}
      />,
    );
    // Total = 12500 → efectivo 64%, qr 36%
    expect(screen.getByText("Bs 8.000")).toBeInTheDocument();
    expect(screen.getByText("64.0%")).toBeInTheDocument();
    expect(screen.getByText("Bs 4.500")).toBeInTheDocument();
    expect(screen.getByText("36.0%")).toBeInTheDocument();
  });

  it("muestra 0% cuando no hay totales en la leyenda", () => {
    render(
      <DashboardCharts
        salesByDay={[]}
        topProducts={[]}
        salesByCategory={[]}
        paymentMethods={[{ method: "efectivo", count: 3 }]}
      />,
    );
    expect(screen.getByText("0.0%")).toBeInTheDocument();
  });

  it("maps labels legibles para métodos nuevos (crédito, cheque, transferencia)", () => {
    render(
      <DashboardCharts
        salesByDay={[]}
        topProducts={[]}
        salesByCategory={[]}
        paymentMethods={[
          { method: "transferencia", count: 3 },
          { method: "credito", count: 2 },
          { method: "cheque", count: 1 },
        ]}
      />,
    );
    expect(screen.getAllByText("Transferencia").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Crédito").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Cheque").length).toBeGreaterThan(0);
  });

  it("handles empty categories without crashing", () => {
    render(
      <DashboardCharts
        salesByDay={[]}
        topProducts={[]}
        salesByCategory={[]}
        paymentMethods={[]}
      />,
    );
    expect(screen.getByText("Ventas por Categoría")).toBeInTheDocument();
  });
});
