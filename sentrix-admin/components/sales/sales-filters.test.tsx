import { fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { useState } from "react"
import { describe, it, expect, vi } from "vitest"
import { SalesFilters } from "./sales-filters"

// El contenido de filtros se renderiza dos veces (versión móvil y desktop) y
// los ids de los triggers están duplicados (rompe la asociación label→select),
// así que seleccionamos los combobox por posición dentro de la primera copia:
// [0]=Estado, [1]=Método, [2]=Fecha, [3]=Sucursal, [4]=Registros.
function combobox(index: number) {
  return screen.getAllByRole("combobox")[index]
}
function baseProps(overrides: Record<string, any> = {}) {
  return {
    search: "",
    onSearchChange: vi.fn(),
    statusFilter: "all",
    onStatusFilterChange: vi.fn(),
    paymentMethodFilter: "all",
    onPaymentMethodFilterChange: vi.fn(),
    dateFilter: "all",
    onDateFilterChange: vi.fn(),
    startDate: "",
    onStartDateChange: vi.fn(),
    endDate: "",
    onEndDateChange: vi.fn(),
    branchFilter: "all",
    onBranchFilterChange: vi.fn(),
    itemsPerPage: 10,
    onItemsPerPageChange: vi.fn(),
    branches: [
      { id: "b1", name: "Sucursal Centro" },
      { id: "b2", name: "Sucursal Norte" },
    ],
    ...overrides,
  }
}

function ControlledSearch({ onChange }: { onChange: (value: string) => void }) {
  const [search, setSearch] = useState("")
  const props = baseProps({
    search,
    onSearchChange: (value: string) => {
      setSearch(value)
      onChange(value)
    },
  })
  return <SalesFilters {...props} />
}

describe("SalesFilters", () => {
  it("propaga los cambios de búsqueda", async () => {
    const user = userEvent.setup()
    const onSearchChange = vi.fn()
    render(<ControlledSearch onChange={onSearchChange} />)

    const inputs = screen.getAllByLabelText("Buscar:")
    await user.type(inputs[0], "ANA")
    expect(onSearchChange).toHaveBeenLastCalledWith("ANA")
  })

  it("limpia la búsqueda con el botón de limpiar", async () => {
    const user = userEvent.setup()
    const props = baseProps({ search: "ANA" })
    render(<SalesFilters {...props} />)

    const clearButtons = screen.getAllByRole("button", { name: "Limpiar búsqueda" })
    await user.click(clearButtons[0])
    expect(props.onSearchChange).toHaveBeenCalledWith("")
  })

  it("filtra por estado", async () => {
    const user = userEvent.setup()
    const props = baseProps()
    render(<SalesFilters {...props} />)

    await user.click(combobox(0))
    await user.click(await screen.findByRole("option", { name: "Pendientes" }))
    expect(props.onStatusFilterChange).toHaveBeenCalledWith("pendiente")
  })

  it("filtra por método de pago", async () => {
    const user = userEvent.setup()
    const props = baseProps()
    render(<SalesFilters {...props} />)

    await user.click(combobox(1))
    await user.click(await screen.findByRole("option", { name: "Efectivo" }))
    expect(props.onPaymentMethodFilterChange).toHaveBeenCalledWith("efectivo")
  })

  it("avisa al elegir fecha personalizada", async () => {
    const user = userEvent.setup()
    const props = baseProps()
    render(<SalesFilters {...props} />)

    await user.click(combobox(2))
    await user.click(await screen.findByRole("option", { name: "Personalizado" }))
    expect(props.onDateFilterChange).toHaveBeenCalledWith("custom")
  })

  it("permite filtrar por el mes anterior", async () => {
    const user = userEvent.setup()
    const props = baseProps()
    render(<SalesFilters {...props} />)

    await user.click(combobox(2))
    await user.click(await screen.findByRole("option", { name: "Mes anterior" }))
    expect(props.onDateFilterChange).toHaveBeenCalledWith("previous-month")
  })

  it("muestra el rango de fechas cuando dateFilter es custom", () => {
    const props = baseProps({ dateFilter: "custom" })
    render(<SalesFilters {...props} />)

    // Aparecen los inputs de fecha (en ambas copias móvil/desktop)
    const desdeInputs = screen.getAllByLabelText("Desde:")
    expect(desdeInputs.length).toBeGreaterThan(0)
    fireEvent.change(desdeInputs[0], { target: { value: "2026-08-01" } })
    expect(props.onStartDateChange).toHaveBeenCalledWith("2026-08-01")

    fireEvent.change(screen.getAllByLabelText("Hasta:")[0], { target: { value: "2026-08-31" } })
    expect(props.onEndDateChange).toHaveBeenCalledWith("2026-08-31")
  })

  it("filtra por sucursal", async () => {
    const user = userEvent.setup()
    const props = baseProps()
    render(<SalesFilters {...props} />)

    await user.click(combobox(3))
    await user.click(await screen.findByRole("option", { name: "Sucursal Norte" }))
    expect(props.onBranchFilterChange).toHaveBeenCalledWith("b2")
  })

  it("cambia la cantidad de registros por página", async () => {
    const user = userEvent.setup()
    const props = baseProps()
    render(<SalesFilters {...props} />)

    await user.click(combobox(4))
    await user.click(await screen.findByRole("option", { name: "25 por página" }))
    expect(props.onItemsPerPageChange).toHaveBeenCalledWith(25)
  })
})
