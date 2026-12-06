import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { CashCloseDialog } from "./cash-close-dialog"
import type { CashRecord } from "@/lib/types"

const mockToast = vi.fn()
vi.mock("@/hooks/use-toast", () => ({
  useToast: () => ({ toast: mockToast }),
}))

const mockDetails: {
  sales: any[]
  expenses: any[]
  purchases: any[]
  closeCashRecord: any
  isClosing: boolean
  reconciliation: any
} = {
  sales: [],
  expenses: [],
  purchases: [],
  closeCashRecord: vi.fn(),
  isClosing: false,
  reconciliation: {
    salesCount: 0,
    cancelledCount: 0,
    expensesCount: 0,
    purchasesCount: 0,
    paymentTotals: {},
    paymentCounts: {},
    totalIncome: 0,
    totalExpenses: 0,
    totalPurchases: 0,
    totalCancelled: 0,
    totalOutgoing: 0,
    expectedCash: 100,
    expectedBalance: 100,
    finalCashCount: 0,
    cashDiscrepancy: -100,
    absoluteCashDiscrepancy: 100,
    hasCashDiscrepancy: true,
    totalDiscrepancy: -100,
    discrepancies: [],
  },
}

vi.mock("@/hooks/use-cash-record-details", async (importOriginal) => {
  const mod = await importOriginal<typeof import("@/hooks/use-cash-record-details")>()
  return {
    ...mod,
    useCashRecordDetails: (_record: unknown, _open: boolean, finalCashCount = 0) => {
      const cashDiscrepancy = finalCashCount - mockDetails.reconciliation.expectedCash
      return {
        ...mockDetails,
        reconciliation: {
          ...mockDetails.reconciliation,
          finalCashCount,
          cashDiscrepancy,
          absoluteCashDiscrepancy: Math.abs(cashDiscrepancy),
          hasCashDiscrepancy: Math.abs(cashDiscrepancy) > 0.01,
          totalDiscrepancy: finalCashCount - mockDetails.reconciliation.expectedBalance,
        },
      }
    },
  }
})

const record = {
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
  branchName: "Sucursal Centro",
  notes: "Nota previa",
  status: "open",
} as unknown as CashRecord

function renderDialog(open = true, rec: CashRecord | null = record) {
  const onOpenChange = vi.fn()
  const onSuccess = vi.fn()
  const utils = render(
    <CashCloseDialog open={open} onOpenChange={onOpenChange} record={rec} onSuccess={onSuccess} />,
  )
  return { onOpenChange, onSuccess, ...utils }
}

describe("CashCloseDialog", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockDetails.sales = []
    mockDetails.expenses = []
    mockDetails.purchases = []
    mockDetails.closeCashRecord = vi.fn().mockResolvedValue({})
    mockDetails.isClosing = false
    mockDetails.reconciliation = {
      ...mockDetails.reconciliation,
      salesCount: 0,
      cancelledCount: 0,
      expensesCount: 0,
      purchasesCount: 0,
      paymentTotals: {},
      paymentCounts: {},
      totalIncome: 0,
      totalExpenses: 0,
      totalPurchases: 0,
      totalCancelled: 0,
      expectedCash: 100,
      expectedBalance: 100,
    }
  })

  it("no renderiza nada sin registro", () => {
    const { container } = renderDialog(true, null)
    expect(container).toBeEmptyDOMElement()
  })

  it("muestra la información y el formulario de conteo", () => {
    renderDialog()

    expect(screen.getByText("Cierre de Caja")).toBeInTheDocument()
    expect(screen.getByText("01 de agosto de 2026 • Sucursal Centro")).toBeInTheDocument()
    expect(screen.getByText("Resumen del Día")).toBeInTheDocument()
    expect(screen.getByText("Ingresos por Método de Pago")).toBeInTheDocument()
    expect(screen.getByText("Conciliación de Caja")).toBeInTheDocument()
    expect(screen.getByText("Conteo Físico")).toBeInTheDocument()
    expect(screen.getByLabelText("Efectivo Contado *")).toBeInTheDocument()
    expect(screen.getByLabelText("Notas del Cierre")).toHaveValue("Nota previa")
    // Sin conteo el botón está deshabilitado
    expect(screen.getByRole("button", { name: "Cerrar Caja" })).toBeDisabled()
  })

  it("muestra la caja cuadrada cuando el conteo coincide", async () => {
    const user = userEvent.setup()
    renderDialog()

    // Sin ventas, expectedCash = openingBalance = 100
    await user.type(screen.getByLabelText("Efectivo Contado *"), "100")
    expect(screen.getByText("Caja Cuadrada Perfectamente")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Cerrar Caja" })).toBeEnabled()
  })

  it("detecta la discrepancia cuando el conteo no coincide", async () => {
    const user = userEvent.setup()
    renderDialog()

    await user.type(screen.getByLabelText("Efectivo Contado *"), "130")
    // Aparece en la conciliación y en la alerta inferior
    expect(screen.getAllByText("Discrepancia Detectada").length).toBeGreaterThan(0)
    expect(screen.getByText(/Diferencia entre efectivo esperado/)).toBeInTheDocument()
  })

  it("muestra los conteos del resumen con datos de ventas y egresos", async () => {
    mockDetails.sales = [
      { id: "s1", status: "completada", total: 40, paymentMethod: "efectivo" },
      { id: "s2", status: "cancelada", total: 10 },
    ]
    mockDetails.expenses = [{ id: "e1", amount: 5 }]
    mockDetails.purchases = [{ id: "p1", total: 3 }]
    renderDialog()

    await waitFor(() => expect(screen.getByText("Ventas")).toBeInTheDocument())
    expect(screen.getByText("Anuladas")).toBeInTheDocument()
    // "Gastos" aparece en Resumen del Día y en Egresos de Efectivo
    expect(screen.getAllByText("Gastos").length).toBeGreaterThan(0)
    expect(screen.getAllByText("Compras").length).toBeGreaterThan(0)
  })

  it("muestra el desglose de pagos divididos por método", async () => {
    mockDetails.sales = [
      {
        id: "s1",
        status: "completada",
        total: 40,
        paymentMethod: "mixto",
        payments: [
          { method: "efectivo", amount: 25 },
          { method: "qr", amount: 15 },
        ],
      },
      { id: "s2", status: "completada", total: 10, paymentMethod: "efectivo" },
    ]
    mockDetails.reconciliation = {
      ...mockDetails.reconciliation,
      salesCount: 2,
      paymentTotals: { efectivo: 35, qr: 15 },
      paymentCounts: { efectivo: 2, qr: 1 },
      totalIncome: 50,
      expectedCash: 135,
      expectedBalance: 150,
    }
    renderDialog()

    await waitFor(() =>
      expect(screen.getByText(/Desglose de pagos por método/)).toBeInTheDocument(),
    )
    // Efectivo: 25 + 10 = 35; QR: 15; sin bucket "mixto"
    expect(screen.getByText("Bs 35")).toBeInTheDocument()
    expect(screen.getByText("Bs 15")).toBeInTheDocument()
    expect(screen.queryByText(/Mixto/)).not.toBeInTheDocument()
  })

  it("cierra la caja con éxito y notifica", async () => {
    const user = userEvent.setup()
    const { onSuccess, onOpenChange } = renderDialog()

    await user.type(screen.getByLabelText("Efectivo Contado *"), "130")
    await user.click(screen.getByRole("button", { name: "Cerrar Caja" }))

    await waitFor(() =>
      expect(mockDetails.closeCashRecord).toHaveBeenCalledWith({
        finalCashCount: 130,
        notes: "Nota previa",
        discrepancies: [],
      }),
    )
    expect(mockToast).toHaveBeenCalledWith(
      expect.objectContaining({ title: "Caja cerrada exitosamente" }),
    )
    expect(onSuccess).toHaveBeenCalled()
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it("muestra el error si el cierre falla", async () => {
    const user = userEvent.setup()
    mockDetails.closeCashRecord = vi.fn().mockRejectedValue(new Error("Fallo de red"))
    const { onSuccess, onOpenChange } = renderDialog()

    await user.type(screen.getByLabelText("Efectivo Contado *"), "130")
    await user.click(screen.getByRole("button", { name: "Cerrar Caja" }))

    await waitFor(() =>
      expect(mockToast).toHaveBeenCalledWith(
        expect.objectContaining({ title: "Error al cerrar la caja", variant: "destructive" }),
      ),
    )
    expect(onSuccess).not.toHaveBeenCalled()
    expect(onOpenChange).not.toHaveBeenCalledWith(false)
  })

  it("deshabilita los botones mientras cierra", () => {
    mockDetails.isClosing = true
    renderDialog()

    // ModalLayout reemplaza el label por "Cargando..." cuando loading=true
    const closeButton = screen.getByRole("button", { name: "Cargando..." })
    expect(closeButton).toBeDisabled()
    expect(screen.getByRole("button", { name: "Cancelar" })).toBeDisabled()
  })

  it("cierra el diálogo con Cancelar", async () => {
    const user = userEvent.setup()
    const { onOpenChange } = renderDialog()
    await user.click(screen.getByRole("button", { name: "Cancelar" }))
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })
})
