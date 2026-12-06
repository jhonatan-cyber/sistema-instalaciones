import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, it, expect, vi } from "vitest"
import { CashHeader } from "./cash-header"

describe("CashHeader", () => {
  it("muestra el título y el botón cuando canCreate es true", async () => {
    const user = userEvent.setup()
    const onCreateNew = vi.fn()
    render(<CashHeader onCreateNew={onCreateNew} canCreate />)

    expect(screen.getByRole("heading", { name: "Caja" })).toBeInTheDocument()
    expect(screen.getByText("Gestiona los movimientos de caja")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: /Nuevo Caja/ }))
    expect(onCreateNew).toHaveBeenCalled()
  })

  it("oculta el botón cuando canCreate es false", () => {
    render(<CashHeader onCreateNew={vi.fn()} canCreate={false} />)
    expect(screen.queryByRole("button", { name: /Nuevo Caja/ })).not.toBeInTheDocument()
  })
})
