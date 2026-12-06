import { describe, expect, it } from "vitest"
import {
  assertValidExpenseInput,
  parseExpenseAmount,
} from "./expense"

describe("expense domain", () => {
  it("validates required expense fields", () => {
    expect(() =>
      assertValidExpenseInput({
        date: "2026-04-24",
        description: "Taxi",
        amount: 10,
        category: "transporte",
        responsibleUserId: "user-1",
        branchId: "branch-1",
      }),
    ).not.toThrow()
  })

  it("requires branch", () => {
    expect(() =>
      assertValidExpenseInput({
        date: "2026-04-24",
        description: "Taxi",
        amount: 10,
        category: "transporte",
        responsibleUserId: "user-1",
        branchId: null,
      }),
    ).toThrow("La sucursal es requerida")
  })

  it("parses positive amount", () => {
    expect(parseExpenseAmount("10.5")).toBe(10.5)
    expect(() => parseExpenseAmount("bad")).toThrow("El monto debe ser mayor a 0")
  })
})
