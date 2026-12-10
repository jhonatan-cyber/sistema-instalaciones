import type { Prisma, PrismaClient } from "@prisma/client";
import { PurchaseSchema } from "@/modules/purchases/application/validations/purchase";
import { PurchaseDomainError } from "../../domain/errors";
import {
  isUuidLike,
  type CreatePurchaseInput,
} from "../../domain/create-purchase";
import type { CreatePurchaseRepository } from "../../application/ports/create-purchase-repository";
import {
  applyPurchaseStockAdjustments,
  resolvePurchaseItemsForBranch,
} from "./purchase-stock-adjustments";
import { createStockEntriesForPurchase } from "./purchase-stock-entries";
import { postCashMovement } from "@/modules/cash/infrastructure/prisma/cash-movement";
import {
  hasCashEffect,
  hasStockEffect,
} from "../../domain/purchase-state-machine";

export class PrismaCreatePurchaseRepository implements CreatePurchaseRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async create(input: CreatePurchaseInput) {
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

    const stockEffect = hasStockEffect(status);
    const purchase = await this.prisma.$transaction(async (tx) => {
      const resolvedItems = await resolvePurchaseItemsForBranch(
        tx,
        items,
        branchId,
      );

      const newPurchase = await tx.purchase.create({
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
              receivedQuantity: stockEffect ? item.quantity : 0,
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

      // Borrador: no stock/cash effects. recibida/parcial: apply stock + cash.
      // cancelada/anulada: no effects. pagada/finalizado: already received.
      const hasEffects = stockEffect;

      if (hasEffects) {
        await applyPurchaseStockAdjustments(tx, resolvedItems);

        await createStockEntriesForPurchase(tx, {
          purchaseId: newPurchase.id,
          buyerUserId,
          branchId,
          supplierName:
            newPurchase.supplier?.name ?? "Proveedor no especificado",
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

        if (hasCashEffect(status))
          await this.postPurchaseLedgerMovement(tx, {
            purchaseId: newPurchase.id,
            branchId,
            buyerUserId,
            paymentMethod,
            total,
            status,
            date,
          });

        await tx.supplier.update({
          where: { id: supplierId },
          data: {
            totalPurchases: { increment: total },
          },
        });
      }

      return newPurchase;
    });

    return {
      ...purchase,
      cashRecordUpdated: false,
    };
  }

  private async postPurchaseLedgerMovement(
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
    if (input.status === "cancelada") return;
    if (!input.branchId) return;

    const openCashRecord = await tx.cashRecord.findFirst({
      where: {
        branchId: input.branchId,
        status: "open",
      },
    });
    if (!openCashRecord) return;

    await postCashMovement(tx, {
      idempotencyKey: `purchase:${input.purchaseId}:v${Number(input.total)}`,
      type: "purchase",
      direction: "OUT",
      amount: Number(input.total),
      paymentMethod: input.paymentMethod ?? "efectivo",
      cashRecordId: openCashRecord.id,
      branchId: input.branchId,
      userId: input.buyerUserId ?? null,
      referenceType: "purchase",
      referenceId: input.purchaseId,
      metadata: {
        purchaseDate: input.date ? new Date(input.date).toISOString() : null,
      },
    });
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
