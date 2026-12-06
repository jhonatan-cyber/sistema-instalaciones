/**
 * Purchase State Machine
 *
 * States:
 *   borrador  → draft, no stock/cash effects, freely editable
 *   recibida  → fully received, stock + cash applied
 *   parcial   → partially received, partial stock + partial cash
 *   pagada    → fully paid (terminal for payment)
 *   anulada   → cancelled, all effects reversed (terminal)
 *
 * Transitions:
 *   borrador  → recibida | parcial | anulada
 *   recibida  → pagada | anulada
 *   parcial   → recibida | pagada | anulada
 *   pagada    → (no transitions — terminal)
 *   anulada   → (no transitions — terminal)
 */

import { PurchaseDomainError } from "./errors"

// ─── Types ──────────────────────────────────────────────────────────────────

export type PurchaseStatus =
  | "borrador"
  | "recibida"
  | "parcial"
  | "pagada"
  | "anulada"

/** Legacy status mapping for backward compatibility */
export type LegacyPurchaseStatus =
  | "pendiente"
  | "recibida"
  | "cancelada"
  | "finalizado"

/**
 * Map legacy statuses to new ones for display and comparison.
 * `pendiente` → `borrador`, `cancelada` → `anulada`, `finalizado` → `pagada`
 */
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

// ─── Allowed transitions ─────────────────────────────────────────────────────

const ALLOWED_TRANSITIONS: Record<PurchaseStatus, PurchaseStatus[]> = {
  borrador: ["recibida", "parcial", "anulada"],
  recibida: ["pagada", "anulada"],
  parcial: ["recibida", "anulada"],
  pagada: [],
  anulada: [],
}

/**
 * Check if a transition from one status to another is allowed.
 */
export function canTransitionTo(
  from: PurchaseStatus,
  to: PurchaseStatus,
): boolean {
  return ALLOWED_TRANSITIONS[from]?.includes(to) ?? false
}

/**
 * Assert that a status transition is allowed. Throws if not.
 */
export function assertValidTransition(
  from: string | null | undefined,
  to: string | null | undefined,
): void {
  const fromStatus = normalizePurchaseStatus(from)
  const toStatus = normalizePurchaseStatus(to)

  if (fromStatus === toStatus) return // no-op transition
  if (!canTransitionTo(fromStatus, toStatus)) {
    throw new PurchaseDomainError(
      `No se puede cambiar de "${fromStatus}" a "${toStatus}"`,
      400,
    )
  }
}

// ─── Guard functions ─────────────────────────────────────────────────────────

/**
 * A purchase in `borrador` can be edited freely (items, amounts, supplier).
 */
export function canEditPurchase(status: string | null | undefined): boolean {
  return normalizePurchaseStatus(status) === "borrador"
}

/**
 * A purchase can receive stock when in `borrador` or `parcial`.
 */
export function canReceiveStock(status: string | null | undefined): boolean {
  const s = normalizePurchaseStatus(status)
  return s === "borrador" || s === "parcial"
}

/**
 * A purchase can be cancelled when it hasn't reached `pagada` or `anulada`.
 */
export function canCancel(status: string | null | undefined): boolean {
  const s = normalizePurchaseStatus(status)
  return s === "borrador" || s === "recibida" || s === "parcial"
}

/**
 * A purchase can be deleted only when in `borrador` or `anulada`.
 * Received/paid purchases should be cancelled first for audit trail.
 */
export function canDelete(status: string | null | undefined): boolean {
  const s = normalizePurchaseStatus(status)
  return s === "borrador" || s === "anulada"
}

/**
 * Whether the purchase has stock adjustments applied.
 */
export function hasStockEffect(status: string | null | undefined): boolean {
  const s = normalizePurchaseStatus(status)
  return s === "recibida" || s === "parcial" || s === "pagada"
}

/**
 * Whether the purchase has a cash ledger movement.
 */
export function hasCashEffect(status: string | null | undefined): boolean {
  return normalizePurchaseStatus(status) === "pagada"
}

/**
 * Get the display label for a purchase status.
 */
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

/**
 * Get the badge variant class for a purchase status.
 */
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
