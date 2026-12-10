import type { PrismaClient } from "@prisma/client"
import { SalesDomainError } from "@/modules/sales/domain/errors"
import type { CreateSaleInput, CreateSaleItemInput } from "@/modules/sales/domain/create-sale"

export async function prepareMobileSale(
  client: PrismaClient,
  userId: string,
  branchId: string,
  input: Record<string, unknown>,
  occurredAt?: string,
): Promise<CreateSaleInput> {
  const quotationId = typeof input.quotationId === "string" ? input.quotationId.trim() : ""
  const quotation = quotationId
    ? await client.quotation.findUnique({
        where: { id: quotationId },
        select: {
          id: true,
          status: true,
          convertedToSaleId: true,
          clientId: true,
          clientName: true,
          clientPhone: true,
          discount: true,
          iva: true,
          items: { select: { productId: true, quantity: true, price: true } },
        },
      })
    : null

  if (quotationId && !quotation) {
    throw new SalesDomainError("Cotización no encontrada", 404)
  }
  if (quotation && (quotation.status !== "activa" || quotation.convertedToSaleId)) {
    throw new SalesDomainError("Solo se pueden convertir cotizaciones activas", 409)
  }
  if (quotation && (!quotation.items.length || quotation.items.some((item) => !item.productId))) {
    throw new SalesDomainError("La cotización contiene productos manuales y no se puede convertir", 400)
  }

  const sourceItems = quotation?.items ?? input.items
  const clientName = quotation
    ? quotation.clientName ?? ""
    : typeof input.clientName === "string" ? input.clientName : ""
  const clientId = quotation ? quotation.clientId : input.clientId
  if (
    typeof clientName !== "string" ||
    !clientName.trim() ||
    !Array.isArray(sourceItems) ||
    sourceItems.length === 0 ||
    sourceItems.length > 100
  ) {
    throw new SalesDomainError("Cliente y productos son requeridos", 400)
  }

  if (!quotation && input.clientId !== undefined && input.clientId !== null && typeof input.clientId !== "string") {
    throw new SalesDomainError("Cliente inválido", 400)
  }

  const requestedClientId = typeof clientId === "string" ? clientId.trim() : ""
  const registeredClient = requestedClientId
    ? await client.client.findFirst({
        where: { id: requestedClientId, active: true },
        select: {
          id: true,
          firstName: true,
          lastName: true,
          ci: true,
          phone: true,
          address: true,
        },
      })
    : null
  if (requestedClientId && !registeredClient) {
    throw new SalesDomainError("El cliente no existe o está inactivo", 404)
  }

  const items: CreateSaleItemInput[] = []
  for (const rawItem of sourceItems) {
    if (!rawItem || typeof rawItem !== "object" || Array.isArray(rawItem)) {
      throw new SalesDomainError("Producto de venta inválido", 400)
    }
    const item = rawItem as Record<string, unknown>
    if (typeof item.productId !== "string" || !item.productId) {
      throw new SalesDomainError("Producto de venta inválido", 400)
    }
    const quantity = Number(item.quantity)
    const submittedPrice = Number(item.price)
    if (!Number.isSafeInteger(quantity) || quantity <= 0 || !Number.isFinite(submittedPrice)) {
      throw new SalesDomainError("Cantidad o precio de venta inválido", 400)
    }

    const product = await client.product.findFirst({
      where: { id: item.productId, branchId, active: true },
      select: { id: true, salePrice: true },
    })
    if (!product) {
      throw new SalesDomainError("Producto no disponible en esta sucursal", 409)
    }

    const currentPrice = Number(product.salePrice)
    if (!quotation && Math.abs(currentPrice - submittedPrice) > 0.005) {
      throw new SalesDomainError("El precio del producto cambió. Actualiza el catálogo y revisa la venta.", 409)
    }

    items.push({
      productId: product.id,
      quantity,
      price: quotation ? submittedPrice : currentPrice,
      priceType: "customer",
    })
  }

  const subtotal = roundMoney(items.reduce((sum, item) => sum + Number(item.quantity) * Number(item.price), 0))
  const discount = quotation ? Number(quotation.discount) : 0
  const tax = quotation ? roundMoney(subtotal * (Number(quotation.iva) / 100)) : 0
  const total = roundMoney(subtotal + tax - discount)
  if (total <= 0) {
    throw new SalesDomainError("El total de la venta debe ser mayor a cero", 400)
  }
  const paymentMethod = typeof input.paymentMethod === "string" ? input.paymentMethod : "efectivo"
  return {
    date: occurredAt || (typeof input.date === "string" ? input.date : null),
    clientId: registeredClient?.id ?? null,
    clientName: registeredClient
      ? `${registeredClient.firstName} ${registeredClient.lastName}`
      : clientName.trim(),
    clientPhone: registeredClient?.phone ?? quotation?.clientPhone ?? null,
    clientAddress: registeredClient?.address ?? null,
    clientCi: registeredClient?.ci ?? null,
    sellerUserId: userId,
    items,
    subtotal,
    tax,
    discount,
    total,
    paymentMethod,
    payments: [{ method: paymentMethod, amount: total }],
    notes: typeof input.notes === "string" ? input.notes : null,
    quotationId: quotation?.id ?? null,
    branchId,
  }
}

function roundMoney(value: number) {
  return Math.round((value + Number.EPSILON) * 100) / 100
}