/**
 * Kardex — Unified history of all stock movements across the system.
 *
 * Sources:
 *   - StockEntry  (purchases, adjustments, returns)
 *   - StockTransfer (inter-branch transfers)
 *   - Sale items (stock decrements on sale completion)
 *   - Withdrawals (stock decrements on product withdrawals)
 */

// ─── Types ──────────────────────────────────────────────────────────────────

export type MovementType =
  | "entrada"      // StockEntry: purchase, adjustment, return
  | "salida"       // Sale items, withdrawals
  | "transferencia" // StockTransfer between branches
  | "ajuste"       // Manual adjustment

export type MovementSource =
  | "compra"
  | "venta"
  | "transferencia"
  | "ajuste"
  | "devolucion"
  | "retiro"
  | "otro"

export interface KardexMovement {
  id: string
  date: Date | string
  productId: string
  productCatalogId: string | null
  productName: string
  productCode: string | null
  branchId: string | null
  branchName: string | null
  type: MovementType
  source: MovementSource
  quantity: number        // positive = IN, negative = OUT
  title?: string
  stockBefore: number | null
  stockAfter: number | null
  unitPrice: number | null
  referenceId: string | null  // ID of the source entity (sale, purchase, transfer...)
  referenceCode: string | null // Human-readable code (purchase code, sale ID, etc.)
  clientName?: string | null
  userId: string
  userName: string
  notes: string | null
}

// ─── Filters ────────────────────────────────────────────────────────────────

export interface KardexFilters {
  search?: string | null
  productId?: string | null
  productIds?: string[] | null
  productCatalogId?: string | null
  branchId?: string | null
  startDate?: string | null
  endDate?: string | null
  type?: MovementType | null
  source?: MovementSource | null
  page?: number
  limit?: number
}

// ─── Summary ────────────────────────────────────────────────────────────────

export interface KardexProductSummary {
  productId: string
  productName: string
  productCode: string | null
  branchId: string | null
  branchName: string | null
  currentStock: number
  totalEntries: number      // sum of positive quantities
  totalExits: number        // sum of negative quantities (absolute value)
  netMovement: number       // entries - exits
  lastMovementDate: Date | string | null
}

// ─── Low stock alert ────────────────────────────────────────────────────────

export interface LowStockAlert {
  productId: string
  productCatalogId: string | null
  productName: string
  productCode: string | null
  branchId: string | null
  branchName: string | null
  currentStock: number
  minimumStock: number
  unit: string
  deficit: number  // minimumStock - currentStock (positive = below minimum)
  category: string | null
}

// ─── Validation helpers ──────────────────────────────────────────────────────

export function classifyMovement(
  source: string | null | undefined,
  quantity: number,
): { type: MovementType; source: MovementSource } {
  const q = Number(quantity)

  if (q > 0) {
    // Positive quantity = entry
    switch (source) {
      case "compra":
        return { type: "entrada", source: "compra" }
      case "devolucion":
        return { type: "entrada", source: "devolucion" }
      case "ajuste":
        return { type: "ajuste", source: "ajuste" }
      case "transferencia":
        return { type: "transferencia", source: "transferencia" }
      default:
        return { type: "entrada", source: "otro" }
    }
  } else {
    // Negative quantity = exit
    switch (source) {
      case "venta":
        return { type: "salida", source: "venta" }
      case "retiro":
        return { type: "salida", source: "retiro" }
      case "transferencia":
        return { type: "transferencia", source: "transferencia" }
      case "ajuste":
        return { type: "ajuste", source: "ajuste" }
      default:
        return { type: "salida", source: "otro" }
    }
  }
}

/**
 * Get display label for a movement type.
 */
export function getMovementTypeLabel(type: MovementType): string {
  switch (type) {
    case "entrada":
      return "Entrada"
    case "salida":
      return "Salida"
    case "transferencia":
      return "Transferencia"
    case "ajuste":
      return "Ajuste"
  }
}

/**
 * Get display label for a movement source.
 */
export function getMovementSourceLabel(source: MovementSource): string {
  switch (source) {
    case "compra":
      return "Compra"
    case "venta":
      return "Venta"
    case "transferencia":
      return "Transferencia"
    case "ajuste":
      return "Ajuste manual"
    case "devolucion":
      return "Devolución"
    case "retiro":
      return "Retiro"
    case "otro":
      return "Otro"
  }
}
