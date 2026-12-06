import { logger } from "@/lib/server/logger";
import { prisma } from "@/lib/prisma";
import { adjustCatalogProductStock } from "@/modules/products-catalog/infrastructure/prisma/stock-movements";
import { triggerInventoryUpdate } from "@/modules/products-catalog/infrastructure/realtime/PusherInventoryPublisher";
import { createCompletedStockTransferWithPrisma } from "@/modules/inventory/interface/api/create-completed-stock-transfer";
import { StockEntryDomainError } from "../../domain/stock-entry";
import type { CreateStockEntryInput } from "../../domain/stock-entry";
import type {
  StockEntryQueryRepository,
  StockEntryCreateRepository,
  StockEntryByIdRepository,
  StockEntryListResponse,
  StockEntryResponse,
} from "../../application/ports/stock-entry-repository";

// Cast to access stockEntry model

export class PrismaStockEntryQueryRepository implements StockEntryQueryRepository {
  async list(params: {
    page?: number;
    limit?: number;
  }): Promise<StockEntryListResponse> {
    const { page = 1, limit = 50 } = params;
    const skip = (page - 1) * limit;

    const [stockEntries, total] = await Promise.all([
      prisma.stockEntry.findMany({
        include: {
          product: true,
          branch: true,
          user: {
            select: {
              firstName: true,
              lastName: true,
            },
          },
        },
        orderBy: { date: "desc" },
        skip,
        take: limit,
      }),
      prisma.stockEntry.count(),
    ]);

    const data = stockEntries.map((entry) => ({
      id: entry.id,
      productId: entry.productId,
      productName: entry.productName || entry.product?.name,
      productCatalogId: entry.productCatalogId,
      quantity: entry.quantity,
      userId: entry.userId,
      userName: entry.user
        ? `${entry.user.firstName} ${entry.user.lastName}`
        : "Usuario no encontrado",
      reason: entry.reason,
      notes: entry.notes,
      branchId: entry.branchId,
      branchName: entry.branch?.name || null,
      date: entry.date.toISOString(),
      createdAt: entry.createdAt.toISOString(),
    }));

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

export class PrismaStockEntryByIdRepository implements StockEntryByIdRepository {
  async getById(id: string): Promise<StockEntryResponse | null> {
    const entry = await prisma.stockEntry.findUnique({
      where: { id },
      include: {
        product: true,
        branch: true,
        user: {
          select: {
            firstName: true,
            lastName: true,
          },
        },
      },
    });

    if (!entry) {
      return null;
    }

    return {
      id: entry.id,
      productId: entry.productId,
      productName: entry.productName || entry.product?.name,
      productCatalogId: entry.productCatalogId,
      quantity: entry.quantity,
      userId: entry.userId,
      userName: entry.user
        ? `${entry.user.firstName} ${entry.user.lastName}`
        : "Usuario no encontrado",
      reason: entry.reason,
      notes: entry.notes,
      branchId: entry.branchId,
      branchName: entry.branch?.name || null,
      date: entry.date.toISOString(),
      createdAt: entry.createdAt.toISOString(),
    };
  }
}

export class PrismaStockEntryCreateRepository implements StockEntryCreateRepository {
  async create(input: CreateStockEntryInput): Promise<StockEntryResponse> {
    // Validate branchId is provided
    if (!input.branchId) {
      throw new StockEntryDomainError(
        "INVALID_BRANCH",
        "Debes seleccionar una sucursal para registrar la entrada de stock",
      );
    }

    // Verify product exists and belongs to the branch
    const productReference = await prisma.product.findUnique({
      where: { id: input.productId },
      select: {
        id: true,
        name: true,
        catalogProductId: true,
        branchId: true,
        supplierId: true,
        purchasePrice: true,
        salePrice: true,
        catalogProduct: { select: { name: true } },
      },
    });

    if (!productReference) {
      throw new StockEntryDomainError(
        "PRODUCT_NOT_FOUND",
        "Producto no encontrado",
      );
    }

    if (productReference.branchId !== input.branchId) {
      throw new StockEntryDomainError(
        "PRODUCT_BRANCH_MISMATCH",
        "El producto seleccionado no pertenece a la sucursal indicada",
      );
    }

    const stockEntry = await prisma.$transaction(async (tx) => {
      const destinationBranchId = input.branchId as string;
      let additionalNotes = "";
      let createdTransferId: string | null = null;
      let createdPurchaseId: string | null = null;
      const inventorySnapshot = await tx.product.findUnique({
        where: { id: input.productId },
        select: { stock: true },
      });

      if (!inventorySnapshot) {
        throw new StockEntryDomainError(
          "PRODUCT_NOT_FOUND",
          "Producto no encontrado",
        );
      }

      // Handle transfer logic
      if (input.reason === "transferencia") {
        if (!input.originBranchId) {
          throw new StockEntryDomainError(
            "MISSING_ORIGIN_BRANCH",
            "Debes seleccionar la sucursal de origen para registrar una transferencia",
          );
        }

        if (input.originBranchId === input.branchId) {
          throw new StockEntryDomainError(
            "SAME_BRANCH",
            "La sucursal de origen no puede ser la misma que la de destino",
          );
        }

        if (!productReference.catalogProductId) {
          throw new StockEntryDomainError(
            "MISSING_CATALOG_PRODUCT",
            "El producto seleccionado no tiene referencia de catalogo para registrar la transferencia",
          );
        }

        const originProduct = await tx.product.findFirst({
          where: {
            catalogProductId: productReference.catalogProductId,
            branchId: input.originBranchId,
          },
          select: { branch: { select: { name: true } } },
        });

        additionalNotes = ` [Traslado desde: ${originProduct?.branch?.name ?? "Sucursal origen"}]`;

        const transfer = await createCompletedStockTransferWithPrisma(tx, {
          fromBranchId: input.originBranchId,
          toBranchId: destinationBranchId,
          userId: input.userId,
          notes: input.notes?.trim()
            ? `Generada desde entrada de stock. ${input.notes.trim()}`
            : "Generada desde entrada de stock",
          items: [
            {
              catalogProductId: productReference.catalogProductId,
              quantity: input.quantity,
            },
          ],
          preferredDestinationProductId: input.productId,
        });

        createdTransferId = transfer.id;
      }

      // Create stock entry
      const created = await tx.stockEntry.create({
        data: {
          productId: input.productId,
          productCatalogId: productReference.catalogProductId ?? null,
          // El kardex congela el nombre: renombrar el producto no debe
          // reescribir movimientos ya registrados.
          productName:
            productReference.catalogProduct?.name ?? productReference.name,
          quantity: input.quantity,
          stockBefore: inventorySnapshot.stock,
          stockAfter: inventorySnapshot.stock + input.quantity,
          userId: input.userId,
          reason: input.reason,
          notes: (input.notes || "") + additionalNotes || null,
          branchId: input.branchId,
          date: new Date(),
        },
        include: {
          product: true,
          user: {
            select: {
              firstName: true,
              lastName: true,
            },
          },
        },
      });

      // Adjust product stock (except for transfers)
      if (input.reason !== "transferencia") {
        await adjustCatalogProductStock(tx, input.productId, input.quantity, {
          purchasePrice:
            input.reason === "compra" && input.purchasePrice !== undefined
              ? input.purchasePrice
              : undefined,
          salePrice:
            input.reason === "compra" && input.salePrice !== undefined
              ? input.salePrice
              : undefined,
        });
      }

      // Handle purchase logic
      if (input.reason === "compra") {
        const fallbackSupplier = await tx.supplier.findFirst({
          where: { name: { equals: "Compra directa", mode: "insensitive" } },
          select: { id: true },
        });

        const resolvedSupplierId =
          productReference.supplierId ??
          fallbackSupplier?.id ??
          (
            await tx.supplier.create({
              data: {
                name: "Compra directa",
                phone: "0000000",
                active: true,
              },
              select: { id: true },
            })
          ).id;

        const purchasePrice =
          input.purchasePrice ?? productReference.purchasePrice;
        const subtotal = Number(purchasePrice) * input.quantity;

        const purchase = await tx.purchase.create({
          data: {
            date: new Date(),
            supplierId: resolvedSupplierId,
            buyerUserId: input.userId,
            branchId: destinationBranchId,
            subtotal,
            tax: 0,
            total: subtotal,
            paymentMethod: input.paymentMethod ?? "efectivo",
            notes: input.notes?.trim()
              ? `Generada desde entrada de stock. ${input.notes.trim()}`
              : "Generada desde entrada de stock",
            status: "finalizado",
            items: {
              create: {
                productId: input.productId,
                productCatalogId: productReference.catalogProductId ?? null,
                productName:
                  productReference.catalogProduct?.name ??
                  productReference.name,
                quantity: input.quantity,
                price: purchasePrice,
                subtotal,
              },
            },
          },
          select: {
            id: true,
          },
        });

        await tx.supplier.update({
          where: { id: resolvedSupplierId },
          data: {
            totalPurchases: {
              increment: subtotal,
            },
          },
        });

        createdPurchaseId = purchase.id;
      }

      return {
        ...created,
        transferId: createdTransferId,
        purchaseId: createdPurchaseId,
      };
    });

    // Trigger inventory update event (outside transaction)
    try {
      await triggerInventoryUpdate({
        type: "stock_entry",
        productId: stockEntry.productId,
        branchId: stockEntry.branchId ?? undefined,
        message: `Stock actualizado para: ${stockEntry.product.name}`,
      });
    } catch (error) {
      // Log error but don't fail the entire operation
      logger.error("Error triggering inventory update:", error);
    }

    return {
      id: stockEntry.id,
      productId: stockEntry.productId,
      productName: stockEntry.product?.name,
      productCatalogId: stockEntry.productCatalogId,
      quantity: stockEntry.quantity,
      userId: stockEntry.userId,
      userName: stockEntry.user
        ? `${stockEntry.user.firstName} ${stockEntry.user.lastName}`
        : "Usuario no encontrado",
      reason: stockEntry.reason,
      notes: stockEntry.notes,
      branchId: stockEntry.branchId,
      branchName: null, // Branch not included in response after create
      date: stockEntry.date.toISOString(),
      createdAt: stockEntry.createdAt.toISOString(),
      transferId: stockEntry.transferId ?? null,
      purchaseId: stockEntry.purchaseId ?? null,
    };
  }
}
