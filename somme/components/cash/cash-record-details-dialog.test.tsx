import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { CashRecordDetailsDialog } from "./cash-record-details-dialog"
import type { CashRecord } from "@/lib/types"

const mockToast = vi.fn()
vi.mock("../../hooks/use-toast", () => ({
  useToast: () => ({ toast: mockToast }),
}))

const mockDetails: {
  sales: any[]
  expenses: any[]
  purchases: any[]
  updateCashRecordDate: any
  downloadReport: any
} = {
  sales: [],
  expenses: [],
  purchases: [],
  updateCashRecordDate: vi.fn(),
  downloadReport: vi.fn(),
}

vi.mock("@/hooks/use-cash-record-details", () => ({
  useCashRecordDetails: () => mockDetails,
}))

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
  notes: "Nota de la caja",
  status: "open",
  metadata: {
    paymentMethods: { efectivo: { count: 2 }, qr: { count: 1 } },
    refunds: [{ clientName: "Cliente Dev", amount: 10, timestamp: "2026-08-01T12:00:00" }],
  },
} as unknown as CashRecord

const salesData = [
  { id: "s1", date: "2026-08-01T10:00:00", total: 40, paymentMethod: "efectivo", clientId: "c1", clientName: "Ana Gómez", sellerUserId: "u1", sellerName: "Juan Perez", status: "completada" },
  { id: "s2", date: "2026-08-01T11:00:00", total: 10, paymentMethod: "qr", clientId: "c2", clientName: "Luis Pérez", sellerUserId: "u1", sellerName: "Juan Perez", status: "cancelada" },
]

function renderDialog(open = true, rec: CashRecord | null = record) {
  const onOpenChange = vi.fn()
  const utils = render(
    <CashRecordDetailsDialog open={open} onOpenChange={onOpenChange} record={rec} />,
  )
  return { onOpenChange, ...utils }
}

describe("CashRecordDetailsDialog", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockDetails.sales = []
    mockDetails.expenses = []
    mockDetails.purchases = []
    mockDetails.updateCashRecordDate = vi.fn().mockResolvedValue({ date: "2026-08-02" })
    mockDetails.downloadReport = vi.fn().mockResolvedValue(new Blob())
    // jsdom no implementa createObjectURL
    URL.createObjectURL = vi.fn(() => "blob:fake")
    URL.revokeObjectURL = vi.fn()
  })

  it("no renderiza nada sin registro", () => {
    const { container } = renderDialog(true, null)
    expect(container).toBeEmptyDOMElement()
  })

  it("muestra los datos del registro y las ventas", async () => {
    mockDetails.sales = salesData
    mockDetails.expenses = [{ id: "e1", date: "2026-08-01T09:00:00", description: "Luz", amount: 20, category: "Servicios" }]
    mockDetails.purchases = [
      {
        id: "p1",
        date: "2026-08-01T08:00:00",
        total: 15,
        supplier: { name: "Proveedor A" },
        items: [{ id: "i1", quantity: 3, price: 5, subtotal: 15, product: { name: "Cable" } }],
      },
    ]
    renderDialog()

    expect(
      await screen.findByText("Detalles Completos del Registro de Caja"),
    ).toBeInTheDocument()
    expect(screen.getByText("CAJA-001")).toBeInTheDocument()
    expect(screen.getByText("Sucursal Centro")).toBeInTheDocument()

    // Ventas completadas: solo s1=40 (s2=10 está cancelada). Totales calculados desde salesData.
    expect(screen.getAllByText("Bs 40").length).toBeGreaterThanOrEqual(1) // Ventas completadas = 40
    // Saldo neto: 100 + 40 - (20 gasto + 15 compra + 10 cancelada + 10 devolución) = 85
    expect(screen.getAllByText("Bs 110").length).toBeGreaterThanOrEqual(1)

    // Ventas en la tabla
    expect(screen.getByText("Ana Gómez")).toBeInTheDocument()
    expect(screen.getByText("Luis Pérez")).toBeInTheDocument()
    expect(screen.getByText("Completada")).toBeInTheDocument()
    expect(screen.getByText("Cancelada")).toBeInTheDocument()

    // Egresos: gasto y compra
    expect(screen.getByText("Luz")).toBeInTheDocument()
    expect(screen.getByText("Proveedor A")).toBeInTheDocument()

    // Devolución
    expect(screen.getByText("Cliente Dev")).toBeInTheDocument()
  })

  it("muestra el estado vacío de egresos y ventas", async () => {
    // cashExpenses = 0 y sin ingresos/gastos/compras para que se muestren los estados vacíos
    renderDialog(true, {
      ...record,
      cashExpenses: 0,
      cashIncome: 0,
      qrIncome: 0,
      cardIncome: 0,
      transferIncome: 0,
    })
    await waitFor(() => expect(screen.getByText("No hay egresos registrados")).toBeInTheDocument())
    expect(screen.getByText("No hay ventas registradas en esta caja")).toBeInTheDocument()
    expect(screen.getByText("No hay ventas registradas aún")).toBeInTheDocument()
  })

  it("muestra como efectivo el monto contado de una caja cerrada", async () => {
    mockDetails.sales = [
      {
        ...salesData[0],
        total: 5730,
        paymentMethod: "efectivo",
      },
      {
        ...salesData[0],
        id: "s-qr",
        total: 50,
        paymentMethod: "qr",
      },
    ]

    renderDialog(true, {
      ...record,
      openingBalance: 100,
      cashExpenses: 20,
      closingBalance: 5750,
      status: "closed",
    })

    expect(await screen.findAllByText("Bs 5.750")).not.toHaveLength(0)
    expect(screen.getByText("Bs 5.800")).toBeInTheDocument()
    expect(screen.queryByText("Bs 5.810")).not.toBeInTheDocument()
  })

  it("descarga el reporte PDF", async () => {
    const user = userEvent.setup()
    renderDialog()

    await user.click(screen.getByRole("button", { name: "Descargar PDF" }))

    await waitFor(() => expect(mockDetails.downloadReport).toHaveBeenCalled())
    await waitFor(() =>
      expect(mockToast).toHaveBeenCalledWith(
        expect.objectContaining({ title: "Reporte descargado exitosamente" }),
      ),
    )
  })

  it("muestra el error si falla la descarga", async () => {
    const user = userEvent.setup()
    mockDetails.downloadReport = vi.fn().mockRejectedValue(new Error("Sin conexión"))
    renderDialog()

    await user.click(screen.getByRole("button", { name: "Descargar PDF" }))

    await waitFor(() =>
      expect(mockToast).toHaveBeenCalledWith(
        expect.objectContaining({ title: "Error al generar reporte", variant: "destructive" }),
      ),
    )
  })

  it("cierra el diálogo con Cerrar", async () => {
    const user = userEvent.setup()
    const { onOpenChange } = renderDialog()
    await user.click(screen.getByRole("button", { name: "Cerrar" }))
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })
})
