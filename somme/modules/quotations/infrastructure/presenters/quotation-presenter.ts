import type { QuotationResponse } from "../../application/ports/quotation-repository"
import type { Prisma } from "@prisma/client"

type Decimal = Prisma.Decimal
interface QuotationPrismaResult {
  id: string
  date: Date
  clientId: string | null
  clientName: string | null
  clientPhone: string | null
  sellerUserId: string
  seller: { firstName: string; lastName: string } | null
  items: Array<{
    id: string
    productId: string | null
    productCatalogId: string | null
    productName: string | null
    product?: { name?: string | null } | null
    productCatalog?: { name?: string | null } | null
    quantity: number
    price: number | Decimal
    subtotal: number | Decimal
  }>
  subtotal: number | Decimal
  tax: number | Decimal
  discount: number | Decimal
  installationCost: number | Decimal
  iva: number | Decimal
  installationDetail: string | null
  notes: string | null
  total: number | Decimal
  validUntil: Date
  status: string
  convertedToSaleId: string | null
  createdAt: Date
  shippingCost?: number | Decimal
}

export function presentQuotation(quotation: QuotationPrismaResult): QuotationResponse {
  let clientName = quotation.clientName || "Cliente Desconocido"
  if (quotation.clientId) {
    clientName = quotation.clientName || "Cliente"
  }

  return {
    id: quotation.id,
    date: quotation.date.toISOString().split("T")[0],
    clientId: quotation.clientId,
    clientName,
    clientPhone: quotation.clientPhone || "",
    sellerUserId: quotation.sellerUserId,
    sellerName: quotation.seller
      ? `${quotation.seller.firstName} ${quotation.seller.lastName}`
      : "Vendedor no encontrado",
    items: quotation.items.map((item) => ({
      id: item.id,
      productId: item.productId,
      productName:
        item.productName ||
        item.product?.name ||
        item.productCatalog?.name ||
        "Producto Desconocido",
      quantity: item.quantity,
      price: Number(item.price),
      subtotal: Number(item.subtotal),
    })),
    subtotal: Number(quotation.subtotal),
    tax: Number(quotation.tax),
    discount: Number(quotation.discount),
    shippingCost: Number(quotation.shippingCost || 0),
    installationCost: Number(quotation.installationCost),
    iva: Number(quotation.iva),
    installationDetail: quotation.installationDetail,
    notes: quotation.notes,
    total: Number(quotation.total),
    validUntil: quotation.validUntil.toISOString().split("T")[0],
    status: quotation.status,
    convertedToSaleId: quotation.convertedToSaleId,
    createdAt: quotation.createdAt.toISOString().split("T")[0],
  }
}
