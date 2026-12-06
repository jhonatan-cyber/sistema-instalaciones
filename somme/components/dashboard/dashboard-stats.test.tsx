import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { DashboardStats } from "./dashboard-stats";

function renderStats(overrides: Partial<Parameters<typeof DashboardStats>[0]> = {}) {
  return render(
    <DashboardStats
      todaySalesTotal={1250}
      todaySalesCount={3}
      totalProducts={42}
      lowStockCount={5}
      pendingCommissionsTotal={0}
      pendingCommissionsCount={0}
      {...overrides}
    />
  );
}

describe("DashboardStats", () => {
  it("renders the three stat cards with formatted values", () => {
    renderStats();
    expect(screen.getByText("Ventas de Hoy")).toBeInTheDocument();
    expect(screen.getByText("Bs 1.250")).toBeInTheDocument();
    expect(screen.getByText("3 ventas")).toBeInTheDocument();

    expect(screen.getByText("Productos en Inventario")).toBeInTheDocument();
    expect(screen.getByText("42")).toBeInTheDocument();
    expect(screen.getByText("productos totales")).toBeInTheDocument();

    expect(screen.getByText("Stock Bajo")).toBeInTheDocument();
    expect(screen.getByText("5")).toBeInTheDocument();
    expect(screen.getByText("requieren atención")).toBeInTheDocument();
  });

  it("uses singular 'venta' when count is 1", () => {
    renderStats({ todaySalesCount: 1 });
    expect(screen.getByText("1 venta")).toBeInTheDocument();
  });

  it("shows 'todo en orden' when low stock is zero", () => {
    renderStats({ lowStockCount: 0 });
    expect(screen.getByText("0")).toBeInTheDocument();
    expect(screen.getByText("todo en orden")).toBeInTheDocument();
  });

  it("muestra el desglose de ventas por sucursal con monto, transacciones y %", () => {
    renderStats({
      todaySalesTotal: 100,
      todaySalesCount: 3,
      salesByBranch: [
        { branch: "Sucursal Centro", total: 60, count: 2 },
        { branch: "Sucursal Norte", total: 40, count: 1 },
      ],
    });

    expect(screen.getByText("Ventas de Hoy por Sucursal")).toBeInTheDocument();
    expect(screen.getByText("Sucursal Centro")).toBeInTheDocument();
    expect(screen.getByText("Sucursal Norte")).toBeInTheDocument();
    // monto por sucursal
    expect(screen.getByText("Bs 60")).toBeInTheDocument();
    expect(screen.getByText("Bs 40")).toBeInTheDocument();
    // transacciones + % del total
    expect(screen.getByText("2 ventas · 60.0% del total")).toBeInTheDocument();
    expect(screen.getByText("1 venta · 40.0% del total")).toBeInTheDocument();
    // total general (Bs 100 también en el KPI "Ventas de Hoy" → 2 matches)
    expect(screen.getByText("Total general")).toBeInTheDocument();
    expect(screen.getAllByText("Bs 100").length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText("3 ventas").length).toBeGreaterThanOrEqual(1);
  });

  it("no muestra el card de sucursales cuando no hay ventas por sucursal", () => {
    renderStats({ salesByBranch: [] });
    expect(screen.queryByText("Ventas de Hoy por Sucursal")).not.toBeInTheDocument();
  });
});
