/** Tracks a client's outstanding balance. */

export interface ClientCredit {
  creditLimit: number
  creditBalance: number
}

/**
 * Calculate the outstanding balance after a sale on credit.
 */
export function applySaleToCredit(
  credit: ClientCredit,
  saleAmount: number
): number {
  const updatedBalance = credit.creditBalance + saleAmount
  if (updatedBalance > credit.creditLimit) {
    throw new Error("La venta excede el límite de crédito del cliente")
  }
  return updatedBalance
}

/**
 * Calculate the outstanding balance after a payment.
 */
export function applyPaymentToCredit(
  credit: ClientCredit,
  paymentAmount: number
): number {
  return Math.max(0, credit.creditBalance - paymentAmount)
}
