import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, it, expect, vi } from "vitest"
import { CashCard } from "./cash-card"
import type { CashRecord } from "@/lib/types"

const openRecord: CashRecord = {
  id: "cr1",
  cashCode: "CAJA-001",
  date: "2026-08-01",
  openingBalance: 100,
  cashIncome: 50,
  qrIncome: 20,
  cardIncome: 10,
  transferIncome: 5,
  cashExpenses: 30,
  closingBalance: 155,
  userId: "u1",
  userName: "Juan Perez",
  status: "open",
}

const closedRecord: CashRecord = {
  ...openRecord,
  id: "cr2",
  cashCode: "CAJA-002",
  status: "closed",
  closingBalance: 5750,
}

describe("CashCard", () => {
  it("muestra los datos de una caja abierta con sus montos", () => {
    render(<CashCard record={openRecord} search="" onView={vi.fn()} onCloseCash={vi.fn()} />)

    expect(screen.getByText("Abierta")).toBeInTheDocument()
    expect(screen.getByText("CAJA-001")).toBeInTheDocument()
    expect(screen.getByText("1 ago 2026")).toBeInTheDocument()
    expect(screen.getByText("Juan Perez")).toBeInTheDocument()
    expect(screen.getByText("Saldo actual")).toBeInTheDocument()

    // Apertura, ingresos (50+20+10+5), egresos y saldo (100+85-30)
    expect(screen.getByText("Bs 100")).toBeInTheDocument()
    expect(screen.getByText("Bs 85")).toBeInTheDocument()
    expect(screen.getByText("Bs 30")).toBeInTheDocument()
    expect(screen.getByText("Bs 155")).toBeInTheDocument()

    // Desglose por método de pago (Efectivo = apertura + ingresos en efectivo)
    expect(screen.getByText("Bs 120")).toBeInTheDocument()
    expect(screen.getByText("Bs 20")).toBeInTheDocument()
    expect(screen.getByText("Bs 10")).toBeInTheDocument()
    expect(screen.getByText("Bs 5")).toBeInTheDocument()
  })

  it("no muestra el desglose cuando no hay ingresos por métodos", () => {
    const record = { ...openRecord, cashIncome: 0, qrIncome: 0, cardIncome: 0, transferIncome: 0 }
    render(<CashCard record={record} search="" onView={vi.fn()} onCloseCash={vi.fn()} />)
    expect(screen.queryByText(/Efec\./)).not.toBeInTheDocument()
  })

  it("llama a onView y onCloseCash con el registro", async () => {
    const user = userEvent.setup()
    const onView = vi.fn()
    const onCloseCash = vi.fn()
    render(<CashCard record={openRecord} search="" onView={onView} onCloseCash={onCloseCash} />)

    await user.click(screen.getByRole("button", { name: /Ver/ }))
    expect(onView).toHaveBeenCalledWith(openRecord)

    await user.click(screen.getByRole("button", { name: /Cerrar/ }))
    expect(onCloseCash).toHaveBeenCalledWith(openRecord)
  })

  it("muestra el estado cerrado sin botón de cerrar y con el saldo de cierre", () => {
    render(<CashCard record={closedRecord} search="" onView={vi.fn()} onCloseCash={vi.fn()} />)

    expect(screen.getByText("Cerrada")).toBeInTheDocument()
    expect(screen.getByText("Cierre")).toBeInTheDocument()
    expect(screen.getAllByText("Bs 5.750")).toHaveLength(2)
    expect(screen.queryByText("Bs 150")).not.toBeInTheDocument()
    expect(screen.queryByRole("button", { name: /Cerrar/ })).not.toBeInTheDocument()
    expect(screen.getByRole("button", { name: /Ver/ })).toBeInTheDocument()
  })
})
