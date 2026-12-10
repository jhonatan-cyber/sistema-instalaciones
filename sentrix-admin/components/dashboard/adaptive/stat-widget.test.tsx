import { render, screen } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import { DollarSign, Package } from "lucide-react";

vi.mock("framer-motion", () => {
  const passthrough = ({ children, ...props }: { children: React.ReactNode; [key: string]: unknown }) => {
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

import { StatWidget } from "./stat-widget";

describe("StatWidget", () => {
  it("renders title, formatted number value and subtitle", () => {
    render(
      <StatWidget
        title="Ventas de Hoy"
        value={1250}
        subtitle="3 ventas"
        icon={DollarSign}
        color="text-green-600"
        bgColor="bg-green-50"
      />
    );
    expect(screen.getByText("Ventas de Hoy")).toBeInTheDocument();
    expect(screen.getByText("1.250")).toBeInTheDocument();
    expect(screen.getByText("3 ventas")).toBeInTheDocument();
  });

  it("formats as currency for balance/ingreso/gasto titles", () => {
    render(
      <StatWidget
        title="Balance del Día"
        value={500}
        icon={DollarSign}
        color="text-green-600"
        bgColor="bg-green-50"
      />
    );
    expect(screen.getByText("Bs 500")).toBeInTheDocument();
  });

  it("formats as number for other numeric titles", () => {
    render(
      <StatWidget
        title="Productos en Stock"
        value={1234}
        icon={Package}
        color="text-blue-600"
        bgColor="bg-blue-50"
      />
    );
    expect(screen.getByText("1.234")).toBeInTheDocument();
  });

  it("passes through string values without formatting", () => {
    render(
      <StatWidget
        title="Asistencia Hoy"
        value="5/8"
        icon={Package}
        color="text-purple-600"
        bgColor="bg-purple-50"
      />
    );
    expect(screen.getByText("5/8")).toBeInTheDocument();
  });

  it("does not render subtitle when not provided", () => {
    render(
      <StatWidget
        title="Ventas de Hoy"
        value={100}
        icon={DollarSign}
        color="text-green-600"
        bgColor="bg-green-50"
      />
    );
    expect(screen.queryByText(/venta/)).not.toBeInTheDocument();
  });

  it("renders positive trend with arrow up", () => {
    render(
      <StatWidget
        title="Ventas de Hoy"
        value={100}
        icon={DollarSign}
        color="text-green-600"
        bgColor="bg-green-50"
        trend={{ value: 12.5, isPositive: true }}
      />
    );
    expect(screen.getByText("↗")).toBeInTheDocument();
    expect(screen.getByText("12.5% vs mes anterior")).toBeInTheDocument();
  });

  it("renders negative trend with arrow down", () => {
    render(
      <StatWidget
        title="Ventas de Hoy"
        value={100}
        icon={DollarSign}
        color="text-green-600"
        bgColor="bg-green-50"
        trend={{ value: -8, isPositive: false }}
      />
    );
    expect(screen.getByText("↘")).toBeInTheDocument();
    expect(screen.getByText("8% vs mes anterior")).toBeInTheDocument();
  });

  it("uses explicit borderColor when provided", () => {
    const { container } = render(
      <StatWidget
        title="Ventas de Hoy"
        value={100}
        icon={DollarSign}
        color="text-green-600"
        bgColor="bg-green-50"
        borderColor="border-red-500"
      />
    );
    expect(container.querySelector(".border-red-500")).toBeInTheDocument();
  });
});
