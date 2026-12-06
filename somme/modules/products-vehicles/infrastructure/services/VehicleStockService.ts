/**
 * VehicleStockService - Infrastructure-level vehicle stock operations
 * Migrated from lib/services/inventory/vehicle-stock.ts
 */
import type { Prisma, PrismaClient } from "@prisma/client";

type InventoryTx = Prisma.TransactionClient | PrismaClient;

interface VehicleStockParams {
  tx: InventoryTx;
  vehicleId: string;
  productId: string;
  userId: string;
}

interface WithdrawVehicleStockParams extends VehicleStockParams {
  quantity: number;
  reason?: string | null;
  installationId?: string | null;
}

interface SupplyVehicleStockParams extends VehicleStockParams {
  quantity: number;
  reason?: string | null;
}

interface SyncVehicleStockParams extends VehicleStockParams {
  newStock: number;
  sourceBranchId?: string | null;
  reason?: string | null;
}

/**
 * Nombre a congelar en un movimiento de vehiculo.
 *
 * Los movimientos son historial: si el producto se renombra, el movimiento ya
 * registrado debe seguir mostrando el nombre que tenia. Se usa el nombre del
 * catalogo (la fuente canonica que ya usan reportes y kardex) y se cae al del
 * producto legacy.
 */
export async function resolveVehicleProductName(
  tx: InventoryTx,
  productId: string,
): Promise<string | null> {
  const product = await tx.product.findUnique({
    where: { id: productId },
    select: { name: true, catalogProduct: { select: { name: true } } },
  });

  return product?.catalogProduct?.name ?? product?.name ?? null;
}

export async function withdrawVehicleStock({
  tx,
  vehicleId,
  productId,
  quantity,
  reason,
  installationId,
  userId,
}: WithdrawVehicleStockParams) {
  const currentAssignment = await tx.vehicleProduct.findUnique({
    where: {
      vehicleId_productId: {
        vehicleId,
        productId,
      },
    },
  });

  if (!currentAssignment) {
    throw new Error("Producto no encontrado en el vehiculo");
  }

  if (currentAssignment.stock < Math.abs(quantity)) {
    throw new Error("Stock insuficiente en el vehiculo");
  }

  const updatedAssignment = await tx.vehicleProduct.update({
    where: {
      vehicleId_productId: {
        vehicleId,
        productId,
      },
    },
    data: {
      stock: currentAssignment.stock - Math.abs(quantity),
      updatedBy: userId,
    },
    include: {
      product: true,
      vehicle: true,
      creator: true,
      updater: true,
    },
  });

  await tx.vehicleMovement.create({
    data: {
      vehicleId,
      productId,
      productName: await resolveVehicleProductName(tx, productId),
      quantity: -Math.abs(quantity),
      stockBefore: currentAssignment.stock,
      stockAfter: currentAssignment.stock - Math.abs(quantity),
      type: "withdrawal",
      reason: reason || "Retiro de producto",
      installationId: installationId || null,
      userId,
    },
  });

  return updatedAssignment;
}

export async function supplyVehicleStock({
  tx,
  vehicleId,
  productId,
  quantity,
  reason,
  userId,
}: SupplyVehicleStockParams) {
  const currentAssignment = await tx.vehicleProduct.findUnique({
    where: {
      vehicleId_productId: {
        vehicleId,
        productId,
      },
    },
  });

  const stockBefore = currentAssignment?.stock ?? 0;
  const stockAfter = stockBefore + quantity;

  // NOTA: se evita `upsert` porque en algunas bases el índice único
  // vehicle_products(vehicleId, productId) falta y Postgres devuelve 42P10
  // (no hay restricción única que coincida con ON CONFLICT).
  // Hacemos find + update/create para que el retiro siempre registre al receptor.
  let assignment;
  if (currentAssignment) {
    assignment = await tx.vehicleProduct.update({
      where: { id: currentAssignment.id },
      data: {
        stock: { increment: quantity },
        updatedBy: userId,
      },
    });
  } else {
    assignment = await tx.vehicleProduct.create({
      data: {
        vehicleId,
        productId,
        stock: quantity,
        createdBy: userId,
      },
    });
  }

  await tx.vehicleMovement.create({
    data: {
      vehicleId,
      productId,
      productName: await resolveVehicleProductName(tx, productId),
      quantity,
      stockBefore,
      stockAfter,
      type: "supply",
      reason: reason || "Abastecimiento desde sucursal",
      userId,
    },
  });

  return assignment;
}

export async function syncVehicleStockFromWarehouse({
  tx,
  vehicleId,
  productId,
  newStock,
  userId,
  sourceBranchId,
  reason,
}: SyncVehicleStockParams) {
  const currentAssignment = await tx.vehicleProduct.findUnique({
    where: {
      vehicleId_productId: {
        vehicleId,
        productId,
      },
    },
  });

  const currentStock = currentAssignment?.stock || 0;
  const stockDifference = newStock - currentStock;

  if (stockDifference === 0) {
    return currentAssignment;
  }

  const sourceBranch = sourceBranchId
    ? await tx.branch.findUnique({ where: { id: sourceBranchId } })
    : await tx.branch.findFirst({
        where: { type: "warehouse" },
      });

  if (!sourceBranch) {
    throw new Error("No se encontró la sucursal/deposito origen configurado.");
  }

  const sourceProduct = await tx.product.findUnique({
    where: { id: productId },
    select: { catalogProductId: true, name: true },
  });

  if (!sourceProduct || !sourceProduct.catalogProductId) {
    throw new Error("Producto origen no valido o no vinculado al catalogo.");
  }

  const warehouseProduct = await tx.product.findFirst({
    where: {
      catalogProductId: sourceProduct.catalogProductId,
      branchId: sourceBranch.id,
    },
  });

  if (!warehouseProduct) {
    throw new Error(
      `El producto "${sourceProduct.name}" no existe en el deposito central.`,
    );
  }

  if (stockDifference > 0 && warehouseProduct.stock < stockDifference) {
    throw new Error(
      `Stock insuficiente en la sucursal/deposito origen. Disponible: ${warehouseProduct.stock}, Requerido: ${stockDifference}`,
    );
  }

  await tx.product.update({
    where: { id: warehouseProduct.id },
    data: {
      stock: {
        decrement: stockDifference,
      },
    },
  });

  // NOTA: se evita `upsert` por el mismo motivo que en supplyVehicleStock
  // (Postgres 42P10 cuando falta el índice único en la DB).
  const assignmentBase = currentAssignment
    ? await tx.vehicleProduct.update({
        where: { id: currentAssignment.id },
        data: {
          stock: newStock,
          updatedBy: userId,
        },
      })
    : await tx.vehicleProduct.create({
        data: {
          vehicleId,
          productId,
          stock: newStock,
          createdBy: userId,
        },
      });

  const assignment = await tx.vehicleProduct.findUnique({
    where: { id: assignmentBase.id },
    include: {
      product: true,
      vehicle: true,
      creator: true,
      updater: true,
    },
  });

  let movementType = "assignment";
  let movementReason: string;

  if (currentAssignment) {
    if (stockDifference > 0) {
      movementType = "supply";
      movementReason = `Abastecimiento desde ${sourceBranch.name}: ${stockDifference} unidades`;
    } else {
      movementType = "adjustment";
      movementReason = `Devolución a ${sourceBranch.name}: ${Math.abs(stockDifference)} unidades`;
    }
  } else {
    movementReason = `Asignación inicial desde ${sourceBranch.name}: ${newStock} unidades`;
  }

  if (reason?.trim()) {
    movementReason = reason.trim();
  }

  await tx.vehicleMovement.create({
    data: {
      vehicleId,
      productId,
      productName: await resolveVehicleProductName(tx, productId),
      quantity: stockDifference,
      stockBefore: currentStock,
      stockAfter: newStock,
      type: movementType,
      reason: movementReason,
      userId,
    },
  });

  return assignment;
}
