import { describe, it, expect } from "vitest"
import {
  classifyMovement,
  getMovementTypeLabel,
  getMovementSourceLabel,
} from "./kardex"

describe("classifyMovement", () => {
  it("classifies positive quantity with compra source as entrada", () => {
    expect(classifyMovement("compra", 10)).toEqual({ type: "entrada", source: "compra" })
  })

  it("classifies positive quantity with devolucion source as entrada", () => {
    expect(classifyMovement("devolucion", 5)).toEqual({ type: "entrada", source: "devolucion" })
  })

  it("classifies positive quantity with ajuste source as ajuste", () => {
    expect(classifyMovement("ajuste", 3)).toEqual({ type: "ajuste", source: "ajuste" })
  })

  it("classifies positive quantity with transferencia source as transferencia", () => {
    expect(classifyMovement("transferencia", 7)).toEqual({ type: "transferencia", source: "transferencia" })
  })

  it("classifies positive quantity with unknown source as entrada/otro", () => {
    expect(classifyMovement("other", 2)).toEqual({ type: "entrada", source: "otro" })
  })

  it("classifies negative quantity with venta source as salida", () => {
    expect(classifyMovement("venta", -5)).toEqual({ type: "salida", source: "venta" })
  })

  it("classifies negative quantity with retiro source as salida", () => {
    expect(classifyMovement("retiro", -3)).toEqual({ type: "salida", source: "retiro" })
  })

  it("classifies negative quantity with transferencia source as transferencia", () => {
    expect(classifyMovement("transferencia", -4)).toEqual({ type: "transferencia", source: "transferencia" })
  })

  it("classifies negative quantity with ajuste source as ajuste", () => {
    expect(classifyMovement("ajuste", -2)).toEqual({ type: "ajuste", source: "ajuste" })
  })

  it("classifies negative quantity with unknown source as salida/otro", () => {
    expect(classifyMovement("other", -1)).toEqual({ type: "salida", source: "otro" })
  })

  it("handles string quantity input", () => {
    expect(classifyMovement("compra", "10" as unknown as number)).toEqual({ type: "entrada", source: "compra" })
  })

  it("handles null source as otro", () => {
    expect(classifyMovement(null, 5)).toEqual({ type: "entrada", source: "otro" })
  })

  it("handles undefined source as otro", () => {
    expect(classifyMovement(undefined, -3)).toEqual({ type: "salida", source: "otro" })
  })
})

describe("getMovementTypeLabel", () => {
  it("returns correct labels", () => {
    expect(getMovementTypeLabel("entrada")).toBe("Entrada")
    expect(getMovementTypeLabel("salida")).toBe("Salida")
    expect(getMovementTypeLabel("transferencia")).toBe("Transferencia")
    expect(getMovementTypeLabel("ajuste")).toBe("Ajuste")
  })
})

describe("getMovementSourceLabel", () => {
  it("returns correct labels", () => {
    expect(getMovementSourceLabel("compra")).toBe("Compra")
    expect(getMovementSourceLabel("venta")).toBe("Venta")
    expect(getMovementSourceLabel("transferencia")).toBe("Transferencia")
    expect(getMovementSourceLabel("ajuste")).toBe("Ajuste manual")
    expect(getMovementSourceLabel("devolucion")).toBe("Devolución")
    expect(getMovementSourceLabel("retiro")).toBe("Retiro")
    expect(getMovementSourceLabel("otro")).toBe("Otro")
  })
})
