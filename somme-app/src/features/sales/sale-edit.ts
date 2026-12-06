export type SaleEditPayment = { method: string; amount: number }
export type SaleEditRefund = {
  amount: number
  items?: { productId: string; quantity: number }[]
}

export function calculateSaleEditTotals(
  items: { quantity: number; price: number }[],
  taxValue: number,
  discountValue: number,
) {
  const round = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100
  const subtotal = round(items.reduce((sum, item) => sum + item.quantity * item.price, 0))
  const tax = Math.max(0, round(Number.isFinite(taxValue) ? taxValue : 0))
  const discount = Math.max(0, round(Number.isFinite(discountValue) ? discountValue : 0))

  return { subtotal, tax, discount, total: round(Math.max(0, subtotal + tax - discount)) }
}

export function reallocateSalePayments(
  payments: SaleEditPayment[] | null | undefined,
  total: number,
  fallbackMethod: string,
): SaleEditPayment[] {
  const source = payments?.filter((payment) => Number(payment.amount) > 0) ?? []
  const sourceTotal = source.reduce((sum, payment) => sum + Number(payment.amount), 0)
  if (!source.length || sourceTotal <= 0) return [{ method: fallbackMethod || "efectivo", amount: total }]

  const totalCents = Math.max(0, Math.round(total * 100))
  const shares = source.map((payment) => {
    const exactCents = totalCents * Number(payment.amount) / sourceTotal
    return { method: payment.method, cents: Math.floor(exactCents), remainder: exactCents % 1 }
  })
  let remainingCents = totalCents - shares.reduce((sum, payment) => sum + payment.cents, 0)
  const pennyOrder = shares
    .map((payment, index) => ({ index, remainder: payment.remainder }))
    .sort((left, right) => right.remainder - left.remainder)
  for (let index = 0; index < remainingCents; index += 1) {
    shares[pennyOrder[index % pennyOrder.length].index].cents += 1
  }

  const allocated = shares
    .map(({ method, cents }) => ({ method, amount: cents / 100 }))
    .filter((payment) => payment.amount > 0)

  return allocated.length ? allocated : [{ method: fallbackMethod || "efectivo", amount: total }]
}

export function getRefundableSaleQuantities(
  items: { productId: string | null; quantity: number }[],
  refunds: SaleEditRefund[],
): number[] {
  const soldByProduct = new Map<string, number>()
  const refundedByProduct = new Map<string, number>()

  for (const item of items) {
    if (item.productId) soldByProduct.set(item.productId, (soldByProduct.get(item.productId) ?? 0) + item.quantity)
  }
  for (const refund of refunds) {
    for (const item of refund.items ?? []) {
      refundedByProduct.set(item.productId, (refundedByProduct.get(item.productId) ?? 0) + item.quantity)
    }
  }

  const remainingByProduct = new Map<string, number>()
  for (const [productId, quantity] of soldByProduct) {
    remainingByProduct.set(productId, Math.max(0, quantity - (refundedByProduct.get(productId) ?? 0)))
  }

  return items.map((item) => {
    if (!item.productId) return 0
    const remaining = remainingByProduct.get(item.productId) ?? 0
    const available = Math.min(item.quantity, remaining)
    remainingByProduct.set(item.productId, remaining - available)
    return available
  })
}

export function getCashRefundableAmount(
  total: number,
  payments: SaleEditPayment[] | null | undefined,
  refunds: SaleEditRefund[],
): number {
  const splitPayments = payments && payments.length > 1 ? payments : null
  const cashTotal = splitPayments
    ? splitPayments
      .filter((payment) => payment.method.toLowerCase().trim() === "efectivo")
      .reduce((sum, payment) => sum + Number(payment.amount), 0)
    : total
  const refundedTotal = refunds.reduce((sum, refund) => sum + Number(refund.amount), 0)
  return Math.max(0, Math.round((cashTotal - refundedTotal + Number.EPSILON) * 100) / 100)
}