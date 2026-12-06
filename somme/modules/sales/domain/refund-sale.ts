import { SalesDomainError } from "./errors"

export interface RegisterSaleRefundInput {
  saleId?: string | null
  amount?: number | null
  reason?: string | null
  notes?: string | null
  items?: SaleRefundItemInput[] | null
  idempotencyKey?: string | null
}

export interface SaleRefundItemInput {
  productId: string
  quantity: number
}

export interface SaleRefundPayment {
  method: string
  amount: number
}

export interface SaleRefundableContext {
  total: number
  paymentMethod?: string | null
  payments?: SaleRefundPayment[] | null
}

export interface SaleRefundRecord {
  id: string
  saleId: string
  clientName: string
  amount: number
  reason: string
  notes: string
  timestamp: string
  originalPaymentMethod: string
  items: SaleRefundItemInput[]
}

type SalePaymentMethodBucket = {
  total?: number
  count?: number
  sales?: unknown[]
}

export type SaleRefundMetadata = Record<string, unknown> & {
  refunds?: SaleRefundRecord[]
  paymentMethods?: {
    efectivo?: SalePaymentMethodBucket
    [key: string]: SalePaymentMethodBucket | undefined
  }
}

type SaleRefundMetadataWithRefunds = SaleRefundMetadata & {
  refunds: SaleRefundRecord[]
  paymentMethods: {
    efectivo: SalePaymentMethodBucket
    [key: string]: SalePaymentMethodBucket | undefined
  }
}

export function assertValidRegisterSaleRefundInput(
  input: RegisterSaleRefundInput,
) {
  if (!input.saleId || !input.amount) {
    throw new SalesDomainError("saleId y amount son requeridos")
  }

  if (Number.isNaN(Number(input.amount)) || Number(input.amount) <= 0) {
    throw new SalesDomainError("El monto de devoluci\u00f3n debe ser mayor a 0")
  }

  if (input.items) {
    if (input.items.length === 0) {
      throw new SalesDomainError("Debe seleccionar al menos un producto")
    }
    for (const item of input.items) {
      if (!item.productId || !Number.isInteger(item.quantity) || item.quantity <= 0) {
        throw new SalesDomainError("Las cantidades devueltas deben ser enteros mayores a 0")
      }
    }
  }
}

export function assertRefundItemsWithinAvailable(
  requested: SaleRefundItemInput[],
  sold: Array<{ productId: string; quantity: number }>,
  previousRefunds: SaleRefundRecord[],
) {
  for (const item of requested) {
    const soldQuantity = sold
      .filter((soldItem) => soldItem.productId === item.productId)
      .reduce((sum, soldItem) => sum + soldItem.quantity, 0)
    const refundedQuantity = previousRefunds
      .flatMap((refund) => refund.items || [])
      .filter((refundedItem) => refundedItem.productId === item.productId)
      .reduce((sum, refundedItem) => sum + refundedItem.quantity, 0)

    if (soldQuantity === 0 || item.quantity > soldQuantity - refundedQuantity) {
      throw new SalesDomainError("La cantidad devuelta excede la cantidad disponible de la venta")
    }
  }
}

export function assertRefundAmountWithinSaleTotal(amount: number, saleTotal: number) {
  if (amount > saleTotal) {
    throw new SalesDomainError(
      "El monto de devoluci\u00f3n no puede exceder el total de la venta",
    )
  }
}

/**
 * Monto m\u00e1ximo devolvable en efectivo para una venta. Con pagos divididos
 * (m\u00e1s de un m\u00e9todo), solo la parte pagada en efectivo sali\u00f3 de la caja, as\u00ed
 * que el refund no puede devolver m\u00e1s que esa porci\u00f3n. Con pago \u00fanico o
 * legacy, se mantiene el comportamiento hist\u00f3rico (devolver hasta el total).
 */
export function getSaleCashRefundableAmount(sale: SaleRefundableContext): number {
  const payments = Array.isArray(sale.payments) && sale.payments.length > 1 ? sale.payments : null
  if (!payments) {
    return sale.total
  }

  return payments
    .filter((payment) => (payment.method || "").toLowerCase().trim() === "efectivo")
    .reduce((sum, payment) => sum + Number(payment.amount || 0), 0)
}

export function assertRefundAmountWithinSaleCash(
  amount: number,
  sale: SaleRefundableContext,
) {
  const cashRefundable = getSaleCashRefundableAmount(sale)
  if (amount > cashRefundable) {
    const isSplit = Array.isArray(sale.payments) && sale.payments.length > 1
    throw new SalesDomainError(
      isSplit
        ? `El monto de devoluci\u00f3n no puede exceder la parte pagada en efectivo (Bs ${cashRefundable.toFixed(2)})`
        : "El monto de devoluci\u00f3n no puede exceder el total de la venta",
    )
  }
}

export function buildSaleRefundRecord(input: {
  saleId: string
  clientName?: string | null
  amount: number
  reason?: string | null
  notes?: string | null
  paymentMethod?: string | null
  now?: number
  timestamp?: string
  items?: SaleRefundItemInput[] | null
}) {
  const timestamp = input.timestamp || new Date().toISOString()

  return {
    id: `refund_${input.now ?? Date.now()}`,
    saleId: input.saleId,
    clientName: input.clientName || "Cliente",
    amount: input.amount,
    reason: input.reason || "Sin especificar",
    notes: input.notes || "",
    timestamp,
    originalPaymentMethod: (input.paymentMethod || "efectivo").toLowerCase().trim(),
    items: input.items || [],
  }
}

export function buildRefundCashMetadataUpdate(
  metadataInput: SaleRefundMetadata,
  amount: number,
  refund: SaleRefundRecord,
): SaleRefundMetadataWithRefunds {
  const metadata: SaleRefundMetadata = structuredClone(metadataInput || {})

  if (!Array.isArray(metadata.refunds)) {
    metadata.refunds = []
  }
  metadata.refunds.push(refund)

  if (!metadata.paymentMethods) {
    metadata.paymentMethods = {}
  }

  if (!metadata.paymentMethods.efectivo) {
    metadata.paymentMethods.efectivo = { total: 0, count: 0, sales: [] }
  }

  const currentCashBucket = metadata.paymentMethods.efectivo
  currentCashBucket.total = Math.max(0, Number(currentCashBucket.total || 0) - amount)

  return metadata as SaleRefundMetadataWithRefunds
}
