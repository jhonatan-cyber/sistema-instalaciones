import { render, screen, fireEvent } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import { RefreshIndicator } from "./refresh-indicator"

describe("RefreshIndicator", () => {
  it("renderiza el botón Actualizar y llama onRefresh al hacer click", () => {
    const onRefresh = vi.fn()
    render(<RefreshIndicator isRefreshing={false} onRefresh={onRefresh} />)

    const button = screen.getByRole("button", { name: "Actualizar" })
    expect(button).not.toBeDisabled()
    fireEvent.click(button)
    expect(onRefresh).toHaveBeenCalledTimes(1)
  })

  it("deshabilita el botón con spinner y texto Actualizando... mientras refresca", () => {
    render(<RefreshIndicator isRefreshing onRefresh={() => {}} />)

    const button = screen.getByRole("button", { name: "Actualizando..." })
    expect(button).toBeDisabled()
    expect(button.querySelector("svg.animate-spin")).toBeTruthy()
  })

  it("muestra la hora de última actualización solo cuando lastUpdated existe", () => {
    vi.useFakeTimers()
    try {
      vi.setSystemTime(new Date(2026, 7, 11, 13, 45))
      const { rerender } = render(
        <RefreshIndicator
          isRefreshing={false}
          onRefresh={() => {}}
          lastUpdated={new Date()}
        />,
      )
      expect(
        screen.getByText(/Última actualización: \d{1,2}:\d{2}/),
      ).toBeInTheDocument()

      rerender(<RefreshIndicator isRefreshing={false} onRefresh={() => {}} />)
      expect(screen.queryByText(/Última actualización:/)).not.toBeInTheDocument()
    } finally {
      vi.useRealTimers()
    }
  })

  it("aplica className al contenedor", () => {
    const { container } = render(
      <RefreshIndicator
        isRefreshing={false}
        onRefresh={() => {}}
        className="justify-end"
      />,
    )
    expect(container.firstChild).toHaveClass("justify-end")
  })
})
