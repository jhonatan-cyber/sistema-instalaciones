import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, it, expect, vi } from "vitest"
import { SummarySection } from "./SummarySection"
import { PaymentMethodsField } from "./PaymentMethodsField"
import { renderWithSaleForm } from "./sale-form-test-utils"

describe("SummarySection", () => {
  it("separa el pago del panel flotante de totales", () => {
    renderWithSaleForm(<SummarySection section="payment" />, {
      defaultValues: { payments: [], discount: 0, iva: 0 },
      context: { subtotal: 100, tax: 0, total: 100 },
    })
    expect(screen.getByText("Métodos de Pago")).toBeInTheDocument()
    expect(screen.queryByLabelText("Total a pagar")).not.toBeInTheDocument()
  })

  it("el panel de totales no repite los campos de pago", () => {
    renderWithSaleForm(<SummarySection section="total" />, {
      defaultValues: { payments: [], discount: 0, iva: 0 },
      context: { subtotal: 100, tax: 0, total: 100 },
    })
    expect(screen.getByLabelText("Total a pagar")).toHaveTextContent("Bs 100")
    expect(screen.queryByRole("checkbox", { name: "Efectivo" })).not.toBeInTheDocument()
    expect(screen.queryByPlaceholderText("Agrega una observación para esta venta")).not.toBeInTheDocument()
  })

  it("muestra el resumen con subtotal, impuestos y total", () => {
    renderWithSaleForm(<SummarySection />, {
      defaultValues: { paymentMethod: "efectivo", discount: 0, iva: 0 },
      context: { subtotal: 100, tax: 16, total: 116 },
    })

    expect(screen.getByText("Resumen y Pago")).toBeInTheDocument()
    expect(screen.getByText("Bs 100")).toBeInTheDocument() // Subtotal
    expect(screen.getByText("Bs 16")).toBeInTheDocument() // Impuestos (IVA)
    expect(screen.getByLabelText("Total a pagar")).toHaveTextContent("Bs 116")
  })

  it("por defecto asigna el total a efectivo", async () => {
    const { getForm } = renderWithSaleForm(<SummarySection />, {
      defaultValues: { payments: [{ method: "efectivo", amount: 0 }], discount: 0, iva: 0 },
      context: { subtotal: 100, tax: 16, total: 116 },
    })

    await waitFor(() =>
      expect(getForm().getValues("payments")).toEqual([
        { method: "efectivo", amount: 116 },
      ]),
    )
    expect(screen.getByText("Completo")).toBeInTheDocument()
  })

  it("traslada el total al nuevo método cuando se cambia el método de pago", async () => {
    const user = userEvent.setup()
    const { getForm } = renderWithSaleForm(<SummarySection />, {
      defaultValues: { payments: [{ method: "efectivo", amount: 116 }], discount: 0, iva: 0 },
      context: { subtotal: 100, tax: 16, total: 116 },
    })

    await user.click(screen.getByRole("checkbox", { name: "Transferencia" }))

    expect(getForm().getValues("payments")).toEqual([
      { method: "transferencia", amount: 116 },
    ])
  })

  it("actualiza el monto del pago cuando cambia el total por un descuento", async () => {
    const onChange = vi.fn()
    const { rerender } = render(
      <PaymentMethodsField
        value={[{ method: "efectivo", amount: 116 }]}
        onChange={onChange}
        total={116}
      />,
    )

    rerender(
      <PaymentMethodsField
        value={[{ method: "efectivo", amount: 116 }]}
        onChange={onChange}
        total={106}
      />,
    )

    await waitFor(() =>
      expect(onChange).toHaveBeenCalledWith([
        { method: "efectivo", amount: 106 },
      ]),
    )
  })

  it("permite dividir el pago en varios métodos con sus montos", async () => {
    const user = userEvent.setup()
    const { getForm } = renderWithSaleForm(<SummarySection />, {
      defaultValues: { payments: [{ method: "efectivo", amount: 116 }], discount: 0, iva: 0 },
      context: { subtotal: 100, tax: 16, total: 116 },
    })

    // Bajar el efectivo a 50
    fireEvent.change(screen.getByTestId("payment-amount-efectivo"), {
      target: { value: "50" },
    })
    // Marcar QR: recibe el saldo restante (66)
    await user.click(screen.getByRole("checkbox", { name: "QR" }))

    expect(getForm().getValues("payments")).toEqual([
      { method: "efectivo", amount: 50 },
      { method: "qr", amount: 66 },
    ])
    expect(screen.getByText("Completo")).toBeInTheDocument()
  })

  it("avisa cuando falta saldo por asignar", async () => {
    const user = userEvent.setup()
    renderWithSaleForm(<SummarySection />, {
      defaultValues: { payments: [{ method: "efectivo", amount: 116 }], discount: 0, iva: 0 },
      context: { subtotal: 100, tax: 16, total: 116 },
    })

    fireEvent.change(screen.getByTestId("payment-amount-efectivo"), {
      target: { value: "80" },
    })
    await user.click(screen.getByRole("checkbox", { name: "QR" }))
    fireEvent.change(screen.getByTestId("payment-amount-qr"), {
      target: { value: "20" },
    })

    expect(screen.getByText(/Faltan Bs\s*16/)).toBeInTheDocument()
  })

  it("no permite desmarcar el último método activo", async () => {
    const user = userEvent.setup()
    const { getForm } = renderWithSaleForm(<SummarySection />, {
      defaultValues: { payments: [{ method: "efectivo", amount: 116 }], discount: 0, iva: 0 },
      context: { subtotal: 100, tax: 16, total: 116 },
    })

    await user.click(screen.getByRole("checkbox", { name: "Efectivo" }))
    expect(getForm().getValues("payments")).toEqual([
      { method: "efectivo", amount: 116 },
    ])
  })

  it("actualiza descuento e IVA y refleja el descuento en el resumen", () => {
    const { getForm } = renderWithSaleForm(<SummarySection />, {
      defaultValues: { paymentMethod: "efectivo", discount: 0, iva: 0 },
      context: { subtotal: 100, tax: 16, total: 116 },
    })

    fireEvent.change(screen.getByLabelText("Descuento ($)"), { target: { value: "10" } })
    expect(getForm().getValues("discount")).toBe(10)
    expect(screen.getByText("-Bs 10")).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText("IVA (%)"), { target: { value: "16" } })
    expect(getForm().getValues("iva")).toBe(16)
  })
})
