import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { StockMovementService } from "@/modules/inventory/infrastructure/services/StockMovementService";
import { recordAuditEvent } from "@/modules/audit/infrastructure/prisma/audit-event";
import type { ProcessOrderRepository } from "../../application/ports/order-repository";
import {
  appendRegisteredByMetadata,
  parsePickupBranchIdFromNotes,
} from "./prisma-order-repository-helpers";

type ProcessOrderParams = Parameters<ProcessOrderRepository["process"]>[0];
type ProcessOrderResult = Awaited<
  ReturnType<ProcessOrderRepository["process"]>
>;

export class PrismaProcessOrderRepository implements ProcessOrderRepository {
  async process(params: ProcessOrderParams): Promise<ProcessOrderResult> {
    const {
      orderId,
      userId,
      branchId,
      paymentMethod,
      paymentReference,
      paymentNotes,
      tax,
    } = params;

    return prisma.$transaction(
      async (tx) => {
        const order = await tx.storeOrder.findUnique({
          where: { id: orderId },
          select: {
            id: true,
            code: true,
            status: true,
            paymentStatus: true,
            deliveryMethod: true,
            notes: true,
            subtotal: true,
            discount: true,
            tax: true,
            paymentMethod: true,
            paymentReference: true,
            paymentNotes: true,
          },
        });

        if (!order) throw new Error("El pedido no existe");
        if (order.status === "cancelled")
          throw new Error("No se puede procesar un pedido cancelado");
        if (order.status === "confirmed")
          throw new Error("El pedido ya fue procesado");

        const resolvedBranchId =
          order.deliveryMethod === "delivery"
            ? (branchId ?? null)
            : parsePickupBranchIdFromNotes(order.notes);

        if (!resolvedBranchId) {
          throw new Error(
            order.deliveryMethod === "delivery"
              ? "Debes seleccionar una sucursal/almacen para procesar el envio"
              : "El pedido no tiene sucursal de recojo configurada",
          );
        }

        const orderItems = await tx.storeOrderItem.findMany({
          where: { storeOrderId: orderId },
          select: {
            id: true,
            productId: true,
            productCatalogId: true,
            productCode: true,
            productName: true,
            quantity: true,
            subtotal: true,
          },
        });

        const stockService = new StockMovementService(tx);
        const registeredByUser = await tx.user.findUnique({
          where: { id: userId },
          select: { id: true, firstName: true, lastName: true },
        });

        const deliveredByItemId = new Map<
          string,
          { quantity: number; subtotal: number }
        >();
        const missingLines: string[] = [];
        let deliveredSubtotal = 0;

        for (const item of orderItems) {
          if (!item.productCatalogId) {
            throw new Error(
              `El pedido contiene un item sin productCatalogId (${item.productName}). Actualiza ese producto al nuevo catalogo.`,
            );
          }

          const branchProduct = await tx.product.findFirst({
            where: {
              branchId: resolvedBranchId,
              catalogProductId: item.productCatalogId,
              active: true,
            },
            select: { id: true, catalogProductId: true },
          });

          if (!branchProduct) {
            if (order.deliveryMethod === "pickup") {
              missingLines.push(`${item.productName}: sin stock`);
              continue;
            }

            throw new Error(
              `No se encontro el producto ${item.productName} en la sucursal seleccionada`,
            );
          }

          const stockSource = await tx.product.findFirst({
            where: {
              catalogProductId: item.productCatalogId,
              branchId: resolvedBranchId,
              active: true,
            },
            select: { stock: true },
          });

          const otherReservations = await tx.stockReservation.aggregate({
            where: {
              productCatalogId: item.productCatalogId,
              status: "active",
              expiresAt: { gt: new Date() },
              orderId: { not: orderId },
              OR: [{ branchId: resolvedBranchId }, { branchId: null }],
            },
            _sum: { quantity: true },
          });
          const availableStock = Math.max(
            0,
            (stockSource?.stock ?? 0) -
              Number(otherReservations._sum.quantity || 0),
          );
          const requestedQty = item.quantity;
          const deliveredQty =
            order.deliveryMethod === "pickup"
              ? Math.min(requestedQty, availableStock)
              : requestedQty;

          if (
            order.deliveryMethod === "delivery" &&
            availableStock < requestedQty
          ) {
            throw new Error(
              `Stock insuficiente para ${item.productName}. Disponible: ${availableStock}, requerido: ${requestedQty}. Aumenta el stock en inventario o ajusta el pedido.`,
            );
          }

          if (deliveredQty <= 0) {
            if (order.deliveryMethod === "pickup") {
              missingLines.push(
                `${item.productName}: solicitado ${requestedQty}, entregado 0`,
              );
              continue;
            }
            throw new Error(
              `Stock insuficiente para ${item.productName}. Aumenta el stock en inventario o ajusta el pedido.`,
            );
          }

          const unitPrice =
            requestedQty > 0 ? Number(item.subtotal) / requestedQty : 0;
          const deliveredLineSubtotal = unitPrice * deliveredQty;
          deliveredSubtotal += deliveredLineSubtotal;
          deliveredByItemId.set(item.id, {
            quantity: deliveredQty,
            subtotal: deliveredLineSubtotal,
          });

          if (
            order.deliveryMethod === "pickup" &&
            deliveredQty < requestedQty
          ) {
            missingLines.push(
              `${item.productName}: solicitado ${requestedQty}, entregado ${deliveredQty}`,
            );
          }

          const serializedCount = await tx.inventorySerial.count({
            where: { productId: branchProduct.id, branchId: resolvedBranchId },
          });
          if (serializedCount > 0) {
            const serials = await tx.inventorySerial.findMany({
              where: {
                productId: branchProduct.id,
                branchId: resolvedBranchId,
                OR: [{ status: "reserved", orderId }, { status: "available" }],
              },
              select: { id: true },
              take: deliveredQty,
            });
            if (serials.length < deliveredQty) {
              throw new Error(
                `Números de serie insuficientes para ${item.productName}`,
              );
            }
            await tx.inventorySerial.updateMany({
              where: { id: { in: serials.map((serial) => serial.id) } },
              data: { status: "sold", orderId },
            });
          }

          let lotRemaining = deliveredQty;
          const lots = await tx.inventoryLot.findMany({
            where: {
              productId: branchProduct.id,
              branchId: resolvedBranchId,
              status: "active",
              availableQuantity: { gt: 0 },
              OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
            },
            orderBy: [
              { expiresAt: { sort: "asc", nulls: "last" } },
              { createdAt: "asc" },
            ],
          });
          const trackedQuantity = lots.reduce(
            (sum, lot) => sum + lot.availableQuantity,
            0,
          );
          if (lots.length > 0 && trackedQuantity < deliveredQty) {
            throw new Error(
              `Cantidad insuficiente en lotes vigentes para ${item.productName}`,
            );
          }
          for (const lot of lots) {
            if (lotRemaining <= 0) break;
            const consumed = Math.min(lotRemaining, lot.availableQuantity);
            const nextAvailable = lot.availableQuantity - consumed;
            await tx.inventoryLot.update({
              where: { id: lot.id },
              data: {
                availableQuantity: nextAvailable,
                status: nextAvailable === 0 ? "depleted" : "active",
              },
            });
            lotRemaining -= consumed;
          }

          await tx.withdrawal.create({
            data: {
              productId: branchProduct.id,
              productCatalogId: branchProduct.catalogProductId,
              quantity: deliveredQty,
              userId,
              branchId: resolvedBranchId,
              reason: "VENTA WEB",
              notes: appendRegisteredByMetadata(
                `Retiro generado por pedido web ${order.code} (${order.id})`,
                registeredByUser,
              ),
              status: "completed",
              date: new Date(),
            },
          });

          await stockService.adjustStock(
            item.productCatalogId,
            resolvedBranchId,
            -deliveredQty,
            "withdrawal",
          );
        }

        if (deliveredByItemId.size === 0 || deliveredSubtotal <= 0) {
          throw new Error(
            "No hay stock disponible para procesar la entrega de este pedido",
          );
        }

        for (const item of orderItems) {
          const delivered = deliveredByItemId.get(item.id);
          if (!delivered) {
            await tx.storeOrderItem.delete({ where: { id: item.id } });
            continue;
          }

          if (
            delivered.quantity !== item.quantity ||
            delivered.subtotal !== Number(item.subtotal)
          ) {
            await tx.storeOrderItem.update({
              where: { id: item.id },
              data: {
                quantity: delivered.quantity,
                subtotal: delivered.subtotal,
              },
            });
          }
        }

        const nextTax = tax != null ? Math.max(0, tax) : Number(order.tax);
        const nextTotal = Math.max(
          0,
          deliveredSubtotal + nextTax - Number(order.discount),
        );
        const nextPaymentMethod = paymentMethod ?? order.paymentMethod;
        const shouldMarkPaid = order.paymentStatus !== "paid";
        const paidAt = shouldMarkPaid ? new Date() : null;
        const partialDeliveryNote =
          order.deliveryMethod === "pickup" && missingLines.length > 0
            ? `Entrega parcial por falta de stock: ${missingLines.join(" | ")}.`
            : null;
        const mergedPaymentNotes =
          [paymentNotes ?? order.paymentNotes, partialDeliveryNote]
            .filter(
              (value) => typeof value === "string" && value.trim().length > 0,
            )
            .join(" ")
            .trim() || null;

        await tx.storeOrder.update({
          where: { id: orderId },
          data: {
            subtotal: deliveredSubtotal,
            status: "confirmed",
            paymentStatus: shouldMarkPaid ? "paid" : order.paymentStatus,
            paymentMethod: nextPaymentMethod,
            tax: nextTax,
            total: nextTotal,
            paymentReference: paymentReference ?? order.paymentReference,
            paymentNotes: mergedPaymentNotes,
            paymentVerifiedBy: shouldMarkPaid ? "manual" : undefined,
            paidAt: shouldMarkPaid ? paidAt : undefined,
          },
        });

        await tx.stockReservation.updateMany({
          where: { orderId, status: "active" },
          data: { status: "consumed" },
        });
        await recordAuditEvent(tx, {
          entityType: "store_order",
          entityId: orderId,
          action: "process",
          userId,
          before: { status: order.status, paymentStatus: order.paymentStatus },
          after: {
            status: "confirmed",
            paymentStatus: shouldMarkPaid ? "paid" : order.paymentStatus,
          },
          metadata: { branchId: resolvedBranchId, deliveredSubtotal },
        });

        const latestPayment = await tx.storeOrderPayment.findFirst({
          where: { storeOrderId: orderId },
          orderBy: { createdAt: "desc" },
          select: { id: true, providerReference: true },
        });

        if (latestPayment) {
          await tx.storeOrderPayment.update({
            where: { id: latestPayment.id },
            data: {
              provider: nextPaymentMethod,
              status: shouldMarkPaid ? "paid" : "completed",
              providerReference:
                paymentReference ?? latestPayment.providerReference,
              verifiedBy: shouldMarkPaid ? "manual" : undefined,
              paidAt: shouldMarkPaid ? paidAt : undefined,
              amountExpected: nextTotal,
              amountPaid: nextTotal,
            },
          });
        }

        return {
          id: order.id,
          status: "confirmed",
          paymentStatus: shouldMarkPaid ? "paid" : order.paymentStatus,
          paymentMethod: nextPaymentMethod,
          tax: nextTax,
          total: nextTotal,
          paymentReference: paymentReference ?? order.paymentReference,
          paymentNotes: mergedPaymentNotes,
          paidAt: shouldMarkPaid ? paidAt : null,
        };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
  }
}
