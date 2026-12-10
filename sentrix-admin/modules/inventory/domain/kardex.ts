











export type MovementType =
  | "entrada"
  | "salida"
  | "transferencia"
  | "ajuste"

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
  quantity: number
  title?: string
  stockBefore: number | null
  stockAfter: number | null
  unitPrice: number | null
  referenceId: string | null
  referenceCode: string | null
  clientName?: string | null
  userId: string
  userName: string
  notes: string | null
}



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



export interface KardexProductSummary {
  productId: string
  productName: string
  productCode: string | null
  branchId: string | null
  branchName: string | null
  currentStock: number
  totalEntries: number
  totalExits: number
  netMovement: number
  lastMovementDate: Date | string | null
}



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
  deficit: number
  category: string | null
}



export function classifyMovement(
  source: string | null | undefined,
  quantity: number,
): { type: MovementType; source: MovementSource } {
  const q = Number(quantity)

  if (q > 0) {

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
