import { render, screen, waitFor } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import type { ModuleStats } from "@/hooks/use-adaptive-dashboard";
import { ModuleWidgets } from "./module-widgets";

// Mock framer-motion to render immediately (no animation delay in tests)
vi.mock("framer-motion", () => {
  const passthrough = ({ children, ...props }: { children: React.ReactNode; [key: string]: unknown }) => {
    // Only pass through `children`, `className`, `style`, `onClick`, `key`, and `data-*` props
    const safeProps: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(props)) {
      if (k === "children" || k === "className" || k === "style" || k.startsWith("data-") || k === "key") {
        safeProps[k] = v
      }
    }
    return <div {...safeProps}>{children}</div>
  }
  return {
    motion: new Proxy({}, { get: () => passthrough }),
    AnimatePresence: ({ children }: { children: React.ReactNode }) => <>{children}</>,
    __esModule: true,
  }
})

function renderModule(module: string, data: ModuleStats) {
  return render(<ModuleWidgets module={module} data={data} />);
}

describe("ModuleWidgets", () => {
  it("shows empty state when module data is missing", () => {
    renderModule("sales", {});
    expect(screen.getByText("Sin ventas registradas hoy")).toBeInTheDocument();
  });

  it("shows empty state for unknown module", () => {
    renderModule("unknown", {});
    expect(screen.getByText("Sin datos disponibles")).toBeInTheDocument();
  });

  it("shows empty state when all module values are zero", () => {
    renderModule("cash", {
      cash: { openBoxes: 0, todayIncome: 0, todayExpenses: 0, balance: 0 },
    });
    expect(screen.getByText("Ninguna caja abierta")).toBeInTheDocument();
  });

  it("renders sales widgets with singular/plural subtitles", () => {
    renderModule("sales", {
      sales: { todayTotal: 100, todayCount: 1, monthTotal: 500, monthCount: 3, previousMonthTotal: 400, previousMonthCount: 2 },
    });
    expect(screen.getByText("Ventas de Hoy")).toBeInTheDocument();
    expect(screen.getByText("100")).toBeInTheDocument();
    expect(screen.getByText("1 venta")).toBeInTheDocument();
    expect(screen.getByText("Ventas del Mes")).toBeInTheDocument();
    expect(screen.getByText("500")).toBeInTheDocument();
    expect(screen.getByText("3 ventas")).toBeInTheDocument();
  });

  it("renders inventory widgets with low stock attention state", () => {
    renderModule("inventory", {
      inventory: { totalProducts: 42, lowStockCount: 5, totalValue: 0, categories: 3 },
    });
    expect(screen.getByText("Productos en Stock")).toBeInTheDocument();
    expect(screen.getByText("42")).toBeInTheDocument();
    expect(screen.getByText("3 categorías")).toBeInTheDocument();
    expect(screen.getByText("Stock Bajo")).toBeInTheDocument();
    expect(screen.getByText("requieren atención")).toBeInTheDocument();
  });

  it("renders inventory low stock 'todo en orden' when zero", () => {
    renderModule("inventory", {
      inventory: { totalProducts: 42, lowStockCount: 0, totalValue: 0, categories: 3 },
    });
    expect(screen.getByText("todo en orden")).toBeInTheDocument();
  });

  it("renders expenses widget", () => {
    renderModule("expenses", {
      expenses: { monthTotal: 300, monthCount: 7, todayTotal: 0, categories: 2, previousMonthTotal: 250 },
    });
    expect(screen.getByText("Gastos del Mes")).toBeInTheDocument();
    expect(screen.getByText("Bs 300")).toBeInTheDocument();
    expect(screen.getByText("7 gastos en 2 categorías")).toBeInTheDocument();
  });

  it("renders attendance widgets", () => {
    renderModule("attendance", {
      attendance: { todayPresent: 5, todayTotal: 8, monthHours: 160, activeEmployees: 8 },
    });
    expect(screen.getByText("Asistencia Hoy")).toBeInTheDocument();
    expect(screen.getByText("5/8")).toBeInTheDocument();
    expect(screen.getByText("8 empleados activos")).toBeInTheDocument();
    expect(screen.getByText("Horas del Mes")).toBeInTheDocument();
    expect(screen.getByText("160")).toBeInTheDocument();
  });

  it("renders commissions widgets", () => {
    renderModule("commissions", {
      commissions: { pendingTotal: 250, pendingCount: 2, monthPaid: 100, monthCount: 1 },
    });
    expect(screen.getByText("Comisiones Pendientes")).toBeInTheDocument();
    expect(screen.getByText("250")).toBeInTheDocument();
    expect(screen.getByText("2 comisiones")).toBeInTheDocument();
    expect(screen.getByText("Pagadas este Mes")).toBeInTheDocument();
    expect(screen.getByText("100")).toBeInTheDocument();
  });

  it("renders installations widgets without my-pending", () => {
    renderModule("installations", {
      installations: { pendingCount: 3, todayScheduled: 1, monthCompleted: 10, avgDuration: 2.5 },
    });
    expect(screen.getByText("Instalaciones Pendientes")).toBeInTheDocument();
    expect(screen.getByText("1 programadas hoy")).toBeInTheDocument();
    expect(screen.getByText("Completadas este Mes")).toBeInTheDocument();
    expect(screen.getByText("2.5h promedio")).toBeInTheDocument();
    expect(screen.queryByText("Mis Instalaciones")).not.toBeInTheDocument();
  });

  it("renders installations my-pending widget for technicians", () => {
    renderModule("installations", {
      installations: {
        pendingCount: 3,
        todayScheduled: 1,
        monthCompleted: 10,
        avgDuration: 2.5,
        myPendingCount: 2,
      },
    });
    expect(screen.getByText("Mis Instalaciones")).toBeInTheDocument();
    expect(screen.getByText("asignadas a mí")).toBeInTheDocument();
  });

  it("renders quotations widgets", () => {
    renderModule("quotations", {
      quotations: { activeCount: 4, expiringSoon: 1, monthConverted: 2, conversionRate: 25 },
    });
    expect(screen.getByText("Cotizaciones Activas")).toBeInTheDocument();
    expect(screen.getByText("1 próximas a vencer")).toBeInTheDocument();
    expect(screen.getByText("Conversión del Mes")).toBeInTheDocument();
    expect(screen.getByText("25.0%")).toBeInTheDocument();
    expect(screen.getByText("2 convertidas")).toBeInTheDocument();
    // El valor de conversión es un string: se renderiza tal cual
    expect(screen.getByText("25.0%").closest("div")?.textContent).toBe("25.0%");
  });

  it("renders cash widgets with positive and negative balance colors", () => {
    const { rerender } = renderModule("cash", {
      cash: { openBoxes: 2, todayIncome: 500, todayExpenses: 200, balance: 300 },
    });
    expect(screen.getByText("Cajas Abiertas")).toBeInTheDocument();
    expect(screen.getByText("2")).toBeInTheDocument();
    expect(screen.getByText("Balance del Día")).toBeInTheDocument();
    expect(screen.getByText("Bs 300")).toBeInTheDocument();
    expect(screen.getByText("Ingresos: 500 - Gastos: 200")).toBeInTheDocument();

    rerender(
      <ModuleWidgets
        module="cash"
        data={{ cash: { openBoxes: 0, todayIncome: 0, todayExpenses: 50, balance: -50 } }}
      />
    );
    expect(screen.getByText("-Bs 50")).toBeInTheDocument();
  });

  it("renders clients widgets", () => {
    const { container } = renderModule("clients", {
      clients: { totalActive: 20, newThisMonth: 3, topSpenders: 2, avgPurchase: 150 },
    });
    expect(screen.getByText("Clientes Activos")).toBeInTheDocument();
    expect(screen.getByText("3 nuevos este mes")).toBeInTheDocument();
    expect(screen.getByText("Compra Promedio")).toBeInTheDocument();
    // 150 may be formatted by AnimatedNumber; verify via container
    expect(container.textContent).toContain("150");
    expect(screen.getByText("2 clientes VIP")).toBeInTheDocument();
  });

  it("renders suppliers widgets", () => {
    const { container } = renderModule("suppliers", {
      suppliers: { totalActive: 6, monthPurchases: 900, pendingOrders: 2, topSuppliers: 3 },
    });
    expect(screen.getByText("Proveedores Activos")).toBeInTheDocument();
    expect(screen.getByText("3 principales")).toBeInTheDocument();
    expect(screen.getByText("Compras del Mes")).toBeInTheDocument();
    // AnimatedNumber renders the value; check it exists in DOM
    // AnimatedNumber renders the value; check it exists anywhere in DOM
    expect(container.textContent).toContain("900");
    expect(screen.getByText("2 órdenes pendientes")).toBeInTheDocument();
  });

  it("renders vehiculos widgets without my-vehicles", () => {
    renderModule("vehiculos", {
      vehiculos: { totalActive: 4, withProducts: 3, totalProducts: 25 },
    });
    expect(screen.getByText("Vehículos Activos")).toBeInTheDocument();
    expect(screen.getByText("3 con productos")).toBeInTheDocument();
    expect(screen.getByText("Productos en Vehículos")).toBeInTheDocument();
    expect(screen.getByText("25")).toBeInTheDocument();
    expect(screen.queryByText("Mis Vehículos")).not.toBeInTheDocument();
  });

  it("renders vehiculos my-vehicles widget for technicians", () => {
    renderModule("vehiculos", {
      vehiculos: { totalActive: 4, withProducts: 3, totalProducts: 25, myVehicles: 1 },
    });
    expect(screen.getByText("Mis Vehículos")).toBeInTheDocument();
    expect(screen.getByText("asignados a mí")).toBeInTheDocument();
  });

  it("passes isRefreshing to StatWidget", () => {
    const { container } = render(
      <ModuleWidgets
        module="sales"
        data={{
          sales: { todayTotal: 100, todayCount: 1, monthTotal: 500, monthCount: 3, previousMonthTotal: 0, previousMonthCount: 0 },
        }}
        isRefreshing={true}
      />,
    );
    // The ring class indicates isRefreshing is active
    expect(container.querySelector(".ring-1")).toBeInTheDocument();
  });
});
