import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { format } from "date-fns"
import { es } from "date-fns/locale"
import { useState } from "react"
import { describe, it, expect, vi } from "vitest"
import { CashFilters } from "./cash-filters"

function baseProps(overrides: Record<string, any> = {}) {
  return {
    search: "",
    onSearchChange: vi.fn(),
    selectedDates: [],
    onDatesChange: vi.fn(),
    itemsPerPage: 10,
    onItemsPerPageChange: vi.fn(),
    branchFilter: "all",
    onBranchFilterChange: vi.fn(),
    monthFilter: "all",
    onMonthFilterChange: vi.fn(),
    branches: [
      { id: "b1", name: "Sucursal Centro" },
      { id: "b2", name: "Sucursal Norte" },
    ],
    ...overrides,
  }
}

// El input de búsqueda es controlado; este wrapper mantiene el estado real para
// que el tipeo se acumule carácter a carácter.
function ControlledSearch({ onChange }: { onChange: (value: string) => void }) {
  const [search, setSearch] = useState("")
  const props = baseProps({
    search,
    onSearchChange: (value: string) => {
      setSearch(value)
      onChange(value)
    },
  })
  return <CashFilters {...props} />
}

describe("CashFilters", () => {
  it("propaga los cambios de búsqueda", async () => {
    const user = userEvent.setup()
    const onSearchChange = vi.fn()
    render(<ControlledSearch onChange={onSearchChange} />)

    await user.type(screen.getByLabelText("Buscar:"), "CAJA")
    expect(onSearchChange).toHaveBeenLastCalledWith("CAJA")
  })

  it("limpia la búsqueda con el botón de limpiar", async () => {
    const user = userEvent.setup()
    const props = baseProps({ search: "CAJA" })
    render(<CashFilters {...props} />)

    await user.click(screen.getByRole("button", { name: "Limpiar búsqueda" }))
    expect(props.onSearchChange).toHaveBeenCalledWith("")
  })

  it("abre el calendario y selecciona una fecha", async () => {
    const user = userEvent.setup()
    const props = baseProps()
    render(<CashFilters {...props} />)

    await user.click(screen.getByRole("button", { name: /Seleccionar fechas/ }))
    await user.click(await screen.findByRole("button", { name: "15" }))

    expect(props.onDatesChange).toHaveBeenCalled()
    const arg = props.onDatesChange.mock.calls[0][0] as Date[]
    expect(arg).toHaveLength(1)
    expect(arg[0].getDate()).toBe(15)
  })

  it("filtra por mes", async () => {
    const user = userEvent.setup()
    const props = baseProps()
    render(<CashFilters {...props} />)

    // "Todos" ya está seleccionado (monthFilter="all"), así que elegimos el mes anterior
    const prev = new Date(new Date().getFullYear(), new Date().getMonth() - 1, 1)
    const prevValue = `${prev.getFullYear()}-${String(prev.getMonth() + 1).padStart(2, "0")}`
    const prevLabel = format(prev, "MMMM yyyy", { locale: es })

    await user.click(screen.getByRole("combobox", { name: "Mes:" }))
    await user.click(await screen.findByRole("option", { name: prevLabel }))
    expect(props.onMonthFilterChange).toHaveBeenCalledWith(prevValue)
  })

  it("filtra por sucursal", async () => {
    const user = userEvent.setup()
    const props = baseProps()
    render(<CashFilters {...props} />)

    await user.click(screen.getByRole("combobox", { name: "Sucursal:" }))
    await user.click(await screen.findByRole("option", { name: "Sucursal Norte" }))
    expect(props.onBranchFilterChange).toHaveBeenCalledWith("b2")
  })

  it("cambia la cantidad de registros por página", async () => {
    const user = userEvent.setup()
    const props = baseProps()
    render(<CashFilters {...props} />)

    await user.click(screen.getByRole("combobox", { name: "Registros:" }))
    await user.click(await screen.findByRole("option", { name: "50 por página" }))
    expect(props.onItemsPerPageChange).toHaveBeenCalledWith(50)
  })
})
