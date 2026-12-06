import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { logger } from "@/lib/server/logger";
import { adjustProductStockWithPrisma } from "@/modules/inventory/interface/api/adjust-product-stock";
import { StockMovementService } from "@/modules/inventory/infrastructure/services/StockMovementService";
import { supplyVehicleStock } from "@/modules/products-vehicles/infrastructure/services/VehicleStockService";
import type {
  CreateWithdrawalInput,
  UpdateWithdrawalInput,
} from "../../domain/withdrawal";
import type {
  CreateWithdrawalRepository,
  UpdateWithdrawalRepository,
  WithdrawalQueryRepository,
  WithdrawalListResponse,
  WithdrawalResponse,
} from "../../application/ports/withdrawal-repository";

const WITHDRAWAL_SELECT = {
  id: true,
  date: true,
  productId: true,
  productName: true,
  quantity: true,
  reason: true,
  notes: true,
  userId: true,
  deliveredByUserId: true,
  branchId: true,
  status: true,
  createdAt: true,
  productCatalogId: true,
  product: {
    select: {
      name: true,
      code: true,
      unit: true,
    },
  },
  branch: {
    select: {
      id: true,
      name: true,
    },
  },
  user: {
    select: {
      firstName: true,
      lastName: true,
    },
  },
  deliveredByUser: {
    select: {
      firstName: true,
      lastName: true,
    },
  },
} as const;

type WithdrawalRecord = Prisma.WithdrawalGetPayload<{
  select: typeof WITHDRAWAL_SELECT;
}>;

function serializeWithdrawal(w: WithdrawalRecord): WithdrawalResponse {
  return {
    id: w.id,
    productId: w.productId,
    productCatalogId: w.productCatalogId ?? null,
    // El nombre congelado en el retiro gana sobre el nombre vigente: renombrar el
    // producto no debe reescribir el historial del kardex.
    productName: w.productName || w.product?.name || null,
    productCode: w.product?.code ?? null,
    productUnit: w.product?.unit ?? null,
    quantity: w.quantity,
    userId: w.userId,
    userName: w.user
      ? `${w.user.firstName} ${w.user.lastName}`
      : "Usuario no encontrado",
    deliveredByUserId: w.deliveredByUserId ?? null,
    deliveredByName: w.deliveredByUser
      ? `${w.deliveredByUser.firstName} ${w.deliveredByUser.lastName}`
      : null,
    reason: w.reason,
    notes: w.notes,
    branchId: w.branchId,
    branchName: w.branch?.name || null,
    branch: w.branch
      ? {
          id: w.branch.id,
          name: w.branch.name,
        }
      : null,
    status: w.status,
    date: w.date instanceof Date ? w.date.toISOString() : w.date,
    createdAt:
      w.createdAt instanceof Date ? w.createdAt.toISOString() : w.createdAt,
  };
}

export class PrismaWithdrawalQueryRepository implements WithdrawalQueryRepository {
  async list(params: {
    page?: number;
    limit?: number;
  }): Promise<WithdrawalListResponse> {
    const { page = 1, limit = 50 } = params;
    const skip = (page - 1) * limit;

    const [withdrawals, total] = await Promise.all([
      prisma.withdrawal.findMany({
        select: WITHDRAWAL_SELECT,
        orderBy: { date: "desc" },
        skip,
        take: limit,
      }),
      prisma.withdrawal.count(),
    ]);

    const data = withdrawals.map((w) => serializeWithdrawal(w));

    return {
      data,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
}

export class PrismaCreateWithdrawalRepository implements CreateWithdrawalRepository {
  async create(input: CreateWithdrawalInput): Promise<WithdrawalResponse> {
    for (const productData of input.products) {
      const product = await prisma.product.findUnique({
        where: { id: productData.productId },
        select: {
          id: true,
          catalogProductId: true,
          name: true,
          catalogProduct: { select: { name: true } },
        },
      });

      if (!product) {
        throw new Error(`Producto ${productData.productId} no encontrado`);
      }
    }

    // Validar que el receptor existe (cualquier rol: admin, operador, etc.)
    // para garantizar que el retiro registre al usuario que recibe.
    if (input.userId) {
      const receiver = await prisma.user.findUnique({
        where: { id: input.userId },
        select: { id: true, status: true },
      });
      if (!receiver) {
        throw new Error("Usuario receptor no encontrado");
      }
    }

    // 1. Retiro + descuento de stock en sucursal (transacción principal).
    // Esto siempre debe registrarse, sin importar el vehículo del receptor.
    const withdrawals = await prisma.$transaction(async (tx) => {
      const createdWithdrawals: WithdrawalRecord[] = [];
      const stockService = new StockMovementService(tx);

      for (const productData of input.products) {
        const productReference = await tx.product.findUnique({
          where: { id: productData.productId },
          select: {
            catalogProductId: true,
            name: true,
            catalogProduct: { select: { name: true } },
          },
        });
        const catalogId = productReference?.catalogProductId ?? null;

        const created = await tx.withdrawal.create({
          data: {
            productId: productData.productId,
            productCatalogId: catalogId,
            productName:
              productReference?.catalogProduct?.name ??
              productReference?.name ??
              null,
            quantity: productData.quantity,
            userId: input.userId,
            deliveredByUserId: input.deliveredByUserId ?? null,
            reason: input.reason,
            notes: input.notes || null,
            branchId: input.branchId,
            status: input.status || "completed",
            date: new Date(),
          },
          select: WITHDRAWAL_SELECT,
        });

        await stockService.adjustStock(
          catalogId ?? productData.productId,
          input.branchId,
          -productData.quantity,
          "withdrawal",
        );

        createdWithdrawals.push(created);
      }

      return createdWithdrawals;
    });

    // 2. Abastecimiento automático al vehículo del receptor (fuera de la
    // transacción principal para que un fallo aquí NUNCA anule el retiro).
    if (input.userId) {
      try {
        const receiverVehicle = await prisma.vehiculo.findFirst({
          where: {
            activo: true,
            operators: {
              some: { id: input.userId },
            },
          },
          select: { id: true, placa: true },
        });

        if (receiverVehicle) {
          const vehicleId = receiverVehicle.id;
          // Registrar al usuario que RECIBE en el movimiento del vehículo.
          const movementUserId = input.userId;
          const sourceBranch = input.branchId
            ? await prisma.branch.findUnique({
                where: { id: input.branchId },
                select: { name: true },
              })
            : null;
          const movementReason = sourceBranch?.name
            ? `Retiro de sucursal (${sourceBranch.name}) - ${input.reason}`
            : `Retiro de sucursal - ${input.reason}`;

          await prisma.$transaction(async (tx) => {
            for (const productData of input.products) {
              await supplyVehicleStock({
                tx,
                vehicleId,
                productId: productData.productId,
                quantity: productData.quantity,
                reason: movementReason,
                userId: movementUserId,
              });
            }
          });

          logger.info(
            `[WITHDRAWAL] Abastecimiento automatico aplicado al vehiculo ${receiverVehicle.placa} (${vehicleId}) para receptor ${input.userId}.`,
          );
        } else {
          logger.info(
            `[WITHDRAWAL] El receptor ${input.userId} no tiene vehiculo activo asignado. No se genero abastecimiento automatico.`,
          );
        }
      } catch (vehicleError) {
        // No revertir el retiro: el receptor ya quedó registrado.
        logger.error(
          "[WITHDRAWAL] No se pudo abastecer al vehiculo del receptor:",
          vehicleError,
        );
      }
    }

    const mainWithdrawal = withdrawals[0];

    return {
      ...serializeWithdrawal(mainWithdrawal),
      additionalWithdrawals: withdrawals
        .slice(1)
        .map((w) => serializeWithdrawal(w)),
    };
  }
}

export class PrismaUpdateWithdrawalRepository implements UpdateWithdrawalRepository {
  async getById(
    id: string,
  ): Promise<{ productId: string; quantity: number } | null> {
    const withdrawal = await prisma.withdrawal.findUnique({
      where: { id },
      select: { productId: true, quantity: true },
    });
    return withdrawal;
  }

  async update(
    id: string,
    input: UpdateWithdrawalInput,
  ): Promise<WithdrawalResponse> {
    const existingWithdrawal = await prisma.withdrawal.findUnique({
      where: { id },
      select: {
        id: true,
        productId: true,
        productCatalogId: true,
        quantity: true,
        branchId: true,
        status: true,
      },
    });

    if (!existingWithdrawal) {
      throw new Error("Retiro no encontrado");
    }

    if (input.products && input.products.length > 0) {
      for (const productData of input.products) {
        if (productData.productId) {
          const product = await prisma.product.findUnique({
            where: { id: productData.productId },
            select: { id: true, catalogProductId: true },
          });

          if (!product) {
            throw new Error(`Producto ${productData.productId} no encontrado`);
          }
        }
      }
    }

    const withdrawal = await prisma.$transaction(async (tx) => {
      const isCancelling =
        input.status?.toLowerCase() === "cancelled" &&
        existingWithdrawal.status.toLowerCase() !== "cancelled";

      const updated = await tx.withdrawal.update({
        where: { id },
        data: {
          reason: input.reason,
          notes: input.notes,
          userId: input.userId,
          status: input.status,
        },
        select: WITHDRAWAL_SELECT,
      });

      if (isCancelling) {
        const stockService = new StockMovementService(tx);
        await stockService.adjustStock(
          existingWithdrawal.productCatalogId ?? existingWithdrawal.productId,
          existingWithdrawal.branchId,
          existingWithdrawal.quantity,
          "withdrawal",
        );
      }

      if (!isCancelling && input.products && input.products.length > 0) {
        const productUpdate = input.products[0];
        if (productUpdate && productUpdate.productId) {
          const stockService = new StockMovementService(tx);

          if (existingWithdrawal.productId !== productUpdate.productId) {
            await stockService.adjustStock(
              existingWithdrawal.productId,
              existingWithdrawal.branchId,
              existingWithdrawal.quantity,
              "withdrawal",
            );
            const newProductReference = await tx.product.findUnique({
              where: { id: productUpdate.productId },
              select: {
                catalogProductId: true,
                name: true,
                catalogProduct: { select: { name: true } },
              },
            });
            const newCatalogId = newProductReference?.catalogProductId;
            if (newCatalogId) {
              await stockService.adjustStock(
                newCatalogId,
                existingWithdrawal.branchId,
                -(productUpdate.quantity || existingWithdrawal.quantity),
                "withdrawal",
              );
            }

            await tx.withdrawal.update({
              where: { id },
              data: {
                productId: productUpdate.productId,
                productCatalogId: newCatalogId ?? null,
                // El producto de la linea cambio: se vuelve a congelar el nombre.
                productName:
                  newProductReference?.catalogProduct?.name ??
                  newProductReference?.name ??
                  null,
                quantity: productUpdate.quantity || existingWithdrawal.quantity,
              },
            });
          } else if (
            productUpdate.quantity &&
            productUpdate.quantity !== existingWithdrawal.quantity
          ) {
            const quantityDiff =
              productUpdate.quantity - existingWithdrawal.quantity;

            await stockService.adjustStock(
              existingWithdrawal.productId,
              existingWithdrawal.branchId,
              -quantityDiff,
              "withdrawal",
            );

            await tx.withdrawal.update({
              where: { id },
              data: {
                quantity: productUpdate.quantity,
              },
            });
          }
        }
      }

      return updated;
    });

    return serializeWithdrawal(withdrawal);
  }
}
