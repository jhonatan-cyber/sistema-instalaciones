import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { ReactNode, useState } from "react"
import { FormProvider, useForm, UseFormReturn } from "react-hook-form"
import { describe, it, expect, vi } from "vitest"
import { ClientSection } from "./ClientSection"
import { SaleFormProvider } from "../use-sale-form-context"
import { createSaleFormContext, renderWithSaleForm } from "./sale-form-test-utils"

const clients = [
  { id: "c1", firstName: "Ana", lastName: "Gómez", ci: "1234567", phone: "70000000", active: true },
  { id: "c2", firstName: "Luis", lastName: "Pérez", ci: "7654321", phone: "71111111", active: true },
  { id: "c3", firstName: "Inactivo", lastName: "User", ci: "999", phone: "0", active: false },
]

// El popover está controlado por `clientOpen` en el contexto; este wrapper lo
// maneja con estado real para poder abrirlo en los tests.
function renderWithClientState(context: Record<string, any> = {}) {
  let formRef: UseFormReturn<any> | null = null

  function Wrapper({ children }: { children: ReactNode }) {
    const form = useForm({ defaultValues: { clientId: "" } })
    formRef = form
    const [clientOpen, setClientOpen] = useState(false)
    const value = { ...createSaleFormContext(context), form, clientOpen, setClientOpen }
    return (
      <FormProvider {...form}>
        <SaleFormProvider value={value as any}>{children}</SaleFormProvider>
      </FormProvider>
    )
  }

  const result = render(
    <Wrapper>
      <ClientSection />
    </Wrapper>,
  )
  return { ...result, getForm: () => formRef! }
}

describe("ClientSection", () => {
  it("muestra el buscador de cliente con popover y solo clientes activos", async () => {
    const user = userEvent.setup()
    renderWithClientState({ clients })

    expect(screen.getByText("Cliente")).toBeInTheDocument()
    await user.click(screen.getByRole("combobox"))

    await waitFor(() =>
      expect(screen.getByRole("option", { name: /Ana Gómez/ })).toBeInTheDocument(),
    )
    expect(screen.getByRole("option", { name: /Luis Pérez/ })).toBeInTheDocument()
    // Cliente inactivo no se lista
    expect(screen.queryByRole("option", { name: /Inactivo User/ })).not.toBeInTheDocument()
  })

  it("selecciona un cliente y llama a handleClientSelect", async () => {
    const user = userEvent.setup()
    const handleClientSelect = vi.fn()
    const { getForm } = renderWithClientState({ clients, handleClientSelect })

    await user.click(screen.getByRole("combobox"))
    const option = await screen.findByRole("option", { name: /Ana Gómez/ })
    await user.click(option)

    expect(handleClientSelect).toHaveBeenCalledWith(clients[0])
    expect(getForm().getValues("clientId")).toBe("")
  })

  it("muestra los campos manuales cuando isManualClient es true y capitaliza el nombre", () => {
    const { getForm } = renderWithSaleForm(<ClientSection />, {
      defaultValues: { clientName: "", clientCi: "", clientPhone: "", clientAddress: "", phone: "" },
      context: { clients, isManualClient: true },
    })

    expect(screen.getByLabelText("Nombre Completo")).toBeInTheDocument()
    expect(screen.getByLabelText("CI / NIT")).toBeInTheDocument()
    expect(screen.getByLabelText("Teléfono")).toBeInTheDocument()
    expect(screen.getByLabelText("Dirección")).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText("Nombre Completo"), {
      target: { value: "maria fernanda lozano" },
    })
    expect(getForm().getValues("clientName")).toBe("Maria Fernanda Lozano")

    // El teléfono manual también se sincroniza al campo phone de la venta
    fireEvent.change(screen.getByLabelText("Teléfono"), { target: { value: "70012345" } })
    expect(getForm().getValues("clientPhone")).toBe("70012345")
    expect(getForm().getValues("phone")).toBe("70012345")
  })

  it("activa el modo manual desde el switch", async () => {
    const user = userEvent.setup()
    const setIsManualClient = vi.fn()
    const { getForm } = renderWithSaleForm(<ClientSection />, {
      defaultValues: { isManualClient: false, clientId: "c1" },
      context: { clients, isManualClient: false, setIsManualClient },
    })

    await user.click(screen.getByRole("switch"))
    expect(setIsManualClient).toHaveBeenCalledWith(true)
    expect(getForm().getValues("isManualClient")).toBe(true)
    // Al pasar a manual se limpia el clientId
    expect(getForm().getValues("clientId")).toBe("")
  })
})
