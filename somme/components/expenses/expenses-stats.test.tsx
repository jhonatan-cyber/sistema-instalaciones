import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { ExpensesStats } from "./expenses-stats";

function renderStats(overrides: Partial<Parameters<typeof ExpensesStats>[0]> = {}) {
  return render(
    <ExpensesStats
      totalExpenses={42}
      totalAmount={12500}
      categoriesCount={5}
      topCategory="Servicios"
      {...overrides}
    />
  );
}

describe("ExpensesStats", () => {
  it("renders the four cards with formatted values", () => {
    renderStats();
    expect(screen.getByText("Total Gastos")).toBeInTheDocument();
    expect(screen.getByText("42")).toBeInTheDocument();
    expect(screen.getByText("gastos registrados")).toBeInTheDocument();

    expect(screen.getByText("Monto Total")).toBeInTheDocument();
    expect(screen.getByText("Bs 12.500")).toBeInTheDocument();
    expect(screen.getByText("gastado en total")).toBeInTheDocument();

    expect(screen.getByText("Categorías")).toBeInTheDocument();
    expect(screen.getByText("5")).toBeInTheDocument();
    expect(screen.getByText("categorías activas")).toBeInTheDocument();

    expect(screen.getByText("Categoría Principal")).toBeInTheDocument();
    expect(screen.getByText("Servicios")).toBeInTheDocument();
    expect(screen.getByText("con más gastos")).toBeInTheDocument();
  });

  it("formats zero values", () => {
    renderStats({ totalExpenses: 0, totalAmount: 0, categoriesCount: 0, topCategory: "N/A" });
    // "0" aparece en Total Gastos y en Categorías
    expect(screen.getAllByText("0").length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText("Bs 0")).toBeInTheDocument();
    expect(screen.getByText("N/A")).toBeInTheDocument();
  });
});
