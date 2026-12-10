import { render, screen } from "@testing-library/react"
import { describe, it, expect } from "vitest"
import { CashStats } from "./cash-stats"

const props = {
  totalRecords: 5,
  totalIncome: 1000,
  totalExpenses: 200,
  netBalance: 800,
  openCashes: 2,
  closedCashes: 3,
  totalSales: 10,
  totalCancelledSales: 1,
  totalExpenseRecords: 4,
}

describe("CashStats", () => {
  it("muestra el skeleton de carga", () => {
    const { container } = render(<CashStats {...props} isLoading />)
    expect(container.querySelectorAll('[data-slot="card"]')).toHaveLength(8)
    expect(screen.queryByText("registros")).not.toBeInTheDocument()
  })

  it("muestra las 8 tarjetas con sus valores", () => {
    render(<CashStats {...props} />)

    expect(screen.getByText("Total")).toBeInTheDocument()
    expect(screen.getByText("5")).toBeInTheDocument()
    expect(screen.getByText("Abiertas")).toBeInTheDocument()
    expect(screen.getByText("2")).toBeInTheDocument()
    expect(screen.getByText("3 cerradas")).toBeInTheDocument()
    expect(screen.getByText("Ventas")).toBeInTheDocument()
    expect(screen.getByText("10")).toBeInTheDocument()
    expect(screen.getByText("Canceladas")).toBeInTheDocument()
    expect(screen.getByText("1")).toBeInTheDocument()
    expect(screen.getByText("Bs 1.000")).toBeInTheDocument() // Ingresos
    expect(screen.getByText("Bs 200")).toBeInTheDocument() // Egresos
    expect(screen.getByText("Gastos")).toBeInTheDocument()
    expect(screen.getByText("4")).toBeInTheDocument()
    expect(screen.getByText("Balance")).toBeInTheDocument()
    expect(screen.getByText("Bs 800")).toBeInTheDocument()
    expect(screen.getByText("positivo")).toBeInTheDocument()
  })

  it("muestra balance negativo y cero", () => {
    const { rerender } = render(<CashStats {...props} netBalance={-50} />)
    expect(screen.getByText("-Bs 50")).toBeInTheDocument()
    expect(screen.getByText("negativo")).toBeInTheDocument()

    rerender(<CashStats {...props} netBalance={0} />)
    expect(screen.getByText("cero")).toBeInTheDocument()
  })
})
