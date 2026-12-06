/**
 * Stock Movements - Infrastructure layer
 * Migrated from lib/products/stock-movements.ts
 */

import { Prisma } from "@prisma/client"
import { syncCatalogFromLegacyProduct } from "./catalog-sync"
import { InventoryDomainError } from "@/modules/inventory/domain/errors";

type ProductTx = Omit<
  Prisma.TransactionClient,
  "$connect" | "$disconnect" | "$on" | "$transaction" | "$use" | "$extends"
>

export async function adjustCatalogProductStock(
  tx: ProductTx,
  productId: string,
  delta: number,
  options: {
    purchasePrice?: number
    salePrice?: number
    branchId?: string | null;
    requireActive?: boolean;
  } = {},
) {
  if (!Number.isSafeInteger(delta))
    throw new InventoryDomainError("El ajuste de stock debe ser un entero");
  const where = {
    id: productId,
    ...(options.branchId !== undefined ? { branchId: options.branchId } : {}),
    ...(options.requireActive ? { active: true } : {}),
    ...(delta < 0 ? { stock: { gte: -delta } } : {}),
  }
  const result = await tx.product.updateMany({
    where,
    data: {
      ...(delta !== 0 ? { stock: { increment: delta } } : {}),
      ...(options.purchasePrice !== undefined
        ? { purchasePrice: options.purchasePrice }
        : {}),
      ...(options.salePrice !== undefined ? { salePrice: options.salePrice } : {}),
    },
  })

  if (result.count !== 1)
    throw new InventoryDomainError(
      "Stock insuficiente o producto no disponible en la sucursal",
    )

  const updatedProduct = await tx.product.findUniqueOrThrow({
    where: { id: productId },
  })

  await syncCatalogFromLegacyProduct(tx, updatedProduct.id)

  return updatedProduct
}
