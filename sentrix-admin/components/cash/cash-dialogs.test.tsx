import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, it, expect, vi } from "vitest"
import { CashDialogs } from "./cash-dialogs"
import type { CashRecord } from "@/lib/types"

vi.mock("@/components/cash/cash-record-form-dialog", () => ({
  CashRecordFormDialog: ({ open, record }: any) => (
    <div data-testid="form-dialog">{String(open)}:{record?.id || "null"}</div>
  ),
}))

vi.mock("@/components/cash/cash-record-details-dialog", () => ({
  CashRecordDetailsDialog: ({ open, record }: any) => (
    <div data-testid="details-dialog">{String(open)}:{record?.id || "null"}</div>
  ),
}))

vi.mock("@/components/cash/cash-close-dialog", () => ({
  CashCloseDialog: ({ open, record }: any) => (
    <div data-testid="close-dialog">{String(open)}:{record?.id || "null"}</div>
  ),
}))

vi.mock("@/components/ui/confirm-dialog", () => ({
  ConfirmDialog: ({ open, onConfirm, children, title }: any) => (
    <div data-testid="confirm-dialog">
      {String(open)}:{title}
      <button onClick={onConfirm}>Confirmar</button>
      {children}
    </div>
  ),
}))

const record = { id: "cr1", date: "2026-08-01" } as unknown as CashRecord

const baseProps = {
  formOpen: false,
  onFormOpenChange: vi.fn(),
  selectedRecord: null,
  onFormSuccess: vi.fn(),
  deleteDialogOpen: false,
  onDeleteDialogOpenChange: vi.fn(),
  onDeleteConfirm: vi.fn(),
  recordToDelete: null,
  detailsOpen: false,
  onDetailsOpenChange: vi.fn(),
  recordToView: null,
  closeDialogOpen: false,
  onCloseDialogOpenChange: vi.fn(),
  recordToClose: null,
}

describe("CashDialogs", () => {
  it("renderiza los 4 diálogos con sus estados abiertos", () => {
    render(
      <CashDialogs
        {...baseProps}
        formOpen
        detailsOpen
        closeDialogOpen
        deleteDialogOpen
        recordToDelete={record}
        recordToView={record}
        recordToClose={record}
        selectedRecord={record}
      />,
    )

    expect(screen.getByTestId("form-dialog").textContent).toBe("true:cr1")
    expect(screen.getByTestId("details-dialog").textContent).toBe("true:cr1")
    expect(screen.getByTestId("close-dialog").textContent).toBe("true:cr1")
    expect(screen.getByTestId("confirm-dialog").textContent).toContain("true")
  })

  it("muestra el id del registro a eliminar y confirma", async () => {
    const user = userEvent.setup()
    const onDeleteConfirm = vi.fn()
    render(
      <CashDialogs
        {...baseProps}
        deleteDialogOpen
        recordToDelete={record}
        onDeleteConfirm={onDeleteConfirm}
      />,
    )

    expect(screen.getByTestId("confirm-dialog").textContent).toContain("cr1")
    await user.click(screen.getByRole("button", { name: "Confirmar" }))
    expect(onDeleteConfirm).toHaveBeenCalled()
  })
})
