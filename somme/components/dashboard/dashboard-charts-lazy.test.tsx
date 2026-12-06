import { render, screen, waitFor } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import * as React from "react";

// next/dynamic real: carga el módulo y muestra el skeleton de loading hasta
// resolver. Lo simulamos para que el test resuelva el import real.
vi.mock("next/dynamic", () => ({
  default: (loader: () => Promise<unknown>, options?: { loading?: React.ComponentType }) => {
    const Loading = options?.loading;
    return function DynamicComponent(props: Record<string, unknown>) {
      const [Component, setComponent] = React.useState<React.ComponentType | null>(null);
      React.useEffect(() => {
        loader().then((mod) => {
          // El loader de dashboard-charts-lazy ya unwrappe con .then((m) => m.DashboardCharts)
          const resolved = (mod as { default?: React.ComponentType })?.default ?? mod;
          if (resolved) setComponent(() => resolved as React.ComponentType);
        });
      }, []);
      if (!Component) return Loading ? React.createElement(Loading) : null;
      return React.createElement(Component, props);
    };
  },
}));

vi.mock("@/components/reports/lazy-charts", () => ({
  LineChart: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="line-chart">{children}</div>
  ),
  BarChart: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="bar-chart">{children}</div>
  ),
  PieChart: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="pie-chart">{children}</div>
  ),
  Line: () => <div data-testid="chart-line" />,
  Bar: () => <div data-testid="chart-bar" />,
  Pie: () => <div data-testid="chart-pie" />,
  Cell: () => <div data-testid="chart-cell" />,
  XAxis: () => <div data-testid="chart-x-axis" />,
  YAxis: () => <div data-testid="chart-y-axis" />,
  CartesianGrid: () => <div data-testid="chart-grid" />,
  Tooltip: () => <div data-testid="chart-tooltip" />,
  ResponsiveContainer: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="responsive-container">{children}</div>
  ),
}));

import { DashboardCharts } from "./dashboard-charts-lazy";

describe("DashboardCharts (lazy)", () => {
  it("shows the loading skeleton first", () => {
    render(<DashboardCharts salesByDay={[]} topProducts={[]} salesByCategory={[]} paymentMethods={[]} />);
    expect(document.querySelectorAll(".animate-pulse").length).toBe(4);
  });

  it("renders the real charts after the dynamic import resolves", async () => {
    render(<DashboardCharts salesByDay={[]} topProducts={[]} salesByCategory={[]} paymentMethods={[]} />);
    await waitFor(() => {
      expect(screen.getByText("Ventas por Día (Últimos 7 días)")).toBeInTheDocument();
    });
    expect(screen.getByText("Métodos de Pago")).toBeInTheDocument();
  });
});
