import { describe, expect, it } from "vitest"
import {
  getHiddenPaymentAmount,
  getHiddenPaymentPercentage,
  getPaymentBarColor,
  getPaymentBarOpacity,
  getVisiblePaymentMethods,
  hasHiddenMethods,
  PAYMENT_HIDDEN_COLOR,
  PAYMENT_HIDDEN_OPACITY,
  toggleHiddenMethod,
} from "./payment-method-state"

describe("toggleHiddenMethod", () => {
  it("agrega un método al Set sin mutar el original", () => {
    const original = new Set(["qr"])
    const next = toggleHiddenMethod(original, "efectivo")
    expect(next).toEqual(new Set(["qr", "efectivo"]))
    expect(original).toEqual(new Set(["qr"]))
  })

  it("quita un método que ya estaba oculto", () => {
    const next = toggleHiddenMethod(new Set(["qr", "efectivo"]), "qr")
    expect(next).toEqual(new Set(["efectivo"]))
  })
})

describe("hasHiddenMethods", () => {
  it("devuelve false con un Set vacío y true con ocultos", () => {
    expect(hasHiddenMethods(new Set())).toBe(false)
    expect(hasHiddenMethods(new Set(["qr"]))).toBe(true)
  })
})

describe("getVisiblePaymentMethods", () => {
  const methods = [
    { method: "efectivo", count: 1 },
    { method: "qr", count: 2 },
    { method: "tarjeta", count: 3 },
  ]

  it("devuelve todos sin copiar cuando no hay ocultos", () => {
    expect(getVisiblePaymentMethods(methods, new Set())).toBe(methods)
  })

  it("excluye los métodos ocultos", () => {
    expect(getVisiblePaymentMethods(methods, new Set(["qr"]))).toEqual([
      { method: "efectivo", count: 1 },
      { method: "tarjeta", count: 3 },
    ])
  })
})

describe("getHiddenPaymentAmount / getHiddenPaymentPercentage", () => {
  const methods = [
    { method: "efectivo", total: 8000 },
    { method: "qr", total: 4500 },
    { method: "tarjeta", total: 0 },
  ]

  it("suma solo los montos de los métodos ocultos", () => {
    expect(getHiddenPaymentAmount(methods, new Set(["qr"]))).toBe(4500)
    expect(getHiddenPaymentAmount(methods, new Set(["qr", "efectivo"]))).toBe(12500)
    expect(getHiddenPaymentAmount(methods, new Set())).toBe(0)
  })

  it("calcula el porcentaje del total", () => {
    expect(getHiddenPaymentPercentage(methods, new Set(["qr"]), 12500)).toBe(36)
    expect(getHiddenPaymentPercentage(methods, new Set(), 12500)).toBe(0)
  })

  it("devuelve 0 sin total positivo", () => {
    expect(getHiddenPaymentPercentage(methods, new Set(["qr"]), 0)).toBe(0)
  })
})

describe("getPaymentBarColor / getPaymentBarOpacity", () => {
  it("usa el color del método cuando está visible", () => {
    expect(getPaymentBarColor("efectivo", false)).toBe("#10b981")
    expect(getPaymentBarColor("qr", false)).toBe("#3b82f6")
  })

  it("usa el gris atenuado y la opacidad reducida cuando está oculto", () => {
    expect(getPaymentBarColor("efectivo", true)).toBe(PAYMENT_HIDDEN_COLOR)
    expect(PAYMENT_HIDDEN_COLOR).toBe("#d1d5db")
    expect(getPaymentBarOpacity(true)).toBe(PAYMENT_HIDDEN_OPACITY)
    expect(getPaymentBarOpacity(false)).toBe(1)
  })
})
