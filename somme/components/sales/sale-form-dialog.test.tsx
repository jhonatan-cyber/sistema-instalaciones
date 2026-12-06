import { screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { render } from "@testing-library/react"
import { SaleFormDialog } from "./sale-form-dialog"
import { apiFetchJson } from "@/lib/api-config"
import type { Sale, Quotation } from "@/lib/types"

let mockUser: any = {
  id: "u1",
  firstName: "Admin",
  lastName: "Test",
  role: "admin",
  branchId: "b1",
  phone: "70012345",
}

vi.mock("@/lib/api-config", () => ({
  apiFetchJson: vi.fn(),
}))

vi.mock("@/lib/auth-context", () => ({
  useAuth: () => ({ user: mockUser }),
}))

vi.mock("sonner", () => ({
  toast: { error: vi.fn(), success: vi.fn(), warning: vi.fn() },
}))
import { toast } from "sonner"
const mockedToast = vi.mocked(toast) as unknown as {
  error: ReturnType<typeof vi.fn>
  success: ReturnType<typeof vi.fn>
  warning: ReturnType<typeof vi.fn>
}

vi.mock("@/hooks/use-cash-status", () => ({
  useCashStatus: () => ({ cashStatus: null, loading: false }),
}))

const branch = { id: "b1", name: "Sucursal Centro", active: true }

const product = {
  id: "bp1",
  name: "Cámara HD",
  stock: 10,
  salePrice: 50,
  branchId: "b1",
  unit: "unid",
}

function mockFetchSequence() {
  const mocked = vi.mocked(apiFetchJson)
  mocked.mockReset()
  mocked
    .mockResolvedValueOnce([]) // /api/clients
    .mockResolvedValueOnce([branch]) // /api/branches
    .mockResolvedValueOnce([{ branchId: "b1" }]) // /api/cash-records?status=open
  return mocked
}

const saleFixture = {
  id: "SALE-001",
  clientId: null,
  clientName: "Ana Gómez",
  clientPhone: "70000000",
  branchId: "b1",
  discount: 0,
  paymentMethod: "efectivo",
  items: [
    {
      productId: "bp1",
      product: { name: "Cámara HD" },
      quantity: 1,
      price: 50,
      subtotal: 50,
    },
  ],
} as unknown as Sale

const quotationFixture = {
  id: "Q-001",
  clientId: null,
  clientName: "Cliente Coti",
  clientPhone: "71111111",
  discount: 0,
  iva: 0,
  items: [
    {
      productId: "bp1",
      product: { name: "Cámara HD" },
      quantity: 1,
      price: 50,
      subtotal: 50,
    },
  ],
} as unknown as Quotation

describe("SaleFormDialog", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("muestra el modo nueva venta", async () => {
    mockFetchSequence()
    render(
      <SaleFormDialog
        open
        sale={null}
        onOpenChange={vi.fn()}
        onSuccess={vi.fn()}
      />,
    )

    await waitFor(() => expect(screen.getByText("Nueva Venta")).toBeInTheDocument())
    expect(screen.getByText("Registra una nueva venta en el sistema")).toBeInTheDocument()
    expect(screen.getByText("Cliente")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Crear Venta" })).toBeInTheDocument()
  })

  it("muestra el modo edición con los datos de la venta", async () => {
    const mocked = mockFetchSequence()
    // Al cargar la venta con sucursal se consultan los productos
    mocked.mockResolvedValueOnce({ data: [product], pagination: { total: 1 } })
    render(
      <SaleFormDialog
        open
        sale={saleFixture}
        onOpenChange={vi.fn()}
        onSuccess={vi.fn()}
      />,
    )

    await waitFor(() => expect(screen.getByText("Editar Venta")).toBeInTheDocument())
    expect(screen.getByRole("button", { name: "Actualizar Venta" })).toBeInTheDocument()
    // Venta manual: aparece el campo de nombre del cliente con su valor
    await waitFor(() => expect(screen.getByLabelText("Nombre Completo")).toHaveValue("Ana Gómez"))
    await waitFor(() => expect(screen.getByText("Cámara HD")).toBeInTheDocument())
  })

  it("muestra el modo conversión de cotización", async () => {
    mockFetchSequence()
    render(
      <SaleFormDialog
        open
        sale={null}
        quotation={quotationFixture}
        onOpenChange={vi.fn()}
        onSuccess={vi.fn()}
      />,
    )

    await waitFor(() => expect(screen.getByText("Convertir Cotización a Venta")).toBeInTheDocument())
    await waitFor(() => expect(screen.getByLabelText("Nombre Completo")).toHaveValue("Cliente Coti"))
  })

  it("bloquea el envío sin productos", async () => {
    const mocked = mockFetchSequence()
    const onSuccess = vi.fn()
    render(
      <SaleFormDialog
        open
        sale={null}
        onOpenChange={vi.fn()}
        onSuccess={onSuccess}
      />,
    )

    // El botón de envío está fuera del <form> (footer del modal), así que
    // disparamos el submit directamente sobre el formulario.
    const form = document.getElementById("sale-form")!
    const { fireEvent } = await import("@testing-library/react")
    fireEvent.submit(form)

    await new Promise((r) => setTimeout(r, 50))
    expect(onSuccess).not.toHaveBeenCalled()
    expect(mocked.mock.calls.filter((call) => call[0] === "/api/sales")).toHaveLength(0)
  })

  it("cierra el diálogo con Cancelar", async () => {
    const user = userEvent.setup()
    mockFetchSequence()
    const onOpenChange = vi.fn()
    render(
      <SaleFormDialog
        open
        sale={null}
        onOpenChange={onOpenChange}
        onSuccess={vi.fn()}
      />,
    )

    await user.click(await screen.findByRole("button", { name: "Cancelar" }))
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false))
  })

  it("agrega producto por scanner de código de barras", async () => {
    const mocked = mockFetchSequence()
    mocked.mockResolvedValueOnce({ data: [product], pagination: { total: 1 } }) // /api/products?limit=1000&branchId=b1
    render(
      <SaleFormDialog open sale={null} onOpenChange={vi.fn()} onSuccess={vi.fn()} />,
    )

    // Seleccionar la sucursal (combobox [1] = sucursal)
    const user = userEvent.setup()
    await user.click((await screen.findAllByRole("combobox"))[1])
    await user.click(await screen.findByRole("option", { name: "Sucursal Centro" }))

    window.dispatchEvent(
      new CustomEvent("barcode-add-to-cart", {
        detail: {
          ficha: {
            name: "Cámara HD",
            code: "CAM-001",
            branchProducts: [
              { branchId: "b1", id: "bp1", name: "Cámara HD", stock: 10, salePrice: 50, unit: "unid" },
            ],
          },
        },
      }),
    )

    await waitFor(() => expect(screen.getByText("Cámara HD")).toBeInTheDocument())
    expect(mockedToast.success).toHaveBeenCalledWith("Producto agregado: Cámara HD")
  })

  it("incrementa la cantidad al escanear un producto repetido", async () => {
    const mocked = mockFetchSequence()
    mocked.mockResolvedValueOnce({ data: [product], pagination: { total: 1 } })
    render(
      <SaleFormDialog open sale={null} onOpenChange={vi.fn()} onSuccess={vi.fn()} />,
    )

    const user = userEvent.setup()
    await user.click((await screen.findAllByRole("combobox"))[1])
    await user.click(await screen.findByRole("option", { name: "Sucursal Centro" }))

    const ficha = {
      name: "Cámara HD",
      code: "CAM-001",
      branchProducts: [
        { branchId: "b1", id: "bp1", name: "Cámara HD", stock: 10, salePrice: 50, unit: "unid" },
      ],
    }
    window.dispatchEvent(
      new CustomEvent("barcode-add-to-cart", { detail: { ficha } }),
    )
    await waitFor(() => expect(screen.getByText("Cámara HD")).toBeInTheDocument())
    mockedToast.success.mockClear()

    // Segundo escaneo: incrementa a 2
    window.dispatchEvent(
      new CustomEvent("barcode-add-to-cart", { detail: { ficha } }),
    )
    await waitFor(() =>
      expect(mockedToast.success).toHaveBeenCalledWith("Cantidad incrementada: Cámara HD (2)"),
    )
    // El primer spinbutton de la fila es la cantidad
    const quantity = screen.getAllByRole("spinbutton")[0] as HTMLInputElement
    expect(quantity.value).toBe("2")
  })

  it("avisa cuando se escanea sin sucursal seleccionada", async () => {
    mockFetchSequence()
    render(
      <SaleFormDialog open sale={null} onOpenChange={vi.fn()} onSuccess={vi.fn()} />,
    )

    await screen.findByText("Nueva Venta")
    window.dispatchEvent(
      new CustomEvent("barcode-add-to-cart", {
        detail: { ficha: { name: "X", branchProducts: [{ branchId: "b1" }] } },
      }),
    )
    expect(mockedToast.error).toHaveBeenCalledWith("Selecciona una sucursal primero para agregar productos al carrito")
  })

  it("envía la venta completa y cierra el diálogo", async () => {
    const mocked = mockFetchSequence()
    mocked.mockResolvedValueOnce({ data: [product], pagination: { total: 1 } }) // productos
    mocked.mockResolvedValueOnce({ isOpen: true }) // /api/cash-records/open
    mocked.mockResolvedValueOnce({ id: "NEW-001" }) // POST /api/sales

    const onSuccess = vi.fn()
    const onOpenChange = vi.fn()
    render(
      <SaleFormDialog
        open
        sale={null}
        onOpenChange={onOpenChange}
        onSuccess={onSuccess}
      />,
    )

    const user = userEvent.setup()
    await user.click((await screen.findAllByRole("combobox"))[1])
    await user.click(await screen.findByRole("option", { name: "Sucursal Centro" }))

    window.dispatchEvent(
      new CustomEvent("barcode-add-to-cart", {
        detail: {
          ficha: {
            name: "Cámara HD",
            branchProducts: [
              { branchId: "b1", id: "bp1", name: "Cámara HD", stock: 10, salePrice: 50 },
            ],
          },
        },
      }),
    )
    await waitFor(() => expect(screen.getByText("Cámara HD")).toBeInTheDocument())

    const { fireEvent } = await import("@testing-library/react")
    fireEvent.submit(document.getElementById("sale-form")!)

    await waitFor(() => expect(onSuccess).toHaveBeenCalled())
    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(mockedToast.success).toHaveBeenLastCalledWith(
      "Venta creada correctamente",
    )
    const postCall = mocked.mock.calls.find((call) => call[0] === "/api/sales")
    expect(postCall![1]!.method).toBe("POST")
    const body = JSON.parse(postCall![1]!.body as string)
    expect(body.branchId).toBe("b1")
    expect(body.items[0]).toMatchObject({ productId: "bp1", quantity: 1, price: 50 })
  })

  it("bloquea el envío cuando no hay caja abierta", async () => {
    const mocked = mockFetchSequence()
    mocked.mockResolvedValueOnce({ data: [product], pagination: { total: 1 } })
    mocked.mockResolvedValueOnce({ isOpen: false }) // caja cerrada
    render(
      <SaleFormDialog open sale={null} onOpenChange={vi.fn()} onSuccess={vi.fn()} />,
    )

    const user = userEvent.setup()
    await user.click((await screen.findAllByRole("combobox"))[1])
    await user.click(await screen.findByRole("option", { name: "Sucursal Centro" }))
    window.dispatchEvent(
      new CustomEvent("barcode-add-to-cart", {
        detail: {
          ficha: {
            name: "Cámara HD",
            branchProducts: [
              { branchId: "b1", id: "bp1", name: "Cámara HD", stock: 10, salePrice: 50 },
            ],
          },
        },
      }),
    )
    await waitFor(() => expect(screen.getByText("Cámara HD")).toBeInTheDocument())

    const { fireEvent } = await import("@testing-library/react")
    fireEvent.submit(document.getElementById("sale-form")!)

    await waitFor(() =>
      expect(mockedToast.error).toHaveBeenCalledWith(
        "No se puede realizar la venta. No hay una caja abierta en la sucursal seleccionada. Abre una caja primero.",
      ),
    )
    expect(
      mocked.mock.calls.filter((call) => call[0] === "/api/sales"),
    ).toHaveLength(0)
  })

  it("maneja el error NO_OPEN_CASH_RECORD del servidor", async () => {
    const mocked = mockFetchSequence()
    mocked.mockResolvedValueOnce({ data: [product], pagination: { total: 1 } })
    mocked.mockResolvedValueOnce({ isOpen: true })
    mocked.mockRejectedValueOnce({ code: "NO_OPEN_CASH_RECORD" })
    render(
      <SaleFormDialog open sale={null} onOpenChange={vi.fn()} onSuccess={vi.fn()} />,
    )

    const user = userEvent.setup()
    await user.click((await screen.findAllByRole("combobox"))[1])
    await user.click(await screen.findByRole("option", { name: "Sucursal Centro" }))
    window.dispatchEvent(
      new CustomEvent("barcode-add-to-cart", {
        detail: {
          ficha: {
            name: "Cámara HD",
            branchProducts: [
              { branchId: "b1", id: "bp1", name: "Cámara HD", stock: 10, salePrice: 50 },
            ],
          },
        },
      }),
    )
    await waitFor(() => expect(screen.getByText("Cámara HD")).toBeInTheDocument())

    const { fireEvent } = await import("@testing-library/react")
    fireEvent.submit(document.getElementById("sale-form")!)

    await waitFor(() =>
      expect(mockedToast.error).toHaveBeenCalledWith(
        "No hay una caja abierta para esta sucursal. Abre una caja primero.",
        expect.objectContaining({ duration: 5000 }),
      ),
    )
  })

  it("muestra error genérico cuando falla la API", async () => {
    const mocked = mockFetchSequence()
    mocked.mockResolvedValueOnce({ data: [product], pagination: { total: 1 } })
    mocked.mockResolvedValueOnce({ isOpen: true })
    mocked.mockRejectedValueOnce(new Error("Network error"))
    render(
      <SaleFormDialog open sale={null} onOpenChange={vi.fn()} onSuccess={vi.fn()} />,
    )

    const user = userEvent.setup()
    await user.click((await screen.findAllByRole("combobox"))[1])
    await user.click(await screen.findByRole("option", { name: "Sucursal Centro" }))
    window.dispatchEvent(
      new CustomEvent("barcode-add-to-cart", {
        detail: {
          ficha: {
            name: "Cámara HD",
            branchProducts: [
              { branchId: "b1", id: "bp1", name: "Cámara HD", stock: 10, salePrice: 50 },
            ],
          },
        },
      }),
    )
    await waitFor(() => expect(screen.getByText("Cámara HD")).toBeInTheDocument())
    mockedToast.success.mockClear() // limpiar el toast del agregado por scanner

    const { fireEvent } = await import("@testing-library/react")
    fireEvent.submit(document.getElementById("sale-form")!)

    await waitFor(() =>
      expect(mockedToast.error).toHaveBeenCalledWith(
        "Error al guardar venta",
        { description: "Network error", duration: 7000 },
      ),
    )
    expect(mockedToast.success).not.toHaveBeenCalled()
  })

  it("no permite quitar el único producto", async () => {
    mockFetchSequence()
    render(
      <SaleFormDialog open sale={null} onOpenChange={vi.fn()} onSuccess={vi.fn()} />,
    )

    await screen.findByText("Nueva Venta")
    const trashButton = screen.getByRole("button", { name: "Quitar producto 1" })
    const user = userEvent.setup()
    await user.click(trashButton)
    expect(mockedToast.error).toHaveBeenCalledWith("Debe tener al menos un producto")
  })

  it("agrega una fila de producto extra", async () => {
    mockFetchSequence()
    render(
      <SaleFormDialog open sale={null} onOpenChange={vi.fn()} onSuccess={vi.fn()} />,
    )

    await screen.findByText("Nueva Venta")
    expect(screen.getAllByRole("button", { name: /Quitar producto/ })).toHaveLength(1)
    const user = userEvent.setup()
    await user.click(screen.getByRole("button", { name: /Agregar Producto/ }))
    expect(screen.getAllByRole("button", { name: /Quitar producto/ })).toHaveLength(2)
  })

  it("para un vendedor muestra la sucursal asignada y envía con su sucursal", async () => {
    mockUser = {
      id: "u2",
      firstName: "Vendedor",
      lastName: "Test",
      role: "vendedor",
      branchId: "b1",
      phone: "700",
    }
    const mocked = vi.mocked(apiFetchJson)
    mocked.mockReset()
    mocked.mockResolvedValueOnce([]) // clientes
    mocked.mockResolvedValueOnce([branch]) // sucursales
    mocked.mockResolvedValueOnce({ isOpen: true }) // caja asignada
    mocked.mockResolvedValueOnce({ data: [product], pagination: { total: 1 } }) // productos
    mocked.mockResolvedValueOnce({ isOpen: true }) // validación al enviar
    mocked.mockResolvedValueOnce({ id: "NEW-002" })

    const onSuccess = vi.fn()
    render(
      <SaleFormDialog open sale={null} onOpenChange={vi.fn()} onSuccess={onSuccess} />,
    )

    // Sin selector de sucursal: muestra la asignada (FormField oculto, solo div)
    await waitFor(() => expect(screen.getByText("Sucursal asignada")).toBeInTheDocument())
    await waitFor(() => expect(screen.getByText("Sucursal Centro")).toBeInTheDocument())

    // El campo branchId se establece en el form state via useSaleFormLogic,
    // no renderiza un input oculto para no-admins (BranchSection usa div estático)
    // Esperar a que se carguen los productos de la sucursal antes de escanear
    await new Promise((r) => setTimeout(r, 200))

    // Agregar producto por scanner (usa user.branchId)
    window.dispatchEvent(
      new CustomEvent("barcode-add-to-cart", {
        detail: {
          ficha: {
            name: "Cámara HD",
            branchProducts: [
              { branchId: "b1", id: "bp1", name: "Cámara HD", stock: 10, salePrice: 50 },
            ],
          },
        },
      }),
    )
    await waitFor(() => expect(screen.getByText("Cámara HD")).toBeInTheDocument())

    const { fireEvent } = await import("@testing-library/react")
    fireEvent.submit(document.getElementById("sale-form")!)

    await waitFor(() => expect(onSuccess).toHaveBeenCalled())
    const postCall = mocked.mock.calls.find((call) => call[0] === "/api/sales")
    expect(postCall).toBeDefined()
    const body = JSON.parse(postCall![1]!.body as string)
    expect(body.sellerUserId).toBe("u2")
    // branchId is set from user.branchId for non-admin vendors
    expect(body.branchId).toBe("b1")
    mockUser = {
      id: "u1",
      firstName: "Admin",
      lastName: "Test",
      role: "admin",
      branchId: "b1",
      phone: "70012345",
    }
  })
})
