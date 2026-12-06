import { logger } from "@/lib/server/logger";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";
import {
  resolveVehicleProductName,
  syncVehicleStockFromWarehouse,
  withdrawVehicleStock,
} from "@/modules/products-vehicles/infrastructure/services/VehicleStockService";
import type {
  ProductVehicleInput,
  ProductVehicleUpdateInput,
} from "../../domain/product-vehicle";
import type {
  ProductVehicleResponse,
  ProductVehicleListResponse,
} from "../../application/ports/product-vehicle-repository";

export { ProductVehicleInput, ProductVehicleUpdateInput };

const vehicleProductInclude = {
  product: { include: { category: true, brand: true } },
  vehicle: true,
  creator: true,
  updater: true,
} as const;

type VehicleProductWithIncludes = Prisma.VehicleProductGetPayload<{
  include: typeof vehicleProductInclude;
}>;

async function consolidateVehicleDuplicateProducts(
  vehicleId: string,
): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const assignments = await tx.vehicleProduct.findMany({
      where: { vehicleId },
      include: {
        product: {
          select: {
            id: true,
            catalogProductId: true,
          },
        },
      },
      orderBy: { createdAt: "asc" },
    });

    const grouped = new Map<string, typeof assignments>();
    for (const assignment of assignments) {
      const groupKey =
        assignment.product?.catalogProductId ?? assignment.productId;
      const group = grouped.get(groupKey) ?? [];
      group.push(assignment);
      grouped.set(groupKey, group);
    }

    for (const [, group] of grouped) {
      if (group.length <= 1) continue;

      const [keeper, ...duplicates] = group;
      const totalStock = group.reduce(
        (sum, item) => sum + (item.stock ?? 0),
        0,
      );

      await tx.vehicleProduct.update({
        where: { id: keeper.id },
        data: { stock: totalStock },
      });

      await tx.vehicleProduct.deleteMany({
        where: { id: { in: duplicates.map((d) => d.id) } },
      });

      logger.info(
        `[VEHICLE_PRODUCTS] Consolidado ${duplicates.length} duplicado(s) en vehículo ${vehicleId} para catálogo ${keeper.product?.catalogProductId ?? keeper.productId}.`,
      );
    }
  });
}

function serializeProductVehicle(
  assignment: unknown,
): ProductVehicleResponse | null {
  // ponytail: cast único por la assignability no reflexiva de GetPayload
  const a = assignment as VehicleProductWithIncludes;
  if (!a) return null;

  return {
    id: a.id,
    vehicleId: a.vehicleId,
    productId: a.productId,
    stock: a.stock,
    createdAt: a.createdAt.toISOString(),
    updatedAt: a.updatedAt.toISOString(),
    createdBy: a.createdBy ?? undefined,
    updatedBy: a.updatedBy ?? undefined,
    product: a.product
      ? {
          id: a.product.id,
          name: a.product.name,
          code: a.product.code,
          description: a.product.description ?? null,
          photo: a.product.photo ?? null,
          unit: a.product.unit ?? null,
          brand: a.product.brandText ?? a.product.brand?.name ?? null,
          stock: a.product.stock,
          category: a.product.category
            ? {
                id: a.product.category.id,
                name: a.product.category.name,
              }
            : null,
        }
      : undefined,
    // ponytail: modelo `Vehiculo` usa marca/modelo/placa; port espera name/plate
    vehicle: a.vehicle
      ? {
          id: a.vehicle.id,
          name: [a.vehicle.marca, a.vehicle.modelo].filter(Boolean).join(" "),
          plate: a.vehicle.placa ?? null,
        }
      : undefined,
    // ponytail: User no tiene `name`; el runtime anterior con any emitía `name: undefined`
    creator: a.creator
      ? {
          id: a.creator.id,
          name: `${a.creator.firstName} ${a.creator.lastName}`.trim(),
        }
      : null,
    updater: a.updater
      ? {
          id: a.updater.id,
          name: `${a.updater.firstName} ${a.updater.lastName}`.trim(),
        }
      : null,
  };
}

export class PrismaListProductVehicleRepository {
  async list(params: {
    vehicleId?: string;
    page?: number;
    limit?: number;
  }): Promise<ProductVehicleListResponse> {
    const { vehicleId, page = 1, limit = 50 } = params;

    const pageNum = typeof page === "string" ? parseInt(page) : page;
    const limitNum = typeof limit === "string" ? parseInt(limit) : limit;
    const skip = (pageNum - 1) * limitNum;

    const where: Prisma.VehicleProductWhereInput = vehicleId
      ? { vehicleId }
      : {};

    if (vehicleId) {
      await consolidateVehicleDuplicateProducts(vehicleId);
    }

    const [total, assignments] = await Promise.all([
      prisma.vehicleProduct.count({ where }),
      prisma.vehicleProduct.findMany({
        where,
        include: {
          product: {
            include: {
              category: true,
              brand: true,
            },
          },
          vehicle: true,
          creator: true,
          updater: true,
        },
        orderBy: {
          product: {
            name: "asc",
          },
        },
        skip,
        take: limitNum,
      }),
    ]);

    return {
      data: assignments
        .map(serializeProductVehicle)
        .filter(Boolean) as ProductVehicleResponse[],
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum),
      },
    };
  }
}

export class PrismaGetProductVehicleRepository {
  async getById(id: string): Promise<ProductVehicleResponse | null> {
    const assignment = await prisma.vehicleProduct.findUnique({
      where: { id },
      include: {
        product: {
          include: {
            category: true,
            brand: true,
          },
        },
        vehicle: true,
        creator: true,
        updater: true,
      },
    });

    return serializeProductVehicle(assignment);
  }

  async getByVehicleAndProduct(
    vehicleId: string,
    productId: string,
  ): Promise<ProductVehicleResponse | null> {
    const assignment = await prisma.vehicleProduct.findUnique({
      where: {
        vehicleId_productId: {
          vehicleId,
          productId,
        },
      },
      include: {
        product: {
          include: {
            category: true,
            brand: true,
          },
        },
        vehicle: true,
        creator: true,
        updater: true,
      },
    });

    return serializeProductVehicle(assignment);
  }
}

export class PrismaCreateProductVehicleRepository {
  async create(input: ProductVehicleInput): Promise<ProductVehicleResponse> {
    const { vehicleId, productId, stock, createdBy, sourceBranchId, reason } =
      input;

    const existingAssignment = await prisma.vehicleProduct.findUnique({
      where: {
        vehicleId_productId: {
          vehicleId,
          productId,
        },
      },
      select: { stock: true },
    });

    const targetStock = (existingAssignment?.stock ?? 0) + stock;

    const result = await prisma.$transaction((tx) =>
      syncVehicleStockFromWarehouse({
        tx,
        vehicleId,
        productId,
        newStock: targetStock,
        userId: createdBy ?? "",
        sourceBranchId: sourceBranchId ?? null,
        reason: reason ?? null,
      }),
    );

    return serializeProductVehicle(result) as ProductVehicleResponse;
  }
}

export class PrismaUpdateProductVehicleRepository {
  async update(
    id: string,
    input: ProductVehicleUpdateInput,
  ): Promise<ProductVehicleResponse> {
    const { stock, updatedBy } = input;

    const currentAssignment = await prisma.vehicleProduct.findUnique({
      where: { id },
      include: { product: true },
    });

    if (!currentAssignment) {
      throw new Error("Asignación no encontrada");
    }

    const newStock = stock ?? currentAssignment.stock;
    const stockDifference = newStock - currentAssignment.stock;

    if (stockDifference === 0) {
      const assignment = await prisma.vehicleProduct.findUnique({
        where: { id },
        include: {
          product: {
            include: {
              category: true,
              brand: true,
            },
          },
          vehicle: true,
          creator: true,
          updater: true,
        },
      });
      return serializeProductVehicle(assignment) as ProductVehicleResponse;
    }

    const result = await prisma.$transaction(async (tx) => {
      // 1. Identify warehouse
      const warehouse = await tx.branch.findFirst({
        where: { type: "warehouse" },
      });

      if (!warehouse) {
        throw new Error("No se encontró el depósito central.");
      }

      // 2. Find product in warehouse
      const warehouseProduct = await tx.product.findFirst({
        where: {
          catalogProductId: currentAssignment.product.catalogProductId,
          branchId: warehouse.id,
        },
      });

      if (!warehouseProduct) {
        throw new Error("El producto no existe en el depósito central.");
      }

      // 3. Validate stock if adding to vehicle
      if (stockDifference > 0 && warehouseProduct.stock < stockDifference) {
        throw new Error(
          `Stock insuficiente en depósito. Disponible: ${warehouseProduct.stock}`,
        );
      }

      // 4. Adjust warehouse
      await tx.product.update({
        where: { id: warehouseProduct.id },
        data: { stock: { decrement: stockDifference } },
      });

      // 5. Update vehicle
      const updated = await tx.vehicleProduct.update({
        where: { id },
        data: { stock: newStock, updatedBy: updatedBy },
        include: {
          product: {
            include: {
              category: true,
              brand: true,
            },
          },
          vehicle: true,
          creator: true,
          updater: true,
        },
      });

      // 6. Record movement
      await tx.vehicleMovement.create({
        data: {
          vehicleId: currentAssignment.vehicleId,
          productId: currentAssignment.productId,
          productName: await resolveVehicleProductName(
            tx,
            currentAssignment.productId,
          ),
          quantity: stockDifference,
          stockBefore: currentAssignment.stock,
          stockAfter: newStock,
          type: stockDifference > 0 ? "supply" : "adjustment",
          reason:
            stockDifference > 0
              ? `Abastecimiento: ${stockDifference}`
              : `Devolución: ${Math.abs(stockDifference)}`,
          userId: updatedBy,
        },
      });

      return updated;
    });

    return serializeProductVehicle(result) as ProductVehicleResponse;
  }
}

export class PrismaDeleteProductVehicleRepository {
  async delete(id: string): Promise<{ ok: boolean }> {
    await prisma.$transaction(async (tx) => {
      const currentAssignment = await tx.vehicleProduct.findUnique({
        where: { id },
        include: { product: true },
      });

      if (!currentAssignment) {
        throw new Error("Asignación no encontrada");
      }

      // 1. Return stock to warehouse if vehicle had anything
      if (currentAssignment.stock > 0) {
        const warehouse = await tx.branch.findFirst({
          where: { type: "warehouse" },
        });
        if (warehouse) {
          const warehouseProduct = await tx.product.findFirst({
            where: {
              catalogProductId: currentAssignment.product.catalogProductId,
              branchId: warehouse.id,
            },
          });

          if (warehouseProduct) {
            await tx.product.update({
              where: { id: warehouseProduct.id },
              data: { stock: { increment: currentAssignment.stock } },
            });

            // Record return movement
            await tx.vehicleMovement.create({
              data: {
                vehicleId: currentAssignment.vehicleId,
                productId: currentAssignment.productId,
                productName: await resolveVehicleProductName(
                  tx,
                  currentAssignment.productId,
                ),
                quantity: -currentAssignment.stock,
                stockBefore: currentAssignment.stock,
                stockAfter: 0,
                type: "removal",
                reason:
                  "Eliminación de producto del vehículo - Stock devuelto a depósito",
              },
            });
          }
        }
      }

      // 2. Delete assignment
      await tx.vehicleProduct.delete({ where: { id } });
    });

    return { ok: true };
  }
}

export class PrismaWithdrawProductVehicleRepository {
  async withdraw(input: {
    vehicleId: string;
    productId: string;
    quantity: number;
    reason?: string;
    installationId?: string;
    userId: string;
  }): Promise<ProductVehicleResponse> {
    const { vehicleId, productId, quantity, reason, installationId, userId } =
      input;

    const result = await prisma.$transaction((tx) =>
      withdrawVehicleStock({
        tx,
        vehicleId,
        productId,
        quantity,
        reason,
        installationId,
        userId,
      }),
    );

    return serializeProductVehicle(result) as ProductVehicleResponse;
  }
}
