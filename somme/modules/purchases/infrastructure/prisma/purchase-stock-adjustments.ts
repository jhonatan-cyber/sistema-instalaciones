import type { Prisma } from "@prisma/client";
import { adjustProductsStockWithPrisma } from "@/modules/inventory/interface/api/adjust-product-stock";
import type { CreatePurchaseItemInput } from "../../domain/create-purchase";

type Tx = Prisma.TransactionClient;

type ResolvedPurchaseItem = CreatePurchaseItemInput & {
  productCatalogId: string | null;
  productName: string | null;
};

async function ensureBranchProductForPurchase(
  tx: Tx,
  productId: string,
  branchId: string,
) {
  const source = await tx.product.findUnique({
    where: { id: productId },
    select: {
      id: true,
      catalogProductId: true,
      code: true,
      name: true,
      categoryId: true,
      parentId: true,
      purchasePrice: true,
      salePrice: true,
      minimumStock: true,
      unit: true,
      supplierId: true,
      brandId: true,
      brandText: true,
      model: true,
      nextArrivalDate: true,
      description: true,
      photo: true,
      photos: true,
      active: true,
      createdByUserId: true,
      catalogProduct: {
        select: { name: true },
      },
    },
  });

  if (!source) {
    throw new Error(`Producto no encontrado: ${productId}`);
  }

  // El nombre se congela aqui: renombrar el producto despues no debe reescribir
  // las compras ya realizadas.
  const frozenName = source.catalogProduct?.name ?? source.name;

  if (!source.catalogProductId) {
    return {
      productId: source.id,
      productCatalogId: null as string | null,
      productName: frozenName,
    };
  }

  const existingInBranch = await tx.product.findFirst({
    where: {
      catalogProductId: source.catalogProductId,
      branchId,
    },
    select: { id: true },
  });

  if (existingInBranch) {
    return {
      productId: existingInBranch.id,
      productCatalogId: source.catalogProductId,
      productName: frozenName,
    };
  }

  const created = await tx.product.create({
    data: {
      code: source.code,
      name: source.name,
      categoryId: source.categoryId,
      parentId: source.parentId,
      purchasePrice: source.purchasePrice,
      salePrice: source.salePrice,
      stock: 0,
      minimumStock: source.minimumStock,
      unit: source.unit,
      supplierId: source.supplierId,
      branchId,
      brandId: source.brandId,
      brandText: source.brandText,
      model: source.model,
      nextArrivalDate: source.nextArrivalDate,
      description: source.description,
      photo: source.photo,
      photos: source.photos,
      catalogProductId: source.catalogProductId,
      active: source.active,
      createdByUserId: source.createdByUserId,
    },
    select: { id: true },
  });

  return {
    productId: created.id,
    productCatalogId: source.catalogProductId,
    productName: frozenName,
  };
}

export async function resolvePurchaseItemsForBranch(
  tx: Tx,
  items: CreatePurchaseItemInput[],
  branchId: string,
): Promise<ResolvedPurchaseItem[]> {
  const resolved: ResolvedPurchaseItem[] = [];

  for (const item of items) {
    const mapped = await ensureBranchProductForPurchase(
      tx,
      item.productId,
      branchId,
    );
    resolved.push({
      ...item,
      productId: mapped.productId,
      productCatalogId: mapped.productCatalogId,
      productName: mapped.productName,
    });
  }

  return resolved;
}

export async function applyPurchaseStockAdjustments(
  tx: Tx,
  items: Array<{ productId: string; quantity: number; price: number }>,
) {
  await adjustProductsStockWithPrisma(
    tx,
    items.map((item) => ({
      productId: item.productId,
      delta: item.quantity,
      purchasePrice: item.price,
    })),
  );
}

export async function revertPurchaseStockAdjustments(
  tx: Tx,
  items: Array<{ productId: string; quantity: number }>,
) {
  await adjustProductsStockWithPrisma(
    tx,
    items.map((item) => ({
      productId: item.productId,
      delta: -item.quantity,
    })),
  );
}
