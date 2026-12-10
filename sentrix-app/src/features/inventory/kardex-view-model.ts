import type { MobileProductKardexMovement } from "../../types/mobile"

const movementSourceLabels: Record<MobileProductKardexMovement["source"], string> = {
  compra: "Compra",
  venta: "Venta",
  transferencia: "Transferencia",
  ajuste: "Ajuste manual",
  devolucion: "Devolución",
  retiro: "Retiro",
  otro: "Otro",
}

export function getMovementSourceLabel(source: MobileProductKardexMovement["source"]): string {
  return movementSourceLabels[source]
}