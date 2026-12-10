type PaymentMethodBucket = {
  total: number
  count: number
  sales: Array<{
    saleId: string
    clientName: string
    amount: number
    timestamp: string
  }>
}

export interface PaymentMethodReclassification {
  type: "payment_method_change"
  saleId: string
  oldPaymentMethod: string
  newPaymentMethod: string
  amount: number
  timestamp: string
  description: string
}

export type CashMetadata = Record<string, unknown> & {
  paymentMethods?: Record<string, PaymentMethodBucket>
  reclassifications?: PaymentMethodReclassification[]
}

export interface RegisterSaleIncomeInput {
  metadata?: CashMetadata | null
  paymentMethod?: string | null
  total: number
  saleId: string
  clientName: string
  timestamp: string
}

export function normalizePaymentMethod(paymentMethod?: string | null) {
  return (paymentMethod || "efectivo").toLowerCase().trim()
}

export function resolveCashIncomeField(paymentMethod?: string | null) {
  const normalizedPaymentMethod = normalizePaymentMethod(paymentMethod)

  if (normalizedPaymentMethod === "qr") {
    return "qrIncome"
  }

  if (normalizedPaymentMethod === "tarjeta") {
    return "cardIncome"
  }

  if (normalizedPaymentMethod === "transferencia") {
    return "transferIncome"
  }

  return "cashIncome"
}

export function registerSaleIncomeInMetadata(input: RegisterSaleIncomeInput) {
  const normalizedPaymentMethod = normalizePaymentMethod(input.paymentMethod)
  const metadata: CashMetadata = {
    ...(input.metadata ?? {}),
    paymentMethods: {
      ...(input.metadata?.paymentMethods ?? {}),
    },
  }

  if (!metadata.paymentMethods?.[normalizedPaymentMethod]) {
    metadata.paymentMethods = {
      ...(metadata.paymentMethods ?? {}),
      [normalizedPaymentMethod]: {
        total: 0,
        count: 0,
        sales: [],
      },
    }
  }

  const currentBucket = metadata.paymentMethods[normalizedPaymentMethod]
  metadata.paymentMethods[normalizedPaymentMethod] = {
    total: currentBucket.total + input.total,
    count: currentBucket.count + 1,
    sales: [
      ...currentBucket.sales,
      {
        saleId: input.saleId,
        clientName: input.clientName,
        amount: input.total,
        timestamp: input.timestamp,
      },
    ],
  }

  return {
    metadata,
    incomeField: resolveCashIncomeField(normalizedPaymentMethod),
  }
}

export interface SalePaymentInput {
  method: string
  amount: number
}

export interface SaleForPaymentAllocation {
  paymentMethod?: string | null
  payments?: SalePaymentInput[] | null
  total: number
}

/**
 * Reparte el total de una venta entre sus métodos de pago. Si la venta tiene
 * pagos divididos (`Sale.payments`), cada método recibe SOLO su monto; si no,
 * cae todo al método legacy (backward compat con ventas pre-feature).
 */
export function allocateSalePayments(sale: SaleForPaymentAllocation): Record<string, number> {
  if (Array.isArray(sale.payments) && sale.payments.length > 0) {
    const totals: Record<string, number> = {}
    for (const payment of sale.payments) {
      const method = normalizePaymentMethod(payment.method)
      totals[method] = (totals[method] || 0) + Number(payment.amount)
    }
    return totals
  }
  const method = normalizePaymentMethod(sale.paymentMethod)
  return { [method]: sale.total }
}

export interface RegisterSalePaymentsInMetadataInput {
  metadata?: CashMetadata | null
  payments: SalePaymentInput[]
  saleId: string
  clientName: string
  timestamp: string
}

/**
 * Registra una venta con pagos divididos (varios métodos, cada uno con su
 * monto) en el metadata de métodos de pago del cashRecord. A diferencia de
 * `registerSaleIncomeInMetadata` (que mete el total en un solo bucket), aquí
 * cada método recibe SOLO su monto, y se devuelven los incrementos por campo
 * de ingreso (cashIncome / qrIncome / cardIncome / transferIncome).
 */
export function registerSalePaymentsInMetadata(
  input: RegisterSalePaymentsInMetadataInput,
): {
  metadata: CashMetadata
  incomeIncrements: Record<string, number>
} {
  const metadata: CashMetadata = {
    ...(input.metadata ?? {}),
    paymentMethods: {
      ...(input.metadata?.paymentMethods ?? {}),
    },
  }
  const incomeIncrements: Record<string, number> = {}

  for (const payment of input.payments) {
    const method = normalizePaymentMethod(payment.method)
    const amount = Number(payment.amount)

    if (!metadata.paymentMethods?.[method]) {
      metadata.paymentMethods = {
        ...(metadata.paymentMethods ?? {}),
        [method]: {
          total: 0,
          count: 0,
          sales: [],
        },
      }
    }

    const currentBucket = metadata.paymentMethods[method]
    metadata.paymentMethods[method] = {
      total: currentBucket.total + amount,
      count: currentBucket.count + 1,
      sales: [
        ...currentBucket.sales,
        {
          saleId: input.saleId,
          clientName: input.clientName,
          amount,
          timestamp: input.timestamp,
        },
      ],
    }

    const incomeField = resolveCashIncomeField(method)
    incomeIncrements[incomeField] = (incomeIncrements[incomeField] || 0) + amount
  }

  return { metadata, incomeIncrements }
}

export interface RecordPaymentMethodReclassificationInput {
  metadata?: CashMetadata | null
  saleId: string
  oldPaymentMethod: string
  newPaymentMethod: string
  amount: number
  timestamp?: string
}

/**
 * Records an explicit payment method reclassification in the cash metadata.
 * This provides traceability when a sale's payment method is changed after
 * the original sale was recorded, explaining discrepancies between
 * cashIncome totals and physical cash during closure.
 */
export function recordPaymentMethodReclassification(
  input: RecordPaymentMethodReclassificationInput,
): { metadata: CashMetadata; reclassification: PaymentMethodReclassification } {
  const metadata: CashMetadata = {
    ...(input.metadata ?? {}),
    paymentMethods: {
      ...(input.metadata?.paymentMethods ?? {}),
    },
    reclassifications: [
      ...(input.metadata?.reclassifications ?? []),
    ],
  }

  const oldNormalized = normalizePaymentMethod(input.oldPaymentMethod)
  const newNormalized = normalizePaymentMethod(input.newPaymentMethod)

  const reclassification: PaymentMethodReclassification = {
    type: "payment_method_change",
    saleId: input.saleId,
    oldPaymentMethod: oldNormalized,
    newPaymentMethod: newNormalized,
    amount: input.amount,
    timestamp: input.timestamp || new Date().toISOString(),
    description: `Venta ${input.saleId}: ${oldNormalized} → ${newNormalized} ($${input.amount})`,
  }

  metadata.reclassifications!.push(reclassification)

  return { metadata, reclassification }
}
