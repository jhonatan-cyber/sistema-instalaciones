import { describe, it, expect } from "vitest"
import { applySaleToCredit, applyPaymentToCredit } from "./client-credit"
import type { ClientCredit } from "./client-credit"

function credit(creditBalance = 0, creditLimit = 1000): ClientCredit {
  return { creditBalance, creditLimit }
}

describe("applySaleToCredit", () => {
  it("increases the balance while staying within the credit limit", () => {
    expect(applySaleToCredit(credit(500), 300)).toBe(800)
  })

  it("rejects a sale that exceeds the credit limit", () => {
    expect(() => applySaleToCredit(credit(800), 300)).toThrow("La venta excede el límite de crédito del cliente")
  })
})

describe("applyPaymentToCredit", () => {
  it("decreases balance by payment amount", () => {
    expect(applyPaymentToCredit(credit(500), 200)).toBe(300)
  })

  it("does not go below zero", () => {
    expect(applyPaymentToCredit(credit(100), 500)).toBe(0)
  })
})
