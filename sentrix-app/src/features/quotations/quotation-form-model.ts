import type { MobileQuotation } from "../../types/mobile"
import { getDateKey, todayInBolivia } from "./quotation-view-utils"

export type QuotationDraft = {
  clientId: string | null
  clientName: string
  clientPhone: string
  items: QuotationItemDraft[]
  discount: string
  shippingCost: string
  installationCost: string
  iva: string
  installationDetail: string
  validUntil: string
  notes: string
}

export type QuotationItemDraft = {
  productId: string | null
  productName: string
  quantity: string
  price: string
  isManual: boolean
}

export function createDraft(quotation: MobileQuotation | null): QuotationDraft {
  return {
    clientId: quotation?.clientId ?? null,
    clientName: quotation?.clientName ?? "",
    clientPhone: quotation?.clientPhone ?? "",
    items: quotation?.items.map((item) => ({
      productId: item.productId,
      productName: item.productName ?? "",
      quantity: String(item.quantity),
      price: String(item.price),
      isManual: !item.productId,
    })) ?? [createItemDraft()],
    discount: String(quotation?.discount ?? 0),
    shippingCost: String(quotation?.shippingCost ?? 0),
    installationCost: String(quotation?.installationCost ?? 0),
    iva: String(quotation?.iva ?? 0),
    installationDetail: quotation?.installationDetail ?? "",
    validUntil: quotation
      ? getDateKey(quotation.validUntil)
      : addDays(todayInBolivia(), 30),
    notes: quotation?.notes ?? "",
  }
}

export function createItemDraft(): QuotationItemDraft {
  return {
    productId: null,
    productName: "",
    quantity: "1",
    price: "",
    isManual: false,
  }
}

export function parseNumber(value: string | number | null | undefined) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : 0
}

export function roundMoney(value: number) {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

function addDays(dateKey: string, days: number) {
  const date = new Date(`${dateKey}T12:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}
