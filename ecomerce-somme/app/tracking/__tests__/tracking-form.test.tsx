import { beforeEach, describe, expect, it, vi } from "vitest"
import { fireEvent, render, screen } from "@testing-library/react"
import { TrackingForm } from "@/app/tracking/tracking-form"

const push = vi.fn()

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
}))

describe("TrackingForm", () => {
  beforeEach(() => {
    push.mockClear()
  })

  it("consults the order with the public code as entered", () => {
    render(<TrackingForm />)

    fireEvent.change(screen.getByPlaceholderText(/Ej:/), { target: { value: "  ABC12345 " } })
    fireEvent.click(screen.getByRole("button", { name: /Consultar pedido/ }))

    expect(push).toHaveBeenCalledWith("/order-confirmation/ABC12345")
  })

  it("accepts a full UUID without transforming it", () => {
    const id = "11111111-1111-4111-8111-111111111111"
    render(<TrackingForm />)

    fireEvent.change(screen.getByPlaceholderText(/Ej:/), { target: { value: id } })
    fireEvent.click(screen.getByRole("button", { name: /Consultar pedido/ }))

    expect(push).toHaveBeenCalledWith(`/order-confirmation/${id}`)
  })
})