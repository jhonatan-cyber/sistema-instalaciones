import {
  BranchAccessError,
  requireResourceBranchAccess,
} from "@/lib/server/branch-access";
import { requirePermission, isPermissionError } from "@/lib/api-permissions";
import { NextResponse } from "next/server";
import { z } from "zod";
import { PurchaseDomainError } from "@/modules/purchases/domain/errors";
import {
  getReceiptStatus,
  ReceivePurchaseSchema,
  validateReceiptQuantities,
} from "@/modules/purchases/domain/receive-purchase";
import { applyPurchaseStockAdjustments } from "@/modules/purchases/infrastructure/prisma/purchase-stock-adjustments";
import { createStockEntriesForPurchase } from "@/modules/purchases/infrastructure/prisma/purchase-stock-entries";
import { recordAuditEvent } from "@/modules/audit/infrastructure/prisma/audit-event";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const access = await requirePermission(request, "purchases", "edit");
  if (isPermissionError(access)) return access;

  try {
    const { id } = await params;
    await requireResourceBranchAccess(access, "purchase", id);
    const input = ReceivePurchaseSchema.parse(await request.json());
    const { prisma } = await import("@/lib/prisma");

    const result = await prisma.$transaction(
      async (tx) => {
        const purchase = await tx.purchase.findUnique({
          where: { id },
          include: { items: true, supplier: true },
        });
        if (!purchase)
          throw new PurchaseDomainError("Compra no encontrada", 404);
        if (!["borrador", "pendiente", "parcial"].includes(purchase.status)) {
          throw new PurchaseDomainError(
            "La compra no admite nuevas recepciones",
          );
        }

        validateReceiptQuantities(input, purchase.items);
        const receiptItems = input.items.map((receipt) => {
          const item = purchase.items.find(
            (candidate) => candidate.id === receipt.purchaseItemId,
          )!;
          return {
            ...item,
            quantity: receipt.quantity,
            subtotal: Number(item.price) * receipt.quantity,
          };
        });

        await applyPurchaseStockAdjustments(
          tx,
          receiptItems.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
            price: Number(item.price),
          })),
        );
        await createStockEntriesForPurchase(tx, {
          purchaseId: purchase.id,
          buyerUserId: purchase.buyerUserId,
          branchId: purchase.branchId,
          supplierName: purchase.supplier.name,
          paymentMethod: purchase.paymentMethod,
          total: Number(purchase.total),
          purchaseDate: new Date(),
          purchaseNotes: purchase.notes,
          items: receiptItems.map((item) => ({
            productId: item.productId,
            productCatalogId: item.productCatalogId,
            productName: item.productName,
            quantity: item.quantity,
            price: Number(item.price),
            subtotal: item.subtotal,
          })),
        });

        for (const receipt of input.items) {
          await tx.purchaseItem.update({
            where: { id: receipt.purchaseItemId },
            data: { receivedQuantity: { increment: receipt.quantity } },
          });
        }
        const items = purchase.items.map((item) => ({
          quantity: item.quantity,
          receivedQuantity:
            item.receivedQuantity +
            (input.items.find((receipt) => receipt.purchaseItemId === item.id)
              ?.quantity ?? 0),
        }));
        const updated = await tx.purchase.update({
          where: { id },
          data: { status: getReceiptStatus(items) },
          include: { items: true, supplier: true, buyer: true, branch: true },
        });
        await recordAuditEvent(tx, {
          entityType: "purchase",
          entityId: id,
          action: "receive",
          userId: access.userId,
          before: { status: purchase.status },
          after: { status: updated.status },
          metadata: { items: input.items },
        });
        return updated;
      },
      { isolationLevel: "Serializable" },
    );

    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof BranchAccessError)
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode },
      );
    if (error instanceof PurchaseDomainError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode },
      );
    }
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Datos de recepción inválidos" },
        { status: 400 },
      );
    }
    return NextResponse.json(
      { error: "Error al recibir la compra" },
      { status: 500 },
    );
  }
}
