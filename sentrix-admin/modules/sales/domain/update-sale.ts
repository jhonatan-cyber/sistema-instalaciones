import { SalesDomainError } from "./errors";
import { validateSaleAmounts } from "./sale-totals";
import Decimal from "decimal.js";
import type { SalePayment } from "./payments";
import {
  normalizeAndValidateSalePayments,
  summarizePaymentMethod,
} from "./payments";

function normalizePaymentMethod(paymentMethod?: string | null) {
  return (paymentMethod || "efectivo").toLowerCase().trim();
}

function resolveCashIncomeField(paymentMethod?: string | null) {
  const normalized = normalizePaymentMethod(paymentMethod);
  if (normalized === "qr") return "qrIncome";
  if (normalized === "tarjeta") return "cardIncome";
  if (normalized === "transferencia") return "transferIncome";
  return "cashIncome";
}

function allocateSalePayments(sale: {
  paymentMethod?: string | null;
  payments?: SalePayment[] | null;
  total: number;
}): Record<string, number> {
  if (Array.isArray(sale.payments) && sale.payments.length > 0) {
    const totals: Record<string, number> = {};
    for (const payment of sale.payments) {
      const method = normalizePaymentMethod(payment.method);
      totals[method] = (totals[method] || 0) + Number(payment.amount);
    }
    return totals;
  }
  const method = normalizePaymentMethod(sale.paymentMethod);
  return { [method]: sale.total };
}

export interface ExistingSaleSnapshot {
  id: string;
  status?: string | null;
  installationStatus?: string | null;
  installationAssignedAt?: Date | null;
  branchId?: string | null;
  clientName?: string | null;
  total: number;
  paymentMethod?: string | null;
  payments?: SalePayment[] | null;
  date: Date;
}

export interface UpdateSaleInput {
  id?: string | null;
  installerId?: string | null;
  installerCommission?: number | null;
  installationStatus?: string | null;
  status?: string | null;
  installationScheduledAt?: string | Date | null;
  refundMethod?: string | null;
  refundPayments?: SalePayment[] | null;
  cancelledByUserId?: string | null;
  cancelReason?: string | null;
}

export function assertValidUpdateSaleInput(input: UpdateSaleInput) {
  if (!input.id) {
    throw new SalesDomainError("Venta no encontrada", 404);
  }

  if (
    input.installerId === undefined &&
    input.installerCommission === undefined &&
    input.installationStatus === undefined &&
    input.status === undefined &&
    input.installationScheduledAt === undefined
  ) {
    throw new SalesDomainError("No hay campos para actualizar");
  }
}

export function buildSaleUpdateData(
  existingSale: ExistingSaleSnapshot,
  input: UpdateSaleInput,
  now: Date = new Date(),
) {
  const updateData: Record<string, unknown> = {};

  if (input.installerId !== undefined) {
    if (input.installerId === "none" || input.installerId === null) {
      updateData.installerId = null;
      if (input.installationStatus === undefined) {
        updateData.installationStatus = "sin_instalacion";
        updateData.installerCommission = 0;
      }
    } else {
      updateData.installerId = input.installerId;
      if (
        input.installationStatus === undefined &&
        existingSale.installationStatus === "sin_instalacion"
      ) {
        updateData.installationStatus = "pending";
      }
    }
  }

  if (input.installerCommission !== undefined) {
    updateData.installerCommission = input.installerCommission;
  }

  if (input.installationStatus !== undefined) {
    updateData.installationStatus = input.installationStatus;

    if (input.installationStatus === "completed") {
      updateData.installationCompletedAt = now;
      updateData.status = "completed";
    }

    if (
      input.installationStatus === "in-progress" &&
      !existingSale.installationAssignedAt
    ) {
      updateData.installationAssignedAt = now;
    }
  }

  if (input.status !== undefined) {
    updateData.status = input.status;
    // Fase 8: auditoría de anulación
    if (input.status === "cancelada" && existingSale.status !== "cancelada") {
      updateData.cancelledAt = now;
      if (input.cancelledByUserId) updateData.cancelledByUserId = input.cancelledByUserId;
      if (input.cancelReason) updateData.cancelReason = input.cancelReason;
    }
  }

  if (input.installationScheduledAt !== undefined) {
    updateData.installationScheduledAt = input.installationScheduledAt
      ? new Date(input.installationScheduledAt)
      : null;
  }

  return {
    updateData,
    shouldCancel:
      input.status === "cancelada" && existingSale.status !== "cancelada",
  };
}

export function buildCancelledSaleCashUpdate(input: {
  metadata: Record<string, unknown>;
  saleId: string;
  clientName?: string | null;
  total: number;
  originalDate: Date;
  paymentMethod?: string | null;
  payments?: SalePayment[] | null;
  refundMethod?: string | null;
  timestamp?: string;
}) {
  const metadata = structuredClone(input.metadata || {});
  const refunds = Array.isArray((metadata as { refunds?: unknown[] }).refunds)
    ? ([...(metadata as { refunds: unknown[] }).refunds] as Record<string, unknown>[])
    : [];

  const refundMethod = normalizePaymentMethod(input.refundMethod ?? "efectivo");
  const allocation = allocateSalePayments({
    paymentMethod: input.paymentMethod,
    payments: input.payments ?? null,
    total: input.total,
  });

  refunds.push({
    saleId: input.saleId,
    clientName: input.clientName || "Cliente sin nombre",
    amount: input.total,
    originalDate: input.originalDate.toISOString(),
    timestamp: input.timestamp || new Date().toISOString(),
    paymentMethod: input.paymentMethod,
    payments: input.payments ?? null,
    refundMethod,
    allocation,
  });
  (metadata as { refunds: Record<
        string,
        unknown
      >[] }).refunds = refunds;

  const cashUpdate: Record<string, unknown> = {
    cashExpenses: {
      increment: input.total,
    },
    metadata,
  };

  for (const [method, amount] of Object.entries(allocation)) {
    const field = resolveCashIncomeField(method);
    cashUpdate[field] = {
      decrement: amount,
    };
  }

  return { cashUpdate, refundMethod, allocation };
}

// Full Update Sale - para actualización completa de una venta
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

export function assertValidSerialNumbersForUpdate(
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
}

export interface FullUpdateSaleItemInput {
  productId: string;
  quantity: number;
  price: number;
  priceType?: "installer" | "customer" | "custom" | null;
  subtotal: number;
  serialNumbers?: string[] | string | null;
}

export interface FullUpdateSaleInput {
  id: string;
  clientId?: string | null;
  clientName?: string | null;
  clientPhone?: string | null;
  clientAddress?: string | null;
  clientCi?: string | null;
  items: FullUpdateSaleItemInput[];
  total: number;
  subtotal: number;
  discount?: number;
  tax?: number;
  paymentMethod?: string;
  payments?: SalePayment[];
  saleDetails?: string | null;
  notes?: string | null;
  branchId: string;
  date?: string;
}

export function assertValidFullUpdateSaleInput(input: FullUpdateSaleInput) {
  if (!input.id) {
    throw new SalesDomainError("Venta no encontrada", 404);
  }

  if (!input.items || input.items.length === 0) {
    throw new SalesDomainError("La venta debe tener al menos un producto");
  }

  if (input.total === undefined || input.total === null) {
    throw new SalesDomainError("El total es requerido");
  }

  if (!input.branchId) {
    throw new SalesDomainError("La sucursal es requerida");
  }

  for (let i = 0; i < input.items.length; i++) {
    const item = input.items[i];
    const serials = normalizeSerialNumbers(item.serialNumbers);
    assertValidSerialNumbersForUpdate(serials, item.quantity, i);
  }
  validateSaleAmounts(input);
}

export interface FullSaleUpdateResult {
  updateData: Record<string, unknown>;
  newItems: Array<{
    productId: string;
    quantity: number;
    price: number;
    priceType: "installer" | "customer" | "custom" | null;
    subtotal: number;
    serialNumbers: string[];
  }>;
}

export function buildFullSaleUpdateData(
  input: FullUpdateSaleInput,
): FullSaleUpdateResult {
  validateSaleAmounts(input);
  const updateData: Record<string, unknown> = {};

  if (input.clientId !== undefined) {
    updateData.clientId = input.clientId;
  }

  if (input.clientName !== undefined) {
    updateData.clientName = input.clientName;
  }

  if (input.clientPhone !== undefined) {
    updateData.clientPhone = input.clientPhone;
  }

  if (input.clientAddress !== undefined) {
    updateData.clientAddress = input.clientAddress;
  }

  if (input.clientCi !== undefined) {
    updateData.clientCi = input.clientCi;
  }

  if (input.subtotal !== undefined) {
    updateData.subtotal = input.subtotal;
  }

  if (input.tax !== undefined) {
    updateData.tax = input.tax;
  }

  if (input.discount !== undefined) {
    updateData.discount = input.discount;
  }

  if (input.total !== undefined) {
    updateData.total = input.total;
  }

  if (input.paymentMethod !== undefined || input.payments !== undefined) {
    const normalizedPayments = normalizeAndValidateSalePayments(
      input.payments,
      input.total,
      input.paymentMethod,
    );
    updateData.paymentMethod = summarizePaymentMethod(normalizedPayments);
    updateData.payments = normalizedPayments;
  }

  if (input.saleDetails !== undefined) {
    updateData.saleDetails = input.saleDetails;
  }

  if (input.notes !== undefined) {
    updateData.notes = input.notes?.trim() || null;
  }

  if (input.date !== undefined) {
    updateData.date = input.date ? new Date(input.date) : null;
  }

  // NOTA: No se actualizan: status, sellerUserId, branchId
  // branchId se usa para validación pero no se incluye en updateData

  const newItems = input.items.map((item) => ({
    productId: item.productId,
    quantity: item.quantity,
    price: item.price,
    priceType: item.priceType ?? null,
    subtotal: new Decimal(item.price)
      .mul(item.quantity)
      .toDecimalPlaces(2)
      .toNumber(),
    serialNumbers: normalizeSerialNumbers(item.serialNumbers),
  }));

  return {
    updateData,
    newItems,
  };
}
