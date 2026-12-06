import type { PrismaClient } from "@prisma/client";
import { adjustProductStockWithPrisma } from "@/modules/inventory/interface/api/adjust-product-stock";
import { SalesDomainError } from "../../domain/errors";
import {
  buildFullSaleUpdateData,
  type FullUpdateSaleInput,
} from "../../domain/update-sale";
import type { FullUpdateSaleRepository } from "../../application/ports/update-sale-repository";
import { presentSale } from "../../interface/presenters/sale-response";
import {
  registerSalePaymentsInMetadata,
  resolveCashIncomeField,
  recordPaymentMethodReclassification,
} from "@/modules/cash/domain/cash-income";
import type { SalePayment } from "../../domain/payments";
import {
  normalizeSalePayments,
  normalizeAndValidateSalePayments,
  summarizePaymentMethod,
} from "../../domain/payments";
import { replaceCashMovements } from "@/modules/cash/infrastructure/prisma/cash-movement";
import { InventoryDomainError } from "@/modules/inventory/domain/errors";

export class PrismaFullUpdateSaleRepository implements FullUpdateSaleRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async updateFull(input: FullUpdateSaleInput) {
    const id = input.id;

    // 1. Buscar venta existente con items incluidos
    const existingSale = await this.prisma.sale.findUnique({
      where: { id },
      include: {
        items: true,
      },
    });

    if (!existingSale) {
      throw new SalesDomainError("Venta no encontrada", 404);
    }

    if (input.branchId !== existingSale.branchId)
      throw new SalesDomainError("La sucursal no coincide con la venta", 400);
    // 2. Validar que la venta no esté cancelada
    if (existingSale.status === "cancelada") {
      throw new SalesDomainError("No se puede editar una venta cancelada", 400);
    }

    const retainedPayments =
      input.payments ??
      (Number(existingSale.total) === input.total &&
      (input.paymentMethod === undefined ||
        input.paymentMethod === existingSale.paymentMethod)
        ? (existingSale.payments as SalePayment[] | null | undefined)
        : undefined);
    const validatedPayments = normalizeAndValidateSalePayments(
      retainedPayments,
      input.total,
      input.paymentMethod ?? existingSale.paymentMethod ?? "efectivo",
    );
    input = {
      ...input,
      payments: validatedPayments,
      paymentMethod: summarizePaymentMethod(validatedPayments),
    };
    // 3. Preparar datos de actualización
    const { updateData, newItems } = buildFullSaleUpdateData(input);

    // Pre-calcular pagos para decidir si caja debe actualizarse (dentro de la transacción atómica)
    const oldTotal = existingSale.total;
    const newTotal = input.total;
    const oldPayments = normalizeSalePayments(
      existingSale.payments as SalePayment[] | null | undefined,
      Number(oldTotal),
      existingSale.paymentMethod || "efectivo",
    );
    const newPayments = normalizeSalePayments(
      input.payments,
      newTotal,
      input.paymentMethod,
    );
    const paymentsChanged =
      JSON.stringify(oldPayments) !== JSON.stringify(newPayments) ||
      Number(oldTotal) !== newTotal;

    const prisma = this.prisma;
    try {
      // 4. Ejecutar transacción ATÓMICA: venta + stock + caja + ledger en un solo commit
      // Si cualquier operación falla, TODO se hace rollback (Fase 2 - integridad)
      await prisma.$transaction(
        async (tx) => {
          // a. Fetch all involved products in a SINGLE batch query
          const productIds = [
            ...new Set([
              ...existingSale.items.map((i) => i.productId),
              ...input.items.map((i) => i.productId),
            ]),
          ];
          const products = await tx.product.findMany({
            where: { id: { in: productIds } },
            include: {
              catalogProduct: { select: { purchasePrice: true, name: true } },
            },
          });
          const productMap = new Map<
            string,
            {
              id: string;
              stock: number;
              name: string;
              unitCost: number
              branchId: string | null;
              active: boolean;
            }
          >();
          for (const p of products) {
            productMap.set(p.id, {
              id: p.id,
              stock: p.stock,
              branchId: p.branchId,
              active: p.active,
              name: p.catalogProduct?.name ?? p.name,
              unitCost: Number(
                p.catalogProduct?.purchasePrice ?? p.purchasePrice,
              ),
            });
          }

          // b. Validate every referenced product exists
          for (const newItem of input.items) {
            const product = productMap.get(newItem.productId);
            if (!product) {
              throw new SalesDomainError(
                `Producto ${newItem.productId} no encontrado`,
                400,
              );
            }
            if (product.branchId !== existingSale.branchId || !product.active)
              throw new SalesDomainError(
                "El producto no está activo en la sucursal de la venta",
                400,
              );
          }

          // c. Agrupar cantidades por producto (existentes y nuevas)
          const existingItemsQtyMap = new Map<string, number>();
          for (const item of existingSale.items) {
            existingItemsQtyMap.set(
              item.productId,
              (existingItemsQtyMap.get(item.productId) || 0) + item.quantity,
            );
          }

          const newItemsQtyMap = new Map<string, number>();
          for (const item of input.items) {
            newItemsQtyMap.set(
              item.productId,
              (newItemsQtyMap.get(item.productId) || 0) + item.quantity,
            );
          }

          // d. Validar stock solo para incrementos (delta positivo)
          // Esto evita re-descontar productos existentes al editar una venta.
          for (const [productId, newQty] of newItemsQtyMap) {
            const product = productMap.get(productId)!;
            const existingQty = existingItemsQtyMap.get(productId) || 0;
            const delta = newQty - existingQty;

            if (delta > 0 && product.stock < delta) {
              throw new SalesDomainError(
                `Stock insuficiente para el producto ${product.name}. Disponible: ${product.stock}, solicitado: ${delta}`,
                400,
              );
            }
          }

          // f. Identificar items a devolver, items a descontar y calcular deltas
          // - Items a devolver: productos que ya no estan en la nueva lista o tienen menos cantidad
          // - Items a descontar: productos nuevos o con mas cantidad que antes

          const itemsToReturn: { productId: string; quantity: number }[] = [];
          const itemsToDiscount: { productId: string; quantity: number }[] = [];

          // Determinar que devolver: productos que ya no estan o tienen menos cantidad
          for (const [productId, existingQty] of existingItemsQtyMap) {
            const newQty = newItemsQtyMap.get(productId) || 0;
            if (!newQty) {
              // Producto ya no esta en la venta, devolver todo el stock
              itemsToReturn.push({ productId, quantity: existingQty });
            } else if (newQty < existingQty) {
              // Cantidad reducida, devolver la diferencia
              itemsToReturn.push({ productId, quantity: existingQty - newQty });
            }
          }

          // Determinar que descontar: productos nuevos o con mas cantidad
          for (const [productId, newQty] of newItemsQtyMap) {
            const existingQty = existingItemsQtyMap.get(productId) || 0;
            if (!existingQty) {
              // Producto nuevo, descontar todo
              itemsToDiscount.push({ productId, quantity: newQty });
            } else if (newQty > existingQty) {
              // Cantidad aumentada, descontar la diferencia
              itemsToDiscount.push({
                productId,
                quantity: newQty - existingQty,
              });
            }
          }

          // g. Devolver stock de items que ya no están o tienen menos cantidad
          for (const item of itemsToReturn) {
            await adjustProductStockWithPrisma(tx, {
              productId: item.productId,
              delta: item.quantity, // delta positivo porque devolvemos stock
            });
          }

          // h. Descontar stock de items nuevos o con más cantidad
          for (const item of itemsToDiscount) {
            await adjustProductStockWithPrisma(tx, {
              productId: item.productId,
              delta: -item.quantity, // delta negativo porque descontamos stock
              branchId: existingSale.branchId,
              requireActive: true,
            });
          }

          // i. Eliminar SaleItems existentes
          await tx.saleItem.deleteMany({
            where: { saleId: id },
          });

          // j. Actualizar Sale con updateData y crear nuevos items.
          // Las lineas se recrean, asi que vuelven a congelar el costo vigente:
          // una venta editada representa una operacion nueva en el tiempo.
          const newItemsWithCost = newItems.map((newItem) => ({
            ...newItem,
            unitCost: productMap.get(newItem.productId)?.unitCost ?? 0,
            productName: productMap.get(newItem.productId)?.name ?? null,
          }));

          await tx.sale.update({
            where: { id },
            data: {
              ...updateData,
              items: {
                create: newItemsWithCost,
              },
            },
          });

          // k. Ajustar cashRecord y ledger ATÓMICAMENTE dentro de la misma transacción
          if (paymentsChanged) {
            const cashRecordId = existingSale.cashRecordId;

            if (cashRecordId) {
              // Fallback para tests legacy que no mockean tx.cashRecord
              const cashRecordDelegate =
                (tx as unknown as { cashRecord?: typeof prisma.cashRecord })
                  .cashRecord ?? prisma.cashRecord;
              const cashRecord = await cashRecordDelegate.findUnique({
                where: { id: cashRecordId },
              });

              if (cashRecord) {
                // Remover la venta de TODOS los buckets de método de pago anteriores
                let metadata = structuredClone(
                  (cashRecord.metadata as Record<string, unknown>) || {},
                );
                for (const payment of oldPayments) {
                  metadata = removeSaleFromPaymentMetadata(
                    metadata,
                    id,
                    payment.method,
                    payment.amount,
                  );
                }

                // Agregar la venta a los buckets de los nuevos pagos (por método)
                const { metadata: metadataWithNew, incomeIncrements } =
                  registerSalePaymentsInMetadata({
                    metadata,
                    payments: newPayments,
                    saleId: id,
                    clientName:
                      input.clientName || existingSale.clientName || "Cliente",
                    timestamp: new Date().toISOString(),
                  });

                // Trazabilidad para el cierre de caja: registrar la reclasificación
                let finalMetadata = metadataWithNew;
                if (
                  oldPayments.length === 1 &&
                  newPayments.length === 1 &&
                  oldPayments[0].method !== newPayments[0].method
                ) {
                  const { metadata: metadataWithReclass } =
                    recordPaymentMethodReclassification({
                      metadata: metadataWithNew,
                      saleId: id,
                      oldPaymentMethod: oldPayments[0].method,
                      newPaymentMethod: newPayments[0].method,
                      amount: newTotal,
                      timestamp: new Date().toISOString(),
                    });
                  finalMetadata = metadataWithReclass;
                }

                // Deltas netos por campo de ingreso: restar los montos viejos por método y sumar los nuevos
                const fieldDeltas: Record<string, number> = {};
                for (const payment of oldPayments) {
                  const field = resolveCashIncomeField(payment.method);
                  fieldDeltas[field] =
                    (fieldDeltas[field] || 0) - payment.amount;
                }
                for (const [field, amount] of Object.entries(
                  incomeIncrements,
                )) {
                  fieldDeltas[field] = (fieldDeltas[field] || 0) + amount;
                }
                const cashUpdate: Record<string, unknown> = {
                  closingBalance: { increment: newTotal - Number(oldTotal) },
                  metadata: finalMetadata,
                };
                for (const [field, delta] of Object.entries(fieldDeltas)) {
                  if (delta !== 0) {
                    cashUpdate[field] = { increment: delta };
                  }
                }

                await cashRecordDelegate.update({
                  where: { id: cashRecordId },
                  data: cashUpdate,
                });

                await replaceCashMovements(
                  tx,
                  "sale",
                  id,
                  newPayments.map((payment) => ({
                    idempotencyKey: `sale:${id}:${payment.method}:v${newTotal}`,
                    type: "sale",
                    direction: "IN",
                    amount: Number(payment.amount),
                    paymentMethod: payment.method,
                    cashRecordId,
                    branchId: existingSale.branchId,
                    userId: existingSale.sellerUserId,
                    metadata: {
                      edited: true,
                      totalBefore: Number(oldTotal),
                      totalAfter: newTotal,
                    },
                  })),
                );
              }
            }
          }
        },
        { timeout: 15000 },
      );
    } catch (error) {
      if (error instanceof InventoryDomainError)
        throw new SalesDomainError(error.message, 400);
      // Error de stock insuficiente dentro de la transaction
      if (error instanceof SalesDomainError) {
        throw error;
      }
      throw new SalesDomainError("Error al actualizar la venta", 500);
    }

    // 8. Buscar la venta actualizada con todos los includes
    const updatedSale = await this.prisma.sale.findUnique({
      where: { id },
      include: {
        client: true,
        seller: true,
        installer: true,
        items: {
          include: {
            product: true,
            productCatalog: true,
          },
        },
        convertedFrom: true,
      },
    });

    if (!updatedSale) {
      throw new SalesDomainError(
        "Venta no encontrada después de actualizar",
        404,
      );
    }

    // 9. Retornar la venta formateada
    return presentSale(updatedSale);
  }
}

/**
 * Remueve una venta del metadata de métodos de pago del cashRecord.
 * Se usa cuando se edita una venta y cambia el método de pago o el total.
 */
function removeSaleFromPaymentMetadata(
  metadata: unknown,
  saleId: string,
  paymentMethod: string,
  amount: number,
): Record<string, unknown> {
  const meta = structuredClone((metadata as Record<string, unknown>) || {});
  const paymentMethods = {
    ...((meta.paymentMethods as Record<string, unknown>) || {}),
  };
  const bucket = paymentMethods[paymentMethod] as
    | {
        total?: number;
        count?: number;
        sales?: Array<{ saleId: string }>;
      }
    | undefined;

  if (bucket) {
    const sales = (bucket.sales || []).filter((s) => s.saleId !== saleId);
    paymentMethods[paymentMethod] = {
      total: (bucket.total || 0) - amount,
      count: (bucket.count || 1) - 1,
      sales,
    };

    // Si no quedan ventas en este método, eliminar la entrada
    if (sales.length === 0) {
      delete paymentMethods[paymentMethod];
    }
  }

  return { ...meta, paymentMethods };
}
