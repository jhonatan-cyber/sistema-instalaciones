import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { FinancialReportTab } from "./financial-report-tab";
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

const { exportFinancialReportPDFMock } = vi.hoisted(() => ({
  exportFinancialReportPDFMock: vi.fn(),
}));
vi.mock("@/lib/export-financial-report-pdf", () => ({
  exportFinancialReportPDF: exportFinancialReportPDFMock,
}));

const branches = [
  { id: "1", name: "Sucursal Centro" },
  { id: "2", name: "Sucursal Norte" },
];

const financialData = {
  totalIncome: 30000,
  totalExpenses: 12000,
  totalPurchases: 8000,
  netProfit: 18000,
  profitMargin: 60,
  roi: 22.5,
  incomeByDay: [{ date: "2026-08-01", income: 1000, expenses: 400, profit: 600 }],
  expensesByCategory: [{ category: "Servicios", amount: 5000 }],
  incomeByPaymentMethod: [{ method: "efectivo", amount: 20000 }],
  cashFlow: [{ date: "2026-08-01", inflow: 1000, outflow: 400, balance: 600 }],
  profitByBranch: [
    { branch: "Centro", income: 20000, expenses: 8000, profit: 12000 },
  ],
};

const toast = vi.fn();

describe("FinancialReportTab", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useToast).mockReturnValue({ toast, dismiss: vi.fn(), toasts: [] });
    vi.mocked(apiFetchJson).mockResolvedValue(financialData);
  });

  it("muestra el skeleton mientras carga", () => {
    render(<FinancialReportTab branches={branches} isLoading={false} />);
    expect(document.querySelector(".animate-pulse")).toBeInTheDocument();
  });

  it("carga los datos y renderiza KPIs, ratio, gráficos y sucursales", async () => {
    render(<FinancialReportTab branches={branches} isLoading={false} />);

    await waitFor(() =>
      expect(apiFetchJson).toHaveBeenCalledWith(
        expect.stringContaining("/api/reports/financial?startDate=")
      )
    );
    await waitFor(() => expect(screen.getByText("Ingresos Totales")).toBeInTheDocument());

    // KPIs
    expect(screen.getByText(/Bs\s*30\.000/)).toBeInTheDocument();
    expect(screen.getByText("Ganancia Neta")).toBeInTheDocument();
    expect(screen.getByText("Margen de Ganancia")).toBeInTheDocument();
    // KPIs secundarios
    expect(screen.getByText("22.5%")).toBeInTheDocument(); // ROI
    expect(screen.getByText("2.50:1")).toBeInTheDocument(); // Ratio I/G
    // Gráficos
    expect(screen.getAllByTestId("chart-stub").length).toBeGreaterThan(0);
    // Por sucursal
    expect(screen.getByText("Rendimiento por Sucursal")).toBeInTheDocument();
    // Sin skeleton
    expect(document.querySelector(".animate-pulse")).not.toBeInTheDocument();
  });

  it("muestra N/A en el ratio cuando no hay gastos", async () => {
    vi.mocked(apiFetchJson).mockResolvedValue({ ...financialData, totalExpenses: 0 });
    render(<FinancialReportTab branches={branches} isLoading={false} />);
    await waitFor(() => expect(screen.getByText("N/A")).toBeInTheDocument());
  });

  it("muestra toast de error cuando falla la carga", async () => {
    vi.mocked(apiFetchJson).mockRejectedValue(new Error("network"));
    render(<FinancialReportTab branches={branches} isLoading={false} />);
    await waitFor(() =>
      expect(toast).toHaveBeenCalledWith(
        expect.objectContaining({ title: "Error al cargar datos", variant: "destructive" })
      )
    );
  });

  it("exporta el PDF y notifica", async () => {
    const user = userEvent.setup();
    render(<FinancialReportTab branches={branches} isLoading={false} />);
    await waitFor(() => expect(screen.getByText("Ingresos Totales")).toBeInTheDocument());

    await user.click(screen.getByRole("button", { name: /Exportar PDF/ }));
    expect(exportFinancialReportPDFMock).toHaveBeenCalledWith(
      expect.objectContaining({ totalIncome: 30000 }),
      expect.objectContaining({ startDate: expect.any(String), endDate: expect.any(String) })
    );
    expect(toast).toHaveBeenCalledWith(
      expect.objectContaining({ title: "PDF exportado correctamente" })
    );
  });

  it("exporta el Excel con saveAs y notifica", async () => {
    const user = userEvent.setup();
    render(<FinancialReportTab branches={branches} isLoading={false} />);
    await waitFor(() => expect(screen.getByText("Ingresos Totales")).toBeInTheDocument());

    await user.click(screen.getByRole("button", { name: /Exportar Excel/ }));
    await waitFor(() =>
      expect(saveAs).toHaveBeenCalledWith(
        expect.any(Blob),
        expect.stringContaining("reporte-financiero-")
      )
    );
    expect(toast).toHaveBeenCalledWith(
      expect.objectContaining({ title: "Excel exportado correctamente" })
    );
  });

  it("muestra toast de error si falla la exportación PDF", async () => {
    const user = userEvent.setup();
    exportFinancialReportPDFMock.mockImplementation(() => {
      throw new Error("pdf error");
    });
    render(<FinancialReportTab branches={branches} isLoading={false} />);
    await waitFor(() => expect(screen.getByText("Ingresos Totales")).toBeInTheDocument());

    await user.click(screen.getByRole("button", { name: /Exportar PDF/ }));
    expect(toast).toHaveBeenCalledWith(
      expect.objectContaining({ title: "Error al exportar PDF", variant: "destructive" })
    );
  });
});
