import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi, afterEach, beforeEach } from "vitest";
import userEvent from "@testing-library/user-event";
import { FinancialCard } from "./financial-card";

const branches = [
  { id: "b1", name: "Centro" },
  { id: "b2", name: "Norte" },
];

function renderCard(props: Partial<Parameters<typeof FinancialCard>[0]> = {}) {
  return render(<FinancialCard variant="expenses" {...props} />);
}

describe("FinancialCard", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("renders loading skeleton with title", () => {
    const { container } = renderCard({ isLoading: true });
    expect(screen.getByText("Gastos Realizados")).toBeInTheDocument();
    expect(container.querySelectorAll(".animate-pulse").length).toBeGreaterThanOrEqual(3);
  });

  it("renders expenses variant with totals and plural/singular count", () => {
    const { rerender } = renderCard({ totalExpenses: 5000, expensesCount: 3 });
    expect(screen.getByText("Gastos Realizados")).toBeInTheDocument();
    expect(screen.getByText("Bs 5.000")).toBeInTheDocument();
    expect(screen.getByText("3 gastos registrados")).toBeInTheDocument();

    rerender(<FinancialCard variant="expenses" totalExpenses={100} expensesCount={1} />);
    expect(screen.getByText("1 gasto registrado")).toBeInTheDocument();
  });

  it("renders inventory variant with investment and products", () => {
    renderCard({
      variant: "inventory",
      totalInvestment: 12000,
      totalProducts: 42,
    });
    expect(screen.getByText("Inversión en Inventario")).toBeInTheDocument();
    expect(screen.getByText("Bs 12.000")).toBeInTheDocument();
    expect(screen.getByText("42 productos en inventario")).toBeInTheDocument();
  });

  it("renders sales variant with total, investment, profit and margin", () => {
    renderCard({
      variant: "sales",
      totalSales: 10000,
      salesInvestment: 6000,
      profit: 4000,
      profitPercentage: 40,
    });
    expect(screen.getByText("Ventas y Ganancias")).toBeInTheDocument();
    expect(screen.getByText("Total Ventas")).toBeInTheDocument();
    expect(screen.getByText("Bs 10.000")).toBeInTheDocument();
    expect(screen.getByText("Inversión")).toBeInTheDocument();
    expect(screen.getByText("Bs 6.000")).toBeInTheDocument();
    expect(screen.getByText("Ganancia")).toBeInTheDocument();
    expect(screen.getByText("Bs 4.000")).toBeInTheDocument();
    expect(screen.getByText("+40.00% de margen")).toBeInTheDocument();
  });

  it("renders loss state with negative margin and red text", () => {
    renderCard({
      variant: "sales",
      totalSales: 5000,
      salesInvestment: 6000,
      profit: -1000,
      profitPercentage: -20,
    });
    expect(screen.getByText("-Bs 1.000")).toBeInTheDocument();
    expect(screen.getByText("-20.00% de margen")).toBeInTheDocument();
    const profitEl = screen.getByText("-Bs 1.000");
    expect(profitEl.className).toContain("text-red-600");
  });

  it("does not render filters without callbacks", () => {
    renderCard({ variant: "expenses" });
    expect(screen.queryByText("Sucursal")).not.toBeInTheDocument();
    expect(screen.queryByText("Hoy")).not.toBeInTheDocument();
  });

  it("applies today date range", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 7, 10, 12, 0, 0));
    const onStart = vi.fn();
    const onEnd = vi.fn();
    renderCard({
      variant: "expenses",
      onStartDateChange: onStart,
      onEndDateChange: onEnd,
    });

    fireEvent.click(screen.getByRole("button", { name: "Hoy" }));
    expect(onStart).toHaveBeenCalledWith("2026-08-10");
    expect(onEnd).toHaveBeenCalledWith("2026-08-10");
  });

  it("applies last 7 days date range", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 7, 10, 12, 0, 0));
    const onStart = vi.fn();
    const onEnd = vi.fn();
    renderCard({
      variant: "expenses",
      onStartDateChange: onStart,
      onEndDateChange: onEnd,
    });

    fireEvent.click(screen.getByRole("button", { name: "Últimos 7 días" }));
    expect(onStart).toHaveBeenCalledWith("2026-08-04");
    expect(onEnd).toHaveBeenCalledWith("2026-08-10");
  });

  it("applies current month date range", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 7, 10, 12, 0, 0));
    const onStart = vi.fn();
    const onEnd = vi.fn();
    renderCard({
      variant: "expenses",
      onStartDateChange: onStart,
      onEndDateChange: onEnd,
    });

    fireEvent.click(screen.getByRole("button", { name: "Mes actual" }));
    expect(onStart).toHaveBeenCalledWith("2026-08-01");
    expect(onEnd).toHaveBeenCalledWith("2026-08-10");
  });

  it("does nothing when date buttons clicked without date callbacks", async () => {
    const user = userEvent.setup();
    const onBranchChange = vi.fn();
    renderCard({
      variant: "expenses",
      branches,
      onBranchChange,
    });
    // Without date callbacks, no quick-range buttons
    expect(screen.queryByRole("button", { name: "Hoy" })).not.toBeInTheDocument();
  });

  it("selects a branch from the select for sales/expenses", async () => {
    const user = userEvent.setup();
    const onBranchChange = vi.fn();
    renderCard({
      variant: "expenses",
      branches,
      onBranchChange,
      onStartDateChange: vi.fn(),
      onEndDateChange: vi.fn(),
    });

    await user.click(screen.getByRole("combobox"));
    await user.click(await screen.findByText("Centro"));
    expect(onBranchChange).toHaveBeenCalledWith("b1");
  });

  it("updates date inputs", () => {
    const onStart = vi.fn();
    const onEnd = vi.fn();
    const { container } = renderCard({
      variant: "expenses",
      onStartDateChange: onStart,
      onEndDateChange: onEnd,
    });

    const [desde, hasta] = container.querySelectorAll<HTMLInputElement>(
      'input[type="date"]'
    );
    expect(desde).toBeTruthy();
    expect(hasta).toBeTruthy();

    fireEvent.change(desde, { target: { value: "2026-08-01" } });
    expect(onStart).toHaveBeenCalledWith("2026-08-01");

    fireEvent.change(hasta, { target: { value: "2026-08-10" } });
    expect(onEnd).toHaveBeenCalledWith("2026-08-10");
  });

  it("renders inventory filter with branch select only", async () => {
    const user = userEvent.setup();
    const onBranchChange = vi.fn();
    renderCard({
      variant: "inventory",
      branches,
      onBranchChange,
    });

    expect(screen.getByText("Filtrar por sucursal")).toBeInTheDocument();
    expect(screen.queryByText("Desde")).not.toBeInTheDocument();
    expect(screen.queryByText("Hoy")).not.toBeInTheDocument();

    await user.click(screen.getByRole("combobox"));
    await user.click(await screen.findByText("Norte"));
    expect(onBranchChange).toHaveBeenCalledWith("b2");
  });
});
