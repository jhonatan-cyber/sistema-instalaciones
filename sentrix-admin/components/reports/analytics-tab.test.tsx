import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { AnalyticsTab } from "./analytics-tab";
import { apiFetchJson } from "@/lib/api-config";

vi.mock("@/lib/api-config", () => ({ apiFetchJson: vi.fn() }));
vi.mock(
  "@/components/reports/lazy-charts",
  () => import("../../test/reports-charts-mock"),
);

const branches = [
  { id: "1", name: "Sucursal Centro" },
  { id: "2", name: "Sucursal Norte" },
];

const analyticsData = {
  customerRetention: 45.6,
  averageOrderValue: 250,
  conversionRate: 12.3,
  topSellingHours: [{ hour: "12:00", sales: 2000 }],
  salesTrend: [{ date: "2026-08-01", sales: 1500, forecast: 1600 }],
  customerSegments: [{ segment: "Frecuente", count: 10, value: 5000 }],
  productPerformance: [
    { product: "Cámara HD", sales: 3000, profit: 800, stock: 14, quantity: 6 },
  ],
  branchPerformance: [
    { branch: "Centro", sales: 9000, customers: 20, orders: 30 },
  ],
  withdrawalStats: {
    total: 5,
    items: 12,
    byReason: [{ reason: "Merma", quantity: 8 }],
  },
};

describe("AnalyticsTab", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(apiFetchJson).mockResolvedValue(analyticsData);
  });

  it("muestra guiones en los KPIs antes de cargar", () => {
    render(<AnalyticsTab branches={branches} isLoading={false} />);
    expect(screen.getByText("Retención de Clientes")).toBeInTheDocument();

    expect(screen.getAllByText("-").length).toBeGreaterThanOrEqual(3);
    expect(screen.getByRole("status")).toHaveTextContent("Cargando analítica");
  });

  it("carga los datos y renderiza KPIs, gráficos y análisis", async () => {
    render(<AnalyticsTab branches={branches} isLoading={false} />);

    await waitFor(() =>
      expect(apiFetchJson).toHaveBeenCalledWith(
        expect.stringContaining("/api/reports/analytics?startDate="),
        expect.objectContaining({ signal: expect.any(Object) }),
      ),
    );
    await waitFor(() => expect(screen.getByText("45.6%")).toBeInTheDocument());

    expect(screen.getByText(/Bs\s*250/)).toBeInTheDocument();
    expect(screen.getByText("12.3%")).toBeInTheDocument();

    expect(screen.getByText("Motivos de Retiro")).toBeInTheDocument();
    expect(screen.getByText("Total de Retiros")).toBeInTheDocument();
    expect(screen.getByText("5")).toBeInTheDocument();
    expect(screen.getByText("Items Retirados")).toBeInTheDocument();
    expect(screen.getByText("12")).toBeInTheDocument();

    expect(screen.getAllByTestId("chart-stub").length).toBeGreaterThan(0);

    expect(screen.getByText("Rendimiento por Sucursal")).toBeInTheDocument();
    expect(screen.getByText("Segmentos de clientes")).toBeInTheDocument();
    expect(screen.getByText("Frecuente")).toBeInTheDocument();

    expect(screen.getByText("Insight Clave")).toBeInTheDocument();
    expect(screen.getByText("Oportunidad")).toBeInTheDocument();
    expect(screen.getByText("Recomendación")).toBeInTheDocument();
  });

  it("muestra un mensaje cuando falla la carga", async () => {
    vi.mocked(apiFetchJson).mockRejectedValue(new Error("network"));
    render(<AnalyticsTab branches={branches} isLoading={false} />);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "No se pudieron cargar las métricas. Intenta nuevamente.",
    );

    expect(screen.getByText("Retención de Clientes")).toBeInTheDocument();
    expect(screen.getAllByText("-").length).toBeGreaterThanOrEqual(3);
  });

  it("al cambiar la sucursal re-fetcha con branchId", async () => {
    const user = userEvent.setup();
    render(<AnalyticsTab branches={branches} isLoading={false} />);
    await waitFor(() => expect(screen.getByText("45.6%")).toBeInTheDocument());

    await user.click(screen.getAllByRole("combobox")[0]);
    const option = screen
      .getAllByRole("option")
      .find((o) => o.textContent?.trim() === "Sucursal Norte");
    expect(option).toBeTruthy();
    await user.click(option!);

    await waitFor(() =>
      expect(apiFetchJson).toHaveBeenCalledWith(
        expect.stringContaining("branchId=2"),
        expect.objectContaining({ signal: expect.any(Object) }),
      ),
    );

    expect(
      screen.queryByText("Rendimiento por Sucursal"),
    ).not.toBeInTheDocument();
  });
});
