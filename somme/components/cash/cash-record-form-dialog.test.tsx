import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { CashRecordFormDialog } from "./cash-record-form-dialog"
import { apiFetchJson } from "@/lib/api-config"
import type { CashRecord } from "@/lib/types"

const mockUser = { id: "u1", firstName: "Admin", lastName: "Test", role: "admin" }

vi.mock("@/lib/api-config", () => ({
  apiFetchJson: vi.fn(),
}))

vi.mock("@/lib/auth-context", () => ({
  useAuth: () => ({ user: mockUser }),
}))

const branches = [
  { id: "b1", name: "Sucursal Centro", active: true },
  { id: "b2", name: "Sucursal Norte", active: true },
]

const editRecord = {
  id: "cr1",
  date: "2026-08-01",
  openingBalance: 100,
  cashIncome: 0,
  cashExpenses: 0,
  closingBalance: 100,
  userId: "u1",
  branchId: "b1",
  notes: "Nota previa",
  status: "open",
} as unknown as CashRecord

function renderDialog(record: CashRecord | null = null, cashRecords: CashRecord[] = []) {
  const onOpenChange = vi.fn()
  const onSuccess = vi.fn()
  const utils = render(
    <CashRecordFormDialog
      open
      onOpenChange={onOpenChange}
      record={record}
      onSuccess={onSuccess}
      cashRecords={cashRecords}
    />,
  )
  return { onOpenChange, onSuccess, ...utils }
}

describe("CashRecordFormDialog", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(apiFetchJson).mockResolvedValue(branches)
  })

  it("muestra el modo nueva apertura", async () => {
    renderDialog()

    await waitFor(() => expect(screen.getByText("Nueva Apertura de Caja")).toBeInTheDocument())
    expect(screen.getByText("Registra la apertura de caja del día")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Registrar" })).toBeInTheDocument()
    expect(screen.getByLabelText("Saldo Inicial *")).toBeInTheDocument()
    // Responsable leído desde useAuth
    expect(screen.getByDisplayValue("Admin Test")).toBeInTheDocument()
  })

  it("solo ofrece sucursales sin caja abierta", async () => {
    const user = userEvent.setup()
    const openCashRecord = { id: "cr0", status: "open", branchId: "b1" } as unknown as CashRecord
    renderDialog(null, [openCashRecord])

    await screen.findByText("Nueva Apertura de Caja")
    await user.click(screen.getByRole("combobox", { name: "Sucursal *" }))

    await waitFor(() =>
      expect(screen.getByRole("option", { name: "Sucursal Norte" })).toBeInTheDocument(),
    )
    expect(screen.queryByRole("option", { name: "Sucursal Centro" })).not.toBeInTheDocument()
  })

  it("avisa cuando todas las sucursales tienen caja abierta", async () => {
    const user = userEvent.setup()
    const openCashRecord = { id: "cr0", status: "open", branchId: "b1" } as unknown as CashRecord
    const openCashRecord2 = { id: "cr1", status: "open", branchId: "b2" } as unknown as CashRecord
    renderDialog(null, [openCashRecord, openCashRecord2])

    expect(
      await screen.findByText("Todas las sucursales ya tienen una caja abierta hoy"),
    ).toBeInTheDocument()
    await user.click(screen.getByRole("combobox", { name: "Sucursal *" }))
    await waitFor(() =>
      expect(screen.getByRole("option", { name: "No hay sucursales disponibles" })).toBeInTheDocument(),
    )
  })

  it("registra la apertura con el saldo inicial", async () => {
    const user = userEvent.setup()
    vi.mocked(apiFetchJson).mockResolvedValueOnce(branches).mockResolvedValueOnce({})
    const { onSuccess, onOpenChange } = renderDialog()

    // branchId es requerido por el schema, así que seleccionamos sucursal primero
    await user.click(await screen.findByRole("combobox", { name: "Sucursal *" }))
    await user.click(await screen.findByRole("option", { name: "Sucursal Centro" }))
    await user.type(screen.getByLabelText("Saldo Inicial *"), "100")
    fireEvent.submit(document.getElementById("cash-record-form")!)

    await waitFor(() => expect(onSuccess).toHaveBeenCalled())
    expect(onOpenChange).toHaveBeenCalledWith(false)
    const postCall = vi.mocked(apiFetchJson).mock.calls.find((call) => call[0] === "/api/cash-records")
    expect(postCall).toBeDefined()
    const body = JSON.parse(postCall![1]!.body as string)
    expect(body.openingBalance).toBe(100)
    expect(body.status).toBe("open")
    expect(body.userId).toBe("u1")
    expect(body.branchId).toBe("b1")
  })

  it("muestra el modo edición con los datos del registro", async () => {
    renderDialog(editRecord)

    await waitFor(() => expect(screen.getByText("Editar Apertura de Caja")).toBeInTheDocument())
    expect(screen.getByRole("button", { name: "Actualizar" })).toBeInTheDocument()
    expect(screen.getByLabelText("Saldo Inicial *")).toHaveValue(100)
  })
})
