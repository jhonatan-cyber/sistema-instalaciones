import { describe, expect, it } from "vitest"
import { CashDomainError } from "./errors"
import { assertOpenCashRecordExists } from "./open-cash-record"

describe("assertOpenCashRecordExists", () => {
  it("returns the open cash record when present", () => {
    expect(assertOpenCashRecordExists({ id: "cash-1" }, "branch-1")).toEqual({
      id: "cash-1",
    })
  })

  it("throws a branch-specific error when branch cash is missing", () => {
    expect(() => assertOpenCashRecordExists(null, "branch-1")).toThrow(CashDomainError)
    expect(() => assertOpenCashRecordExists(null, "branch-1")).toThrow(
      "No se puede realizar la venta. No hay una caja abierta para esta sucursal.",
    )
  })

  it("throws a global error when no branch is selected", () => {
    expect(() => assertOpenCashRecordExists(null, null)).toThrow(
      "No se puede realizar la venta. No hay ninguna caja abierta en el sistema.",
    )
  })
})
