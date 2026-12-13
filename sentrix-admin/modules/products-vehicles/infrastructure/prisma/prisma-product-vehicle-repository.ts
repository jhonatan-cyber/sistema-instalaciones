import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";
import {
  resolveVehicleProductName,
  syncVehicleStockFromWarehouse,
  withdrawVehicleStock,
} from "@/modules/products-vehicles/infrastructure/services/VehicleStockService";
import { serializeProductVehicle } from "./product-vehicle-mapper";
import { consolidateVehicleDuplicateProducts } from "./vehicle-product-consolidation";
import type {
  ProductVehicleInput,
  ProductVehicleUpdateInput,
} from "../../domain/product-vehicle";
import type {
  ProductVehicleResponse,
  ProductVehicleListResponse,
} from "../../application/ports/product-vehicle-repository";

export { ProductVehicleInput, ProductVehicleUpdateInput };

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
      const warehouse = await tx.branch.findFirst({
        where: { type: "warehouse" },
      });

      if (!warehouse) {
        throw new Error("No se encontró el depósito central.");
      }

      const warehouseProduct = await tx.product.findFirst({
        where: {
          catalogProductId: currentAssignment.product.catalogProductId,
          branchId: warehouse.id,
        },
      });

      if (!warehouseProduct) {
        throw new Error("El producto no existe en el depósito central.");
      }

      if (stockDifference > 0 && warehouseProduct.stock < stockDifference) {
        throw new Error(
          `Stock insuficiente en depósito. Disponible: ${warehouseProduct.stock}`,
        );
      }

      await tx.product.update({
        where: { id: warehouseProduct.id },
        data: { stock: { decrement: stockDifference } },
      });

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
