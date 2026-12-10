

















import { PurchaseDomainError } from "./errors"



export type PurchaseStatus =
  | "borrador"
  | "recibida"
  | "parcial"
  | "pagada"
  | "anulada"


export type LegacyPurchaseStatus =
  | "pendiente"
  | "recibida"
  | "cancelada"
  | "finalizado"





export function normalizePurchaseStatus(
  status: string | null | undefined,
): PurchaseStatus {
  switch (status) {
    case "borrador":
    case "recibida":
    case "parcial":
    case "pagada":
    case "anulada":
      return status
    case "pendiente":
      return "borrador"
    case "cancelada":
      return "anulada"
    case "finalizado":
      return "pagada"
    default:
      return "borrador"
  }
}



const ALLOWED_TRANSITIONS: Record<PurchaseStatus, PurchaseStatus[]> = {
  borrador: ["recibida", "parcial", "anulada"],
  recibida: ["pagada", "anulada"],
  parcial: ["recibida", "anulada"],
  pagada: [],
  anulada: [],
}




export function canTransitionTo(
  from: PurchaseStatus,
  to: PurchaseStatus,
): boolean {
  return ALLOWED_TRANSITIONS[from]?.includes(to) ?? false
}




export function assertValidTransition(
  from: string | null | undefined,
  to: string | null | undefined,
): void {
  const fromStatus = normalizePurchaseStatus(from)
  const toStatus = normalizePurchaseStatus(to)

  if (fromStatus === toStatus) return
  if (!canTransitionTo(fromStatus, toStatus)) {
    throw new PurchaseDomainError(
      `No se puede cambiar de "${fromStatus}" a "${toStatus}"`,
      400,
    )
  }
}






export function canEditPurchase(status: string | null | undefined): boolean {
  return normalizePurchaseStatus(status) === "borrador"
}




export function canReceiveStock(status: string | null | undefined): boolean {
  const s = normalizePurchaseStatus(status)
  return s === "borrador" || s === "parcial"
}




export function canCancel(status: string | null | undefined): boolean {
  const s = normalizePurchaseStatus(status)
  return s === "borrador" || s === "recibida" || s === "parcial"
}





export function canDelete(status: string | null | undefined): boolean {
  const s = normalizePurchaseStatus(status)
  return s === "borrador" || s === "anulada"
}




export function hasStockEffect(status: string | null | undefined): boolean {
  const s = normalizePurchaseStatus(status)
  return s === "recibida" || s === "parcial" || s === "pagada"
}




export function hasCashEffect(status: string | null | undefined): boolean {
  return normalizePurchaseStatus(status) === "pagada"
}




export function getPurchaseStatusLabel(status: string | null | undefined): string {
  switch (normalizePurchaseStatus(status)) {
    case "borrador":
      return "Borrador"
    case "recibida":
      return "Recibida"
    case "parcial":
      return "Parcial"
    case "pagada":
      return "Pagada"
    case "anulada":
      return "Anulada"
    default:
      return status || "Sin estado"
  }
}




export function getPurchaseStatusVariant(
  status: string | null | undefined,
): "default" | "secondary" | "destructive" | "outline" {
  switch (normalizePurchaseStatus(status)) {
    case "recibida":
    case "pagada":
      return "default"
    case "borrador":
      return "outline"
    case "parcial":
      return "secondary"
    case "anulada":
      return "destructive"
    default:
      return "secondary"
  }
}
