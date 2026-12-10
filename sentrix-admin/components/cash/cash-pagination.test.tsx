import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, it, expect, vi } from "vitest"
import { CashPagination } from "./cash-pagination"

describe("CashPagination", () => {
  it("no renderiza nada con una sola página", () => {
    const { container } = render(
      <CashPagination totalPages={1} currentPage={1} onPageChange={vi.fn()} />,
    )
    expect(container).toBeEmptyDOMElement()
  })

  it("muestra la página actual y navega a la siguiente", async () => {
    const user = userEvent.setup()
    const onPageChange = vi.fn()
    render(<CashPagination totalPages={3} currentPage={1} onPageChange={onPageChange} />)

    expect(screen.getByText("Página 1 de 3")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Anterior" })).toBeDisabled()

    await user.click(screen.getByRole("button", { name: "Siguiente" }))
    expect(onPageChange).toHaveBeenCalledWith(2)
  })

  it("navega a la anterior y deshabilita Siguiente en la última página", async () => {
    const user = userEvent.setup()
    const onPageChange = vi.fn()
    render(<CashPagination totalPages={3} currentPage={3} onPageChange={onPageChange} />)

    expect(screen.getByRole("button", { name: "Siguiente" })).toBeDisabled()
    await user.click(screen.getByRole("button", { name: "Anterior" }))
    expect(onPageChange).toHaveBeenCalledWith(2)
  })

  it("no sale del rango en la primera página", async () => {
    const user = userEvent.setup()
    const onPageChange = vi.fn()
    render(<CashPagination totalPages={3} currentPage={1} onPageChange={onPageChange} />)

    const prev = screen.getByRole("button", { name: "Anterior" })
    expect(prev).toBeDisabled()
    await user.click(prev).catch(() => {})
    expect(onPageChange).not.toHaveBeenCalled()
  })
})
