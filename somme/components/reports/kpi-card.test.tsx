import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DollarSign, TrendingUp, TrendingDown } from "lucide-react";
import { KPICard } from "./kpi-card";

describe("KPICard", () => {
  it("formatea números con locale es-BO", () => {
    render(<KPICard title="Órdenes" value={12500} icon={DollarSign} format="number" />);
    expect(screen.getByText("Órdenes")).toBeInTheDocument();
    expect(screen.getByText("12.500")).toBeInTheDocument();
  });

  it("formatea moneda y porcentaje", () => {
    render(<KPICard title="Ventas" value={12500} icon={DollarSign} format="currency" />);
    expect(screen.getByText(/Bs\s*12\.500/)).toBeInTheDocument();

    render(<KPICard title="Margen" value={12.5} icon={DollarSign} format="percent" />);
    expect(screen.getByText("12.5%")).toBeInTheDocument();
  });

  it("devuelve los strings tal cual", () => {
    render(<KPICard title="Estado" value="N/A" icon={DollarSign} />);
    expect(screen.getByText("N/A")).toBeInTheDocument();
  });

  it("muestra la descripción cuando existe", () => {
    render(
      <KPICard
        title="Ventas"
        value={100}
        icon={DollarSign}
        description="Unidades totales"
      />
    );
    expect(screen.getByText("Unidades totales")).toBeInTheDocument();
  });

  it("muestra trend positivo con TrendingUp y el porcentaje absoluto", () => {
    render(
      <KPICard
        title="Ventas"
        value={100}
        icon={DollarSign}
        trend={{ value: 15.5, isPositive: true, comparison: "vs período anterior" }}
      />
    );
    expect(screen.getByText("15.5%")).toBeInTheDocument();
    expect(screen.getByText("vs período anterior")).toBeInTheDocument();
    // Clase del icono lucide (TrendingUp → lucide-trending-up)
    expect(document.querySelector(".lucide-trending-up")).toBeInTheDocument();
    expect(document.querySelector(".lucide-trending-down")).not.toBeInTheDocument();
  });

  it("muestra trend negativo con TrendingDown", () => {
    render(
      <KPICard
        title="Ventas"
        value={100}
        icon={DollarSign}
        trend={{ value: -8.2, isPositive: false, comparison: "vs período anterior" }}
      />
    );
    expect(screen.getByText("8.2%")).toBeInTheDocument();
    expect(document.querySelector(".lucide-trending-down")).toBeInTheDocument();
  });

  it("muestra Minus cuando el trend es 0", () => {
    render(
      <KPICard
        title="Ventas"
        value={100}
        icon={DollarSign}
        trend={{ value: 0, isPositive: true, comparison: "vs período anterior" }}
      />
    );
    expect(document.querySelector(".lucide-minus")).toBeInTheDocument();
    expect(document.querySelector(".lucide-trending-up")).not.toBeInTheDocument();
  });

  it("no muestra la fila de trend si no hay trend", () => {
    render(<KPICard title="Ventas" value={100} icon={DollarSign} />);
    expect(screen.queryByText(/vs período anterior/)).not.toBeInTheDocument();
    expect(screen.queryByText("%")).not.toBeInTheDocument();
  });
});
