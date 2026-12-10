import { PurchaseDomainError } from "./errors"

export interface CreatePurchaseItemInput {
  productId: string
  quantity: number
  price: number
  subtotal: number
}

export interface CreatePurchaseInput {
  date: string | Date
  supplierId: string
  buyerUserId: string
  branchId: string
  items: CreatePurchaseItemInput[]
  subtotal: number
  tax?: number
  total: number
  paymentMethod: string
  notes?: string | null
  status?: string
  supplierPhone?: string | null
}

export function assertValidCreatePurchaseInput(input: CreatePurchaseInput) {
  if (!input.supplierId) {
    throw new PurchaseDomainError("Debe seleccionar un proveedor")
  }

  if (!input.buyerUserId) {
    throw new PurchaseDomainError("Debe seleccionar un comprador")
  }

  if (!input.branchId) {
    throw new PurchaseDomainError("Debe seleccionar una sucursal")
  }

  if (!Array.isArray(input.items) || input.items.length === 0) {
    throw new PurchaseDomainError("Debe agregar al menos un producto")
  }

  if (input.total <= 0) {
    throw new PurchaseDomainError("El total debe ser mayor a 0")
  }
}

export function isUuidLike(value?: string | null) {
  return Boolean(
    value &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value),
  )
}
