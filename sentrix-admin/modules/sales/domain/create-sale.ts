import { SalesDomainError } from "./errors";
import type { SalePayment } from "./payments";
import { normalizeAndValidateSalePayments } from "./payments";
import { validateSaleAmounts } from "./sale-totals";

export function normalizeSerialNumbers(
  raw: string | string[] | null | undefined,
): string[] {
  if (!raw) return [];
  const source = Array.isArray(raw) ? raw : String(raw).split(/[\n,;]+/);
  const normalized: string[] = [];
  const seen = new Set<string>();
  for (const entry of source) {
    const value = String(entry).trim().toUpperCase();
    if (!value) continue;
    if (seen.has(value)) continue;
    seen.add(value);
    normalized.push(value);
  }
  return normalized;
}

export function assertValidSerialNumbers(
  serialNumbers: string[],
  quantity: number,
  itemIndex: number,
) {
  if (serialNumbers.length > quantity) {
    throw new SalesDomainError(
      `Item ${itemIndex + 1}: cantidad de números de serie (${serialNumbers.length}) no puede superar la cantidad vendida (${quantity}).`,
      400,
    );
  }
  // Duplicados ya eliminados en normalización, pero validar si vienen pre-normalizados
  const seen = new Set<string>();
  for (const sn of serialNumbers) {
    if (!sn || !sn.trim()) {
      throw new SalesDomainError(`Item ${itemIndex + 1}: número de serie vacío no permitido.`, 400);
    }
    const upper = sn.trim().toUpperCase();
    if (seen.has(upper)) {
      throw new SalesDomainError(`Item ${itemIndex + 1}: número de serie duplicado "${upper}".`, 400);
    }
    seen.add(upper);
  }
}

export interface CreateSaleItemInput {
  productId?: string | null;
  quantity?: number | string | null;
  price?: number | string | null;
  priceType?: "installer" | "customer" | "custom" | null;
  serialNumbers?: string | string[] | null;
}

export interface CreateSaleInput {
  date?: string | Date | null;
  clientId?: string | null;
  clientName?: string | null;
  clientPhone?: string | null;
  clientAddress?: string | null;
  clientCi?: string | null;
  sellerUserId?: string | null;
  items?: CreateSaleItemInput[] | null;
  subtotal?: number | null;
  tax?: number | null;
  discount?: number | null;
  total?: number | null;
  paymentMethod?: string | null;
  payments?: SalePayment[] | null;
  installationCost?: number | null;
  saleDetails?: string | null;
  notes?: string | null;
  installationDetails?: string | null;
  installerId?: string | null;
  installerCommission?: number | null;
  installationScheduledAt?: string | Date | null;
  quotationId?: string | null;
  branchId?: string | null;
}

export function assertValidCreateSaleInput(input: CreateSaleInput) {
  if (!input.date) {
    throw new SalesDomainError("La fecha de venta es requerida.");
  }

  if (!input.clientId && !input.clientName) {
    throw new SalesDomainError("Debe especificar un cliente (ID o Nombre).");
  }

  if (!input.sellerUserId) {
    throw new SalesDomainError("El vendedor es requerido.");
  }

  if (!input.items || !Array.isArray(input.items) || input.items.length === 0) {
    throw new SalesDomainError("La venta debe tener al menos un producto.");
  }

  for (let i = 0; i < input.items.length; i++) {
    const item = input.items[i];
    if (!item.productId) {
      throw new SalesDomainError(`Item ${i + 1}: producto requerido.`, 400);
    }
    const quantity = Number(item.quantity);
    if (
      !Number.isFinite(quantity) ||
      quantity <= 0 ||
      !Number.isInteger(quantity)
    ) {
      throw new SalesDomainError(`Item ${i + 1}: cantidad inválida.`, 400);
    }
    const price = Number(item.price);
    if (!Number.isFinite(price) || price < 0) {
      throw new SalesDomainError(`Item ${i + 1}: precio inválido.`, 400);
    }
    const serialNumbers = normalizeSerialNumbers(item.serialNumbers);
    assertValidSerialNumbers(serialNumbers, quantity, i);
  }
  const amounts = validateSaleAmounts(input);
  normalizeAndValidateSalePayments(
    input.payments,
    amounts.total,
    input.paymentMethod ?? "efectivo",
  );
}

export function resolveInitialInstallationStatus(input: {
  installerId?: string | null;
  installationCost?: number | null;
  installationDetails?: string | null;
}) {
  if (
    (input.installerId && input.installerId !== "none") ||
    (input.installationCost && input.installationCost > 0) ||
    input.installationDetails
  ) {
    return "pendiente";
  }

  return "sin_instalacion";
}
