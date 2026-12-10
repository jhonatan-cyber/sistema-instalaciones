import { describe, expect, it } from "vitest"
import {
  assertValidSalePayments,
  normalizeSalePayments,
  summarizePaymentMethod,
} from "./payments"
import { SalesDomainError } from "./errors"

describe("summarizePaymentMethod", () => {
  it("devuelve el método único cuando hay un solo pago", () => {
    expect(summarizePaymentMethod([{ method: "qr", amount: 100 }])).toBe("qr")
  })

  it("devuelve mixto cuando hay varios métodos", () => {
    expect(
      summarizePaymentMethod([
        { method: "efectivo", amount: 50 },
        { method: "qr", amount: 50 },
      ]),
    ).toBe("mixto")
  })

  it("devuelve efectivo cuando no hay pagos", () => {
    expect(summarizePaymentMethod([])).toBe("efectivo")
  })
})

describe("assertValidSalePayments", () => {
  it("acepta y normaliza pagos divididos que cubren el total", () => {
    const result = assertValidSalePayments(
      [
        { method: "Efectivo", amount: 50 },
        { method: "QR", amount: 50 },
      ],
      100,
    )
    expect(result).toEqual([
      { method: "efectivo", amount: 50 },
      { method: "qr", amount: 50 },
    ])
  })

  it("acepta pagos con tolerancia de centavos", () => {
    expect(() =>
      assertValidSalePayments(
        [{ method: "efectivo", amount: 99.99 }],
        100,
      ),
    ).not.toThrow()
  })

  it("rechaza una lista vacía", () => {
    expect(() => assertValidSalePayments([], 100)).toThrow(SalesDomainError)
    expect(() => assertValidSalePayments([], 100)).toThrow(/al menos un método/)
  })

  it("rechaza métodos inválidos", () => {
    expect(() =>
      assertValidSalePayments([{ method: "bitcoin", amount: 100 }], 100),
    ).toThrow(/inválido/)
  })

  it("rechaza montos no positivos", () => {
    expect(() =>
      assertValidSalePayments([{ method: "efectivo", amount: 0 }], 100),
    ).toThrow(/mayor a 0/)
  })

  it("rechaza métodos repetidos", () => {
    expect(() =>
      assertValidSalePayments(
        [
          { method: "efectivo", amount: 60 },
          { method: "efectivo", amount: 40 },
        ],
        100,
      ),
    ).toThrow(/repetido/)
  })

  it("rechaza cuando la suma no cubre el total", () => {
    expect(() =>
      assertValidSalePayments([{ method: "efectivo", amount: 80 }], 100),
    ).toThrow(/no coincide/)
  })

  it("rechaza cuando la suma supera el total", () => {
    expect(() =>
      assertValidSalePayments(
        [
          { method: "efectivo", amount: 80 },
          { method: "qr", amount: 40 },
        ],
        100,
      ),
    ).toThrow(/no coincide/)
  })
})

describe("normalizeSalePayments", () => {
  it("normaliza los métodos y montos", () => {
    expect(
      normalizeSalePayments(
        [
          { method: " TRANSFERENCIA ", amount: 25 },
          { method: "tarjeta", amount: 75 },
        ],
        100,
      ),
    ).toEqual([
      { method: "transferencia", amount: 25 },
      { method: "tarjeta", amount: 75 },
    ])
  })

  it("construye un pago único legacy cuando no hay pagos", () => {
    expect(normalizeSalePayments(null, 100, "efectivo")).toEqual([
      { method: "efectivo", amount: 100 },
    ])
    expect(normalizeSalePayments(undefined, 80, "qr")).toEqual([
      { method: "qr", amount: 80 },
    ])
  })

  it("respeta la lista vacía como pago único con el total", () => {
    expect(normalizeSalePayments([], 50, "efectivo")).toEqual([
      { method: "efectivo", amount: 50 },
    ])
  })
})
