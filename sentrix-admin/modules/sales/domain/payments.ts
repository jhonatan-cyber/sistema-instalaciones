import { SalesDomainError } from "./errors"





export const SALE_PAYMENT_METHODS = [
  "efectivo",
  "transferencia",
  "tarjeta",
  "qr",
] as const

export type SalePaymentMethod = (typeof SALE_PAYMENT_METHODS)[number]

export interface SalePayment {
  method: string
  amount: number
}





export function summarizePaymentMethod(payments: SalePayment[]): string {
  if (!Array.isArray(payments) || payments.length === 0) {
    return "efectivo"
  }
  if (payments.length === 1) {
    return payments[0].method
  }
  return "mixto"
}

export const SALE_PAYMENT_SUM_TOLERANCE = 0.01






export function assertValidSalePayments(
  payments: SalePayment[],
  total: number,
): SalePayment[] {
  if (!Number.isFinite(total) || total < 0) throw new SalesDomainError("El total de la venta no es válido");
  if (!Array.isArray(payments) || payments.length === 0) {
    throw new SalesDomainError("Debe indicar al menos un método de pago")
  }

  const seen = new Set<string>()
  const normalized: SalePayment[] = []

  for (const payment of payments) {
    const method = String(payment.method || "")
      .toLowerCase()
      .trim()

    if (!(SALE_PAYMENT_METHODS as readonly string[]).includes(method)) {
      throw new SalesDomainError(`Método de pago inválido: ${payment.method || "vacío"}`)
    }

    const amount = Number(payment.amount)
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new SalesDomainError(
        `El monto del método "${method}" debe ser mayor a 0`,
      )
    }

    if (seen.has(method)) {
      throw new SalesDomainError(`El método de pago "${method}" está repetido`)
    }
    seen.add(method)

    normalized.push({ method, amount })
  }


  const sumCents = Math.round(
    normalized.reduce((acc, payment) => acc + payment.amount, 0) * 100,
  )
  const totalCents = Math.round(Number(total) * 100)
  const toleranceCents = Math.round(SALE_PAYMENT_SUM_TOLERANCE * 100)
  if (Math.abs(sumCents - totalCents) > toleranceCents) {
    throw new SalesDomainError(
      `La suma de los pagos (${(sumCents / 100).toFixed(2)}) no coincide con el total de la venta (${(totalCents / 100).toFixed(2)})`,
    )
  }

  return normalized
}






export function normalizeSalePayments(
  payments: SalePayment[] | null | undefined,
  total: number | null | undefined,
  fallbackMethod = "efectivo",
): SalePayment[] {
  if (Array.isArray(payments) && payments.length > 0) {
    return payments.map((payment) => ({
      method: String(payment.method || "")
        .toLowerCase()
        .trim(),
      amount: Number(payment.amount),
    }))
  }
  return [{ method: fallbackMethod, amount: Number(total ?? 0) }]
}

export function normalizeAndValidateSalePayments(
  payments: SalePayment[] | null | undefined,
  total: number,
  fallbackMethod = "efectivo",
): SalePayment[] {
  if (!Number.isFinite(total) || total < 0) throw new SalesDomainError("El total de la venta no es válido");
  if (payments !== undefined && payments !== null && !Array.isArray(payments))
    throw new SalesDomainError("Los pagos deben ser una lista");
  if ((payments ?? []).some(payment => !payment || typeof payment !== "object" || Array.isArray(payment) || typeof payment.method !== "string" || payment.amount === null || payment.amount === undefined || !Number.isFinite(Number(payment.amount)))) throw new SalesDomainError("Datos de pago inválidos");
  if (total === 0) {
    if (
      (payments ?? []).some(
        (payment) =>
          Number(payment.amount) !== 0 ||
          !(SALE_PAYMENT_METHODS as readonly string[]).includes(
            String(payment.method).toLowerCase().trim(),
          ),
      )
    )
      throw new SalesDomainError(
        "Una venta sin importe no puede registrar pagos",
      );
    return [];
  }
  return assertValidSalePayments(
    normalizeSalePayments(payments, total, fallbackMethod),
    total,
  );
}
