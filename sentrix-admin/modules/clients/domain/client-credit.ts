

export interface ClientCredit {
  creditLimit: number
  creditBalance: number
}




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




export function applyPaymentToCredit(
  credit: ClientCredit,
  paymentAmount: number
): number {
  return Math.max(0, credit.creditBalance - paymentAmount)
}
