import { screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, it, expect } from "vitest"
import { BranchSection } from "./BranchSection"
import { renderWithSaleForm } from "./sale-form-test-utils"

const branches = [
  { id: "b1", name: "Sucursal Centro", active: true },
  { id: "b2", name: "Sucursal Norte", active: false },
  { id: "b3", name: "Sucursal Sur", active: true },
]

describe("BranchSection", () => {
  it("muestra solo sucursales activas con caja abierta en el select para admin", async () => {
    const user = userEvent.setup()
    const { getForm } = renderWithSaleForm(<BranchSection />, {
      defaultValues: { branchId: "", phone: "" },
      context: {
        branches,
        openCashBranchIds: ["b1", "b3"],
        isAdmin: true,
        isManualClient: false,
      },
    })

    expect(screen.getByText("Origen y Contacto")).toBeInTheDocument()
    await user.click(screen.getByRole("combobox"))

    await waitFor(() =>
      expect(screen.getByRole("option", { name: "Sucursal Centro" })).toBeInTheDocument(),
    )
    // Sucursal Norte está inactiva -> no aparece
    expect(screen.queryByRole("option", { name: "Sucursal Norte" })).not.toBeInTheDocument()

    await user.click(screen.getByRole("option", { name: "Sucursal Centro" }))
    expect(getForm().getValues("branchId")).toBe("b1")
  })

  it("muestra la sucursal asignada para un usuario no admin", () => {
    renderWithSaleForm(<BranchSection />, {
      context: {
        branches,
        openCashBranchIds: [],
        isAdmin: false,
        isManualClient: false,
        user: { branchId: "b3" },
      },
    })

    expect(screen.getByText("Sucursal asignada")).toBeInTheDocument()
    expect(screen.getByText("Sucursal Sur")).toBeInTheDocument()
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument()
  })

  it("no muestra nada cuando el usuario no admin no tiene sucursal asignada", () => {
    renderWithSaleForm(<BranchSection />, {
      context: {
        branches,
        openCashBranchIds: [],
        isAdmin: false,
        isManualClient: false,
        user: { branchId: "none" },
      },
    })

    expect(screen.queryByText("Sucursal asignada")).not.toBeInTheDocument()
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument()
  })

  it("oculta el campo de teléfono cuando el cliente es manual", () => {
    renderWithSaleForm(<BranchSection />, {
      context: {
        branches,
        openCashBranchIds: ["b1"],
        isAdmin: true,
        isManualClient: true,
      },
    })

    expect(screen.queryByLabelText("Teléfono de contacto")).not.toBeInTheDocument()
  })

  it("muestra el campo de teléfono cuando el cliente no es manual", () => {
    renderWithSaleForm(<BranchSection />, {
      context: {
        branches,
        openCashBranchIds: ["b1"],
        isAdmin: true,
        isManualClient: false,
      },
    })

    expect(screen.getByLabelText("Teléfono de contacto")).toBeInTheDocument()
  })
})
