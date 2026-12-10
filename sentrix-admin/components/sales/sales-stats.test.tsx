import { render, screen } from "@testing-library/react"
import { describe, it, expect } from "vitest"
import { SalesStats } from "./sales-stats"

const stats = {
  total: 10,
  pending: 2,
  completed: 7,
  cancelled: 1,
  totalAmount: 5000,
  completedAmount: 4500,
  cancelledAmount: 500,
}

describe("SalesStats", () => {
  it("muestra el skeleton de carga", () => {
    const { container } = render(<SalesStats stats={stats} isLoading />)
    expect(container.querySelectorAll('[data-slot="card"]')).toHaveLength(4)
    expect(screen.queryByText("Efectivo")).not.toBeInTheDocument()
  })

  it("muestra las 4 tarjetas con sus valores", () => {
    render(<SalesStats stats={stats} />)

    expect(screen.getByText("Efectivo")).toBeInTheDocument()
    expect(screen.getByText("Bs 5.000")).toBeInTheDocument()
    expect(screen.getByText("Ventas Efectivas")).toBeInTheDocument()

    expect(screen.getByText("Completadas")).toBeInTheDocument()
    expect(screen.getByText("7")).toBeInTheDocument()
    expect(screen.getByText("Bs 4.500")).toBeInTheDocument()

    expect(screen.getByText("Canceladas")).toBeInTheDocument()
    expect(screen.getByText("1")).toBeInTheDocument()
    expect(screen.getByText("Bs 500")).toBeInTheDocument()

    expect(screen.getByText("Total")).toBeInTheDocument()
    expect(screen.getByText("Transacciones")).toBeInTheDocument()
  })

  it("muestra 'Pérdida' cuando el total es negativo", () => {
    render(<SalesStats stats={{ ...stats, totalAmount: -100 }} />)
    expect(screen.getByText("Pérdida")).toBeInTheDocument()
    expect(screen.queryByText("Efectivo")).not.toBeInTheDocument()
  })
})
