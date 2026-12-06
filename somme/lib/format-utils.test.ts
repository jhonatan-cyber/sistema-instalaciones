import { describe, expect, it } from "vitest"
import {
  formatDate,
  formatPaymentLabel,
  getPaymentColor,
  PAYMENT_COLORS,
} from "./format-utils"

describe("formatDate", () => {
  it("muestra en Bolivia el día real de un timestamp ISO", () => {
    expect(formatDate("2026-09-02T17:41:07.657Z")).toBe("02/09/2026")
  })

  it("mantiene sin desfase una fecha que no incluye hora", () => {
    expect(formatDate("2026-09-02")).toBe("02/09/2026")
  })
})

describe("formatPaymentLabel", () => {
  it("mapea los métodos conocidos a labels legibles", () => {
    expect(formatPaymentLabel("efectivo")).toBe("Efectivo")
    expect(formatPaymentLabel("transferencia")).toBe("Transferencia")
    expect(formatPaymentLabel("tarjeta")).toBe("Tarjeta")
    expect(formatPaymentLabel("qr")).toBe("QR")
    expect(formatPaymentLabel("credito")).toBe("Crédito")
    expect(formatPaymentLabel("cheque")).toBe("Cheque")
    expect(formatPaymentLabel("mixto")).toBe("Mixto")
  })

  it("es case-insensitive y conserva métodos desconocidos", () => {
    expect(formatPaymentLabel("QR")).toBe("QR")
    expect(formatPaymentLabel("EFECTIVO")).toBe("Efectivo")
    expect(formatPaymentLabel("otro")).toBe("otro")
  })
})

describe("getPaymentColor", () => {
  it("devuelve el color del método de pago", () => {
    expect(getPaymentColor("efectivo")).toBe(PAYMENT_COLORS.efectivo)
    expect(getPaymentColor("qr")).toBe(PAYMENT_COLORS.qr)
    expect(getPaymentColor("transferencia")).toBe(PAYMENT_COLORS.transferencia)
    expect(getPaymentColor("credito")).toBe(PAYMENT_COLORS.credito)
    expect(getPaymentColor("cheque")).toBe(PAYMENT_COLORS.cheque)
  })

  it("es case-insensitive y usa fallback gris para desconocidos", () => {
    expect(getPaymentColor("QR")).toBe(PAYMENT_COLORS.qr)
    expect(getPaymentColor("desconocido")).toBe("#94a3b8")
  })
})
