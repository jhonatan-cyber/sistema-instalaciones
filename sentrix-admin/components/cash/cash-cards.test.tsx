import { render, screen } from "@testing-library/react"
import { describe, it, expect, vi } from "vitest"
import { CashCards } from "./cash-cards"
import type { CashRecord } from "@/lib/types"

const records: CashRecord[] = [
  {
    id: "cr1",
    cashCode: "CAJA-001",
    date: "2026-08-01",
    openingBalance: 100,
    cashIncome: 50,
    cashExpenses: 0,
    closingBalance: 150,
    userId: "u1",
    status: "open",
  },
  {
    id: "cr2",
    cashCode: "CAJA-002",
    date: "2026-08-02",
    openingBalance: 200,
    cashIncome: 0,
    cashExpenses: 0,
    closingBalance: 200,
    userId: "u2",
    status: "closed",
  },
]

const baseProps = {
  isLoading: false,
  search: "",
  onView: vi.fn(),
  onCloseCash: vi.fn(),
}

describe("CashCards", () => {
  it("muestra el estado de carga", () => {
    render(<CashCards {...baseProps} records={[]} isLoading />)
    expect(screen.getByText("Cargando...")).toBeInTheDocument()
  })

  it("muestra el estado vacío sin búsqueda", () => {
    render(<CashCards {...baseProps} records={[]} />)
    expect(screen.getByText("No hay registros de caja")).toBeInTheDocument()
  })

  it("muestra el estado vacío con búsqueda activa", () => {
    render(<CashCards {...baseProps} records={[]} search="CAJA" />)
    expect(
      screen.getByText("No se encontraron registros que coincidan con tu búsqueda"),
    ).toBeInTheDocument()
  })

  it("renderiza una tarjeta por registro", () => {
    const { container } = render(<CashCards {...baseProps} records={records} />)
    expect(container.querySelectorAll('[data-slot="card"]')).toHaveLength(2)
    expect(screen.getByText("CAJA-001")).toBeInTheDocument()
    expect(screen.getByText("CAJA-002")).toBeInTheDocument()
    expect(screen.getByText("Abierta")).toBeInTheDocument()
    expect(screen.getByText("Cerrada")).toBeInTheDocument()
  })
})
