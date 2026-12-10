import {
  Prisma,
  StoreOrder,
  StoreOrderItem,
  StoreOrderPayment,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getReservationExpiry } from "@/modules/inventory/domain/stock-reservation";
import {
  assertValidOrderInput,
  buildOrderLines,
  calculateOrderTotal,
  OrderInput,
} from "../../domain/order";
import type {
  CreateOrderRepository,
  OrderResponse,
} from "../../application/ports/order-repository";
import {
  generateStoreOrderCode,
  mapOrder,
  MAX_STORE_ORDER_CODE_ATTEMPTS,
  parsePickupBranchIdFromNotes,
} from "./prisma-order-repository-helpers";
import { saveOrderVoucherImage } from "./prisma-order-voucher-image";

export class PrismaCreateOrderRepository implements CreateOrderRepository {
  async create(input: OrderInput): Promise<OrderResponse> {
    assertValidOrderInput(input);

    if (input.idempotencyKey) {
      const existingOrder = await prisma.storeOrder.findUnique({
        where: { idempotencyKey: input.idempotencyKey },
        include: {
          items: { orderBy: { createdAt: "asc" } },
          payments: { orderBy: { createdAt: "desc" } },
        },
      });
      if (existingOrder) return mapOrder(existingOrder);
    }

    const uniqueProductIds = [
      ...new Set(input.items.map((item) => item.productId)),
    ];

    const catalogProducts = await prisma.productCatalog.findMany({
      where: {
        id: { in: uniqueProductIds },
        active: true,
        category: {
          is: { active: true },
        },
      },
      include: {
        category: true,
        inventories: { where: { status: "active" } },
      },
    });

    // Build order lines using the same installer/technician price shown in the storefront.
    const lines = buildOrderLines(
      input,
      catalogProducts.map((product) => ({
        ...product,
        salePrice: Number(product.salePrice),
      })),
      {
        enforceStock: false,
      },
    );

    // Calculate totals
    const calculation = calculateOrderTotal(lines, input.tax, input.discount);
    const hasVoucherImage = Boolean(input.voucherImage);
    const voucherMetadata = input.voucherImage
      ? `Voucher adjunto: ${input.voucherImage.fileName} (${input.voucherImage.mimeType}, ${Math.round(input.voucherImage.size / 1024)} KB).`
      : null;

    let order:
      | (StoreOrder & {
          items: StoreOrderItem[];
          payments: StoreOrderPayment[];
        })
      | null = null;

    for (
      let attempt = 0;
      attempt < MAX_STORE_ORDER_CODE_ATTEMPTS;
      attempt += 1
    ) {
      const storeOrderCode = generateStoreOrderCode();

      try {
        // Create order without mutating stock. Stock will be assigned later when the
        // order is processed and the source inventory is chosen explicitly.
        const voucherImageUrl = input.voucherImage
          ? await saveOrderVoucherImage({
              fileName: input.voucherImage.fileName,
              mimeType: input.voucherImage.mimeType,
              dataBase64: input.voucherImage.dataBase64,
              orderCode: storeOrderCode,
            })
          : null;

        const voucherMetadataFull = input.voucherImage
          ? [
              voucherMetadata,
              voucherImageUrl ? `[voucher_image_url:${voucherImageUrl}]` : null,
            ]
              .filter(Boolean)
              .join(" ")
          : null;

        order = await prisma.$transaction(
          async (tx) => {
            const expiredReservations = await tx.stockReservation.findMany({
              where: { status: "active", expiresAt: { lte: new Date() } },
              select: { orderId: true },
            });
            const expiredOrderIds = [
              ...new Set(
                expiredReservations.map((reservation) => reservation.orderId),
              ),
            ];
            if (expiredOrderIds.length) {
              await tx.stockReservation.updateMany({
                where: { status: "active", expiresAt: { lte: new Date() } },
                data: { status: "expired" },
              });
              await tx.inventorySerial.updateMany({
                where: { status: "reserved", orderId: { in: expiredOrderIds } },
                data: { status: "available", orderId: null },
              });
            }
            const createdOrder = await tx.storeOrder.create({
              data: {
                idempotencyKey: input.idempotencyKey ?? null,
                code: storeOrderCode,
                customerName: input.customer.name,
                customerEmail: input.customer.email.toLowerCase(),
                customerPhone: input.customer.phone,
                customerAddress: input.customer.address,
                subtotal: calculation.subtotal,
                tax: calculation.tax,
                discount: calculation.discount,
                total: calculation.total,
                status: "pending",
                deliveryMethod: input.deliveryMethod,
                paymentMethod: input.paymentMethod,
                paymentStatus: hasVoucherImage
                  ? "manual_review"
                  : "pending_payment",
                notes: input.notes ?? null,
                voucherImageUrl: voucherImageUrl,
                paymentNotes:
                  input.paymentMethod === "qr"
                    ? [
                        voucherMetadataFull,
                        "Pago QR pendiente de generación y confirmación.",
                      ]
                        .filter(Boolean)
                        .join(" ")
                    : voucherMetadataFull,
                payments: {
                  create: {
                    provider:
                      input.paymentMethod === "qr"
                        ? "bisa_qr"
                        : input.paymentMethod,
                    amountExpected: calculation.total,
                    status:
                      input.paymentMethod === "qr"
                        ? hasVoucherImage
                          ? "manual_review"
                          : "pending_qr"
                        : "pending_payment",
                    verifiedBy: null,
                  },
                },
                items: {
                  create: lines.map((line) => ({
                    productId: null,
                    productCatalogId: line.productCatalogId,
                    productCode: line.productCode,
                    productName: line.productName,
                    productPhoto: line.productPhoto,
                    productPrice: line.unitPrice,
                    quantity: line.quantity,
                    subtotal: line.subtotal,
                  })),
                },
              },
            });

            const reloadedOrder = await tx.storeOrder.findUnique({
              where: { id: createdOrder.id },
              include: {
                items: { orderBy: { createdAt: "asc" } },
                payments: { orderBy: { createdAt: "desc" } },
              },
            });

            if (!reloadedOrder) {
              throw new Error("No se pudo recuperar la orden creada");
            }

            const reservationBranchId =
              input.deliveryMethod === "pickup"
                ? parsePickupBranchIdFromNotes(input.notes)
                : null;
            const expiresAt = getReservationExpiry();
            for (const item of reloadedOrder.items) {
              if (!item.productCatalogId)
                throw new Error(`Producto sin catálogo: ${item.productName}`);
              const products = await tx.product.findMany({
                where: {
                  catalogProductId: item.productCatalogId,
                  active: true,
                  ...(reservationBranchId
                    ? { branchId: reservationBranchId }
                    : {}),
                },
                select: { id: true, stock: true },
              });
              const physicalStock = products.reduce(
                (sum, product) => sum + product.stock,
                0,
              );
              const reserved = await tx.stockReservation.aggregate({
                where: {
                  productCatalogId: item.productCatalogId,
                  status: "active",
                  expiresAt: { gt: new Date() },
                  ...(reservationBranchId
                    ? {
                        OR: [
                          { branchId: reservationBranchId },
                          { branchId: null },
                        ],
                      }
                    : {}),
                },
                _sum: { quantity: true },
              });
              const available = Math.max(
                0,
                physicalStock - Number(reserved._sum.quantity || 0),
              );
              if (available < item.quantity) {
                throw new Error(
                  `Stock insuficiente para reservar ${item.productName}. Disponible: ${available}`,
                );
              }
              await tx.stockReservation.create({
                data: {
                  orderId: createdOrder.id,
                  orderItemId: item.id,
                  productCatalogId: item.productCatalogId,
                  branchId: reservationBranchId,
                  quantity: item.quantity,
                  expiresAt,
                },
              });
              if (reservationBranchId && products.length === 1) {
                const serialCount = await tx.inventorySerial.count({
                  where: {
                    productId: products[0].id,
                    branchId: reservationBranchId,
                  },
                });
                if (serialCount > 0) {
                  const availableSerials = await tx.inventorySerial.findMany({
                    where: {
                      productId: products[0].id,
                      branchId: reservationBranchId,
                      status: "available",
                    },
                    select: { id: true },
                    take: item.quantity,
                  });
                  if (availableSerials.length < item.quantity) {
                    throw new Error(
                      `Series insuficientes para reservar ${item.productName}`,
                    );
                  }
                  await tx.inventorySerial.updateMany({
                    where: {
                      id: { in: availableSerials.map((serial) => serial.id) },
                    },
                    data: { status: "reserved", orderId: createdOrder.id },
                  });
                }
              }
            }

            return reloadedOrder;
          },
          { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
        );

        break;
      } catch (error) {
        const isDuplicateId =
          error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === "P2002";

        if (!isDuplicateId) {
          throw error;
        }

        if (input.idempotencyKey) {
          const existingOrder = await prisma.storeOrder.findUnique({
            where: { idempotencyKey: input.idempotencyKey },
            include: {
              items: { orderBy: { createdAt: "asc" } },
              payments: { orderBy: { createdAt: "desc" } },
            },
          });
          if (existingOrder) return mapOrder(existingOrder);
        }
      }
    }

    if (!order) {
      throw new Error("No se pudo generar un código único para el pedido");
    }

    return mapOrder(order);
  }
}
