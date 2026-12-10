import type { Prisma, PrismaClient } from "@prisma/client";
import { PurchaseSchema } from "@/modules/purchases/application/validations/purchase";
import { PurchaseDomainError } from "../../domain/errors";
import {
  isUuidLike,
  type CreatePurchaseInput,
} from "../../domain/create-purchase";
import type { UpdatePurchaseRepository } from "../../application/ports/update-purchase-repository";
import {
  applyPurchaseStockAdjustments,
  revertPurchaseStockAdjustments,
  resolvePurchaseItemsForBranch,
} from "./purchase-stock-adjustments";
import {
  createStockEntriesForPurchase,
  deleteStockEntriesForPurchase,
} from "./purchase-stock-entries";
import { replaceCashMovements } from "@/modules/cash/infrastructure/prisma/cash-movement";
import {
  hasCashEffect,
  hasStockEffect,
} from "../../domain/purchase-state-machine";

export class PrismaUpdatePurchaseRepository implements UpdatePurchaseRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async update(id: string, input: CreatePurchaseInput) {
    const supplierId = await this.resolveSupplierId(input);
    const purchaseData = { ...input, supplierId };
    const validation = PurchaseSchema.safeParse(purchaseData);

    if (!validation.success) {
      throw new PurchaseDomainError(
        "Datos inválidos",
        400,
        validation.error.format(),
      );
    }

    const {
      date,
      buyerUserId,
      branchId,
      items,
      subtotal,
      tax,
      total,
      paymentMethod,
      notes,
      status,
    } = validation.data;

    const updatedPurchase = await this.prisma.$transaction(async (tx) => {
      const oldPurchase = await tx.purchase.findUnique({
        where: { id },
        include: { items: true },
      });

      if (!oldPurchase) {
        throw new PurchaseDomainError("Compra no encontrada", 404);
      }

      // Determine if old status had stock/cash effects
      const oldHadEffects = hasStockEffect(oldPurchase.status);

      if (oldHadEffects) {
        await revertPurchaseStockAdjustments(
          tx,
          oldPurchase.items.map((item) => ({
            productId: item.productId,
            quantity: item.receivedQuantity ?? item.quantity,
          })),
        );
        await deleteStockEntriesForPurchase(tx, id);

        await tx.supplier.update({
          where: { id: oldPurchase.supplierId },
          data: { totalPurchases: { decrement: oldPurchase.total } },
        });
      }

      await tx.purchaseItem.deleteMany({
        where: { purchaseId: id },
      });

      const resolvedItems = await resolvePurchaseItemsForBranch(
        tx,
        items,
        branchId,
      );

      const newHasEffects = hasStockEffect(status);
      const purchase = await tx.purchase.update({
        where: { id },
        data: {
          date: new Date(date),
          supplierId,
          buyerUserId,
          branchId,
          subtotal,
          tax,
          total,
          paymentMethod,
          notes,
          status,
          items: {
            create: resolvedItems.map((item) => ({
              productId: item.productId,
              productCatalogId: item.productCatalogId,
              productName: item.productName,
              quantity: item.quantity,
              receivedQuantity: newHasEffects ? item.quantity : 0,
              price: item.price,
              subtotal: item.subtotal,
            })),
          },
        },
        include: {
          supplier: true,
          buyer: true,
          branch: true,
          items: {
            include: {
              product: true,
              productCatalog: true,
            },
          },
        },
      });

      // Determine if new status has stock/cash effects
      if (newHasEffects) {
        await applyPurchaseStockAdjustments(tx, resolvedItems);
        await createStockEntriesForPurchase(tx, {
          purchaseId: purchase.id,
          buyerUserId,
          branchId,
          supplierName: purchase.supplier?.name ?? "Proveedor no especificado",
          paymentMethod,
          total,
          purchaseDate: new Date(date),
          purchaseNotes: notes,
          items: resolvedItems.map((item) => ({
            productId: item.productId,
            productCatalogId: item.productCatalogId ?? null,
            productName: item.productName,
            quantity: item.quantity,
            price: item.price,
            subtotal: item.subtotal,
          })),
        });

        await tx.supplier.update({
          where: { id: supplierId },
          data: { totalPurchases: { increment: total } },
        });
      } else {
        await deleteStockEntriesForPurchase(tx, purchase.id);
      }

      await this.syncPurchaseLedgerMovement(tx, {
        purchaseId: purchase.id,
        branchId,
        buyerUserId,
        paymentMethod,
        total,
        status,
        date,
      });

      return purchase;
    });

    return { ...updatedPurchase, cashRecordUpdated: false };
  }

  private async syncPurchaseLedgerMovement(
    tx: Prisma.TransactionClient,
    input: {
      purchaseId: string;
      branchId?: string | null;
      buyerUserId?: string | null;
      paymentMethod?: string | null;
      total: number;
      status?: string | null;
      date?: string | Date | null;
    },
  ) {
    const movements = !hasCashEffect(input.status)
      ? []
      : [
          {
            idempotencyKey: `purchase:${input.purchaseId}:v${Number(input.total)}`,
            type: "purchase" as const,
            direction: "OUT" as const,
            amount: Number(input.total),
            paymentMethod: input.paymentMethod ?? "efectivo",
            branchId: input.branchId ?? null,
            userId: input.buyerUserId ?? null,
            metadata: {
              purchaseDate: input.date
                ? new Date(input.date).toISOString()
                : null,
            },
          },
        ];

    if (!input.branchId) {
      return;
    }

    const openCashRecord = await tx.cashRecord.findFirst({
      where: {
        branchId: input.branchId,
        status: "open",
      },
    });
    if (!openCashRecord) return;

    await replaceCashMovements(
      tx,
      "purchase",
      input.purchaseId,
      movements.map((movement) => ({
        ...movement,
        cashRecordId: openCashRecord.id,
      })),
    );
  }

  private async resolveSupplierId(input: CreatePurchaseInput) {
    if (isUuidLike(input.supplierId)) {
      return input.supplierId;
    }

    const existingSupplier = await this.prisma.supplier.findFirst({
      where: { name: { equals: input.supplierId, mode: "insensitive" } },
    });

    if (existingSupplier) {
      return existingSupplier.id;
    }

    const newSupplier = await this.prisma.supplier.create({
      data: {
        name: input.supplierId,
        phone: input.supplierPhone || "",
        active: true,
      },
    });

    return newSupplier.id;
  }
}
