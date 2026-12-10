import type { MobileProduct, MobileQuotationItem } from "../../types/mobile"

export type QuotationSaleItem = {
  productId: string
  quantity: number
  price: number
  priceType: "customer"
}

export function prepareQuotationSaleItems(
  items: MobileQuotationItem[],
  products: MobileProduct[],
  branchId: string,
): { items: QuotationSaleItem[] | null; error: string | null } {
  if (!branchId) return { items: null, error: "Selecciona una sucursal válida para la venta." }
  if (!items.length) return { items: null, error: "La cotización no tiene productos registrados." }

  const saleItems: QuotationSaleItem[] = []
  const requestedStock = new Map<string, { available: number; name: string; quantity: number }>()

  for (const item of items) {
    const name = item.productName?.trim() || "Producto"
    if (!item.productId) return { items: null, error: "La cotización incluye conceptos que no pertenecen al inventario." }
    if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
      return { items: null, error: `La cantidad de ${name} no es válida.` }
    }
    if (!Number.isFinite(item.price) || item.price < 0) {
      return { items: null, error: `El precio de ${name} no es válido.` }
    }

    const product = products.find((candidate) =>
      candidate.id === item.productId || candidate.branchProducts?.some((branchProduct) => branchProduct.id === item.productId),
    )
    if (!product || product.active === false) {
      return { items: null, error: `${name} ya no está disponible en la sucursal seleccionada.` }
    }

    const branchProduct = product.branchProducts?.find((candidate) =>
      (candidate.branchId ?? candidate.branch?.id) === branchId,
    )
    if (product.branchProducts?.length && (
      !branchProduct ||
      branchProduct.active === false ||
      (item.productId !== product.id && item.productId !== branchProduct.id)
    )) {
      return { items: null, error: `${name} ya no está disponible en la sucursal seleccionada.` }
    }
    if (!product.branchProducts?.length && product.branchId && product.branchId !== branchId) {
      return { items: null, error: `${name} ya no está disponible en la sucursal seleccionada.` }
    }

    const productId = branchProduct?.id ?? product.id
    const available = Number(branchProduct?.stock ?? product.stock)
    const currentRequest = requestedStock.get(productId)
    requestedStock.set(productId, {
      available: Number.isFinite(available) && available > 0 ? available : 0,
      name,
      quantity: (currentRequest?.quantity ?? 0) + item.quantity,
    })
    saleItems.push({ productId, quantity: item.quantity, price: item.price, priceType: "customer" })
  }

  for (const request of requestedStock.values()) {
    if (request.quantity > request.available) {
      return {
        items: null,
        error: `Stock insuficiente para ${request.name}: disponibles ${request.available}, solicitados ${request.quantity}.`,
      }
    }
  }

  return { items: saleItems, error: null }
}