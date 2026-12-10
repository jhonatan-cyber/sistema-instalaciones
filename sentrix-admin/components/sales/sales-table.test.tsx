import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, it, expect, vi } from "vitest"
import { SalesTable } from "./sales-table"
import type { Sale } from "@/lib/types"

const completedSale = {
  id: "SALE-001",
  date: "2026-08-01",
  client: { firstName: "Ana", lastName: "Gómez", phone: "70000000" },
  clientName: "Ana Gómez",
  branchName: "Sucursal Centro",
  branch: { address: "Av. Blanco Galindo" },
  subtotal: 100,
  tax: 16,
  discount: 10,
  total: 106,
  paymentMethod: "efectivo",
  status: "completada",
} as unknown as Sale

const pendingSale = {
  id: "SALE-002",
  date: "2026-08-02",
  clientName: "Juan Pérez",
  subtotal: 50,
  tax: 8,
  discount: 0,
  total: 58,
  paymentMethod: "qr",
  status: "pendiente",
} as unknown as Sale

const cancelledSale = {
  ...completedSale,
  id: "SALE-003",
  status: "cancelada",
} as unknown as Sale

const baseProps = {
  sales: [] as Sale[],
  isLoading: false,
  onEdit: vi.fn(),
  onView: vi.fn(),
  onDelete: vi.fn(),
  onCancel: vi.fn(),
}

describe("SalesTable", () => {
  it("muestra el estado de carga", () => {
    render(<SalesTable {...baseProps} isLoading />)
    expect(screen.getByText("Cargando ventas…")).toBeInTheDocument()
  })

  it("muestra el estado vacío con mensaje por defecto", () => {
    render(<SalesTable {...baseProps} />)
    expect(screen.getByText("No hay ventas registradas")).toBeInTheDocument()
  })

  it("muestra el estado vacío con mensaje personalizado", () => {
    render(<SalesTable {...baseProps} emptyMessage="Sin ventas este mes" />)
    expect(screen.getByText("Sin ventas este mes")).toBeInTheDocument()
  })

  it("renderiza las ventas con sus datos formateados", () => {
    render(<SalesTable {...baseProps} sales={[completedSale, pendingSale]} />)

    // Datos de la venta completada
    expect(screen.getByText("01/08/2026")).toBeInTheDocument()
    expect(screen.getByText("Ana Gómez")).toBeInTheDocument()
    expect(screen.getByText("70000000")).toBeInTheDocument()
    expect(screen.getByText("Sucursal Centro")).toBeInTheDocument()
    expect(screen.getByText("Av. Blanco Galindo")).toBeInTheDocument()
    expect(screen.getByText("Bs 100")).toBeInTheDocument() // subtotal
    expect(screen.getByText("Bs 16")).toBeInTheDocument() // IVA
    expect(screen.getByText("-Bs 10")).toBeInTheDocument() // descuento
    expect(screen.getByText("Bs 106")).toBeInTheDocument() // total
    expect(screen.getByText("Efectivo")).toBeInTheDocument()
    expect(screen.getByText("Completada")).toBeInTheDocument()

    // Datos de la venta pendiente (cliente manual, sin sucursal, sin descuento)
    expect(screen.getByText("Juan Pérez")).toBeInTheDocument()
    expect(screen.getByText("Sin sucursal")).toBeInTheDocument()
    expect(screen.getByText("QR")).toBeInTheDocument()
    expect(screen.getByText("Pendiente")).toBeInTheDocument()
  })

  it("oculta los montos en la columna y los muestra al pasar el cursor", async () => {
    const user = userEvent.setup()
    const mixedSale = {
      ...completedSale,
      paymentMethod: "mixto",
      total: 106,
      payments: [
        { method: "efectivo", amount: 60 },
        { method: "qr", amount: 46 },
      ],
    } as Sale

    render(<SalesTable {...baseProps} sales={[mixedSale]} />)

    const paymentBadge = screen.getByText("Mixto")
    expect(paymentBadge).toHaveTextContent(/^Mixto$/)

    await user.hover(paymentBadge)
    const tooltip = await screen.findByRole("tooltip")
    expect(within(tooltip).getByText("Efectivo")).toBeInTheDocument()
    expect(within(tooltip).getByText("Bs 60")).toBeInTheDocument()
    expect(within(tooltip).getByText("QR")).toBeInTheDocument()
    expect(within(tooltip).getByText("Bs 46")).toBeInTheDocument()
  })

  it("llama a los callbacks de editar, ver y anular", async () => {
    const user = userEvent.setup()
    const onEdit = vi.fn()
    const onView = vi.fn()
    const onCancel = vi.fn()
    render(
      <SalesTable
        {...baseProps}
        sales={[completedSale]}
        onEdit={onEdit}
        onView={onView}
        onCancel={onCancel}
      />,
    )

    const row = screen.getByText("Completada").closest("tr")!
    const buttons = within(row).getAllByRole("button")
    // Editar, ver, anular
    expect(buttons).toHaveLength(3)

    await user.click(buttons[0])
    expect(onEdit).toHaveBeenCalledWith(completedSale)

    await user.click(buttons[1])
    expect(onView).toHaveBeenCalledWith(completedSale)

    await user.click(buttons[2])
    expect(onCancel).toHaveBeenCalledWith(completedSale)
  })

  it("una venta cancelada solo muestra el botón de ver", () => {
    render(<SalesTable {...baseProps} sales={[cancelledSale]} />)
    const row = screen.getByText("Cancelada").closest("tr")!
    expect(within(row).getAllByRole("button")).toHaveLength(1)
  })

  it("respeta los permisos de ver detalles y cambiar estado", () => {
    render(
      <SalesTable
        {...baseProps}
        sales={[completedSale]}
        canViewDetails={false}
        canToggleStatus={false}
      />,
    )
    const row = screen.getByText("Completada").closest("tr")!
    // Solo queda el botón de editar
    expect(within(row).getAllByRole("button")).toHaveLength(1)
  })
})
