/**
 * Prisma Order Repository
 * Infrastructure implementation of order data access
 */

import { randomInt } from "crypto";
import {
  Prisma,
  StoreOrder,
  StoreOrderItem,
  StoreOrderPayment,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  sanitizeUploadName,
  saveUploadBuffer,
} from "@/lib/server/upload-storage";
import { StockMovementService } from "@/modules/inventory/infrastructure/services/StockMovementService";
import { getReservationExpiry } from "@/modules/inventory/domain/stock-reservation";
import { recordAuditEvent } from "@/modules/audit/infrastructure/prisma/audit-event";
import sharp from "sharp";
import { OrderValidationError } from "../../domain/errors";
import {
  assertValidOrderInput,
  buildOrderLines,
  calculateOrderTotal,
  OrderInput,
} from "../../domain/order";
import type {
  CreateOrderRepository,
  DeleteOrderRepository,
  GetOrderRepository,
  ListOrdersRepository,
  UpdatePaymentStatusRepository,
  ProcessOrderRepository,
  OrderResponse,
  OrderItemResponse,
  OrderPaymentResponse,
  StoreOrderRow,
  StoreOrderItemRow,
  StoreOrderPaymentRow,
  PaymentEmailEventRow,
} from "../../application/ports/order-repository";

/* ============================================================================
 * Helpers
 * ============================================================================ */

const STORE_ORDER_CODE_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
const STORE_ORDER_CODE_LENGTH = 8;
const MAX_STORE_ORDER_CODE_ATTEMPTS = 10;

function generateStoreOrderCode(): string {
  let code = "";

  for (let index = 0; index < STORE_ORDER_CODE_LENGTH; index += 1) {
    code +=
      STORE_ORDER_CODE_ALPHABET[randomInt(0, STORE_ORDER_CODE_ALPHABET.length)];
  }

  return code;
}

const STORE_ORDER_INCLUDE = {
  items: { orderBy: { createdAt: "asc" as const } },
  payments: { orderBy: { createdAt: "desc" as const } },
} satisfies Prisma.StoreOrderInclude;

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function mapOrderItem(item: StoreOrderItem): OrderItemResponse {
  return {
    id: item.id,
    productId: item.productId,
    productCatalogId: item.productCatalogId,
    productCode: item.productCode,
    productName: item.productName,
    productPhoto: item.productPhoto,
    productPrice: Number(item.productPrice),
    quantity: item.quantity,
    subtotal: Number(item.subtotal),
    createdAt: item.createdAt,
  };
}

function mapOrderPayment(payment: StoreOrderPayment): OrderPaymentResponse {
  return {
    id: payment.id,
    provider: payment.provider,
    status: payment.status,
    verifiedBy: payment.verifiedBy,
    providerReference: payment.providerReference,
    amountExpected: Number(payment.amountExpected),
    amountPaid: payment.amountPaid == null ? null : Number(payment.amountPaid),
    qrExpiresAt: payment.qrExpiresAt,
    paidAt: payment.paidAt,
    createdAt: payment.createdAt,
  };
}

function mapOrder(
  order: StoreOrder & {
    items: StoreOrderItem[];
    payments: StoreOrderPayment[];
  },
): OrderResponse {
  return {
    id: order.id,
    code: order.code,
    customerName: order.customerName,
    customerEmail: order.customerEmail,
    customerPhone: order.customerPhone,
    customerAddress: order.customerAddress,
    subtotal: Number(order.subtotal),
    tax: Number(order.tax),
    discount: Number(order.discount),
    total: Number(order.total),
    status: order.status,
    deliveryMethod: order.deliveryMethod,
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus,
    paymentVerifiedBy: order.paymentVerifiedBy,
    paymentReference: order.paymentReference,
    paymentQrImageUrl: order.paymentQrImageUrl,
    voucherImageUrl: order.voucherImageUrl,
    paymentQrExpiresAt: order.paymentQrExpiresAt,
    paidAt: order.paidAt,
    notes: order.notes,
    paymentNotes: order.paymentNotes,
    source: order.source,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
    items: order.items.map(mapOrderItem),
    payments: order.payments.map(mapOrderPayment),
  };
}

function appendRegisteredByMetadata(
  notes: string | null | undefined,
  user: { id: string; firstName: string; lastName: string } | null,
): string | null {
  const base = (notes ?? "").trim();
  if (!user) return base || null;

  const userName = `${user.firstName} ${user.lastName}`.trim();
  const metadata = `[registered_by_id:${user.id}] [registered_by_name:${userName}]`;

  return base ? `${base} ${metadata}` : metadata;
}

function parsePickupBranchIdFromNotes(
  notes: string | null | undefined,
): string | null {
  if (!notes) return null;
  const match = notes.match(/\[pickup_branch_id:([^\]]+)\]/i);
  return match?.[1]?.trim() || null;
}

async function saveOrderVoucherImage(input: {
  fileName: string;
  mimeType: string;
  dataBase64: string;
  orderCode: string;
}): Promise<string | null> {
  const rawBuffer = Buffer.from(input.dataBase64, "base64");
  if (rawBuffer.length === 0) return null;
  if (rawBuffer.length > 5 * 1024 * 1024) {
    throw new OrderValidationError(
      "INVALID_VOUCHER_IMAGE",
      "El voucher supera 5 MB",
    );
  }

  const image = sharp(rawBuffer);
  const metadata = await image.metadata().catch(() => null);
  if (!metadata?.format || !["jpeg", "png", "webp"].includes(metadata.format)) {
    throw new OrderValidationError(
      "INVALID_VOUCHER_IMAGE",
      "El voucher no contiene una imagen válida",
    );
  }

  const optimizedBuffer = await image
    .rotate()
    .resize({
      width: 1800,
      height: 1800,
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: 84 })
    .toBuffer();

  const saved = await saveUploadBuffer({
    buffer: optimizedBuffer,
    bucket: "warranties",
    extension: "webp",
    prefix: `voucher-${sanitizeUploadName(input.orderCode)}`,
  });

  return saved.publicPath;
}

/* ============================================================================
 * Create Order Repository
 * ============================================================================ */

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

/* ============================================================================
 * Get Order Repository
 * ============================================================================ */

export class PrismaGetOrderRepository implements GetOrderRepository {
  async getById(id: string): Promise<OrderResponse | null> {
    if (!UUID_PATTERN.test(id)) {
      return null;
    }

    const order = await prisma.storeOrder.findUnique({
      where: { id },
      include: STORE_ORDER_INCLUDE,
    });

    if (!order) {
      return null;
    }

    return mapOrder(order);
  }

  async getByCode(code: string): Promise<OrderResponse | null> {
    if (!code || typeof code !== "string") {
      return null;
    }

    const order = await prisma.storeOrder.findUnique({
      where: { code },
      include: STORE_ORDER_INCLUDE,
    });

    if (!order) {
      return null;
    }

    return mapOrder(order);
  }
}

/* ============================================================================
 * List Orders Repository (Admin)
 * ============================================================================ */

export class PrismaListOrdersRepository implements ListOrdersRepository {
  async list(params: {
    status?: string | null;
    search?: string | null;
  }): Promise<{
    orders: StoreOrderRow[];
    items: StoreOrderItemRow[];
    payments: StoreOrderPaymentRow[];
    emailEvents: PaymentEmailEventRow[];
  }> {
    const { status, search } = params;

    const whereClauses: Prisma.Sql[] = [Prisma.sql`source = 'storefront'`];

    if (status && status !== "all") {
      if (status === "pending") {
        whereClauses.push(Prisma.sql`status NOT IN ('confirmed', 'cancelled')`);
      } else if (status === "completed") {
        whereClauses.push(Prisma.sql`status = 'confirmed'`);
      } else if (status === "cancelled") {
        whereClauses.push(Prisma.sql`status = 'cancelled'`);
      } else {
        whereClauses.push(Prisma.sql`status = ${status}`);
      }
    }

    if (search) {
      const pattern = `%${search}%`;
      whereClauses.push(
        Prisma.sql`(
          id::text ILIKE ${pattern}
          OR code ILIKE ${pattern}
          OR "customerName" ILIKE ${pattern}
          OR "customerEmail" ILIKE ${pattern}
          OR COALESCE("paymentReference", '') ILIKE ${pattern}
        )`,
      );
    }

    const orders = await prisma.$queryRaw<StoreOrderRow[]>(Prisma.sql`
      SELECT
        id,
        code,
        "customerName",
        "customerEmail",
        "customerPhone",
        "customerAddress",
        subtotal,
        tax,
        discount,
        total,
        status,
        "deliveryMethod",
        "paymentMethod",
        "paymentStatus",
        "paymentVerifiedBy",
        "paymentReference",
        "paymentQrImageUrl",
        "voucherImageUrl",
        "paymentQrExpiresAt",
        "paidAt",
        notes,
        "paymentNotes",
        "createdAt",
        "updatedAt"
      FROM store_orders
      WHERE ${Prisma.join(whereClauses, " AND ")}
      ORDER BY "createdAt" DESC
      LIMIT 100
    `);

    const orderIds = orders.map((o) => o.id);

    if (orderIds.length === 0) {
      return { orders, items: [], payments: [], emailEvents: [] };
    }

    const [items, payments, emailEvents] = await Promise.all([
      prisma.$queryRaw<StoreOrderItemRow[]>(Prisma.sql`
        SELECT id, "storeOrderId", "productId", "productCatalogId", "productName", quantity, subtotal
        FROM store_order_items
        WHERE "storeOrderId" IN (${Prisma.join(orderIds)})
        ORDER BY "createdAt" ASC
      `),
      prisma.$queryRaw<StoreOrderPaymentRow[]>(Prisma.sql`
        SELECT id, "storeOrderId", provider, status, "verifiedBy",
          "providerReference", "amountExpected", "amountPaid",
          "qrExpiresAt", "paidAt", "createdAt"
        FROM store_order_payments
        WHERE "storeOrderId" IN (${Prisma.join(orderIds)})
        ORDER BY "createdAt" DESC
      `),
      prisma.$queryRaw<PaymentEmailEventRow[]>(Prisma.sql`
        SELECT id, "storeOrderId", "fromAddress", subject, "receivedAt",
          "parsedAmount", "parsedReference", confidence, "matchStatus"
        FROM payment_email_events
        WHERE "storeOrderId" IN (${Prisma.join(orderIds)})
        ORDER BY "receivedAt" DESC
      `),
    ]);

    return { orders, items, payments, emailEvents };
  }
}

/* ============================================================================
 * Update Payment Status Repository
 * ============================================================================ */

export class PrismaUpdatePaymentStatusRepository implements UpdatePaymentStatusRepository {
  async updatePaymentStatus(params: {
    orderId: string;
    userId: string;
    paymentStatus: string;
    paymentReference?: string | null;
    paymentNotes?: string | null;
    paymentMethod?: string | null;
    tax?: number | null;
    branchId?: string | null;
  }): Promise<{
    id: string;
    status: string;
    paymentStatus: string;
    paymentReference: string | null;
    paymentNotes: string | null;
    paymentVerifiedBy: string | null;
    paidAt: Date | null;
    paymentMethod: string;
    tax: number;
    total: number;
  }> {
    const {
      orderId,
      userId,
      paymentStatus,
      paymentReference,
      paymentNotes,
      paymentMethod,
      tax,
    } = params;

    // Get existing order
    const [existingOrder] = await prisma.$queryRaw<
      Array<{
        id: string;
        status: string;
        paymentStatus: string;
        paidAt: Date | null;
        subtotal: number;
        discount: number;
        tax: number;
        paymentMethod: string;
        paymentReference: string | null;
        paymentNotes: string | null;
      }>
    >(
      Prisma.sql`
        SELECT id, status, "paymentStatus", "paidAt", subtotal, discount, tax, "paymentMethod", "paymentReference", "paymentNotes"
        FROM store_orders
        WHERE id = ${orderId}
        LIMIT 1
      `,
    );

    if (!existingOrder) {
      throw new Error("El pedido no existe");
    }

    if (
      paymentStatus === "paid" &&
      (existingOrder.paymentStatus === "paid" || existingOrder.paidAt)
    ) {
      throw new Error("El pedido ya fue procesado");
    }

    const nextTax = tax != null ? Math.max(0, tax) : existingOrder.tax;
    const nextPaymentMethod = paymentMethod ?? existingOrder.paymentMethod;
    const nextTotal = existingOrder.subtotal + nextTax - existingOrder.discount;

    // Get latest payment
    const [latestPayment] = await prisma.$queryRaw<
      Array<{
        id: string;
        amountExpected: number;
        providerReference: string | null;
      }>
    >(
      Prisma.sql`
        SELECT id, "amountExpected", "providerReference"
        FROM store_order_payments
        WHERE "storeOrderId" = ${orderId}
        ORDER BY "createdAt" DESC
        LIMIT 1
      `,
    );

    const paidAt = paymentStatus === "paid" ? new Date() : null;
    const paymentVerifiedBy = paymentStatus === "paid" ? "manual" : null;

    const nextOrderStatus =
      paymentStatus === "paid"
        ? "confirmed"
        : paymentStatus === "cancelled"
          ? "cancelled"
          : existingOrder.status;

    // Update order/payment metadata only. Stock discount is handled when processing order.
    const updatedOrders = await prisma.$transaction(async (tx) => {
      const updatedOrders = await tx.$queryRaw<
        Array<{
          id: string;
          status: string;
          paymentStatus: string;
          paymentMethod: string;
          tax: number;
          total: number;
          paymentReference: string | null;
          paymentNotes: string | null;
          paymentVerifiedBy: string | null;
          paidAt: Date | null;
        }>
      >(
        Prisma.sql`
          UPDATE store_orders
          SET
            "paymentStatus" = ${paymentStatus},
            "paymentMethod" = ${nextPaymentMethod},
            tax = ${nextTax},
            total = ${nextTotal},
            "paymentReference" = ${paymentReference ?? existingOrder.paymentReference},
            "paymentNotes" = ${paymentNotes ?? existingOrder.paymentNotes},
            "paymentVerifiedBy" = ${paymentVerifiedBy},
            "paidAt" = ${paidAt},
            status = ${nextOrderStatus},
            "updatedAt" = NOW()
          WHERE id = ${orderId}
          RETURNING
            id,
            status,
            "paymentStatus",
            "paymentMethod",
            tax,
            total,
            "paymentReference",
            "paymentNotes",
            "paymentVerifiedBy",
            "paidAt"
        `,
      );

      if (latestPayment) {
        await tx.$executeRaw(Prisma.sql`
          UPDATE store_order_payments
          SET
            status = ${paymentStatus},
            provider = ${nextPaymentMethod},
            "providerReference" = ${paymentReference ?? latestPayment.providerReference},
            "verifiedBy" = ${paymentVerifiedBy},
            "paidAt" = ${paidAt},
            "amountExpected" = ${nextTotal},
            "amountPaid" = ${paymentStatus === "paid" ? nextTotal : null},
            "updatedAt" = NOW()
          WHERE id = ${latestPayment.id}
        `);
      }

      return updatedOrders;
    });

    return updatedOrders[0];
  }
}

export class PrismaProcessOrderRepository implements ProcessOrderRepository {
  async process(params: {
    orderId: string;
    userId: string;
    branchId?: string | null;
    paymentMethod?: string | null;
    paymentReference?: string | null;
    paymentNotes?: string | null;
    tax?: number | null;
  }): Promise<{
    id: string;
    status: string;
    paymentStatus: string;
    paymentMethod: string;
    tax: number;
    total: number;
    paymentReference: string | null;
    paymentNotes: string | null;
    paidAt: Date | null;
  }> {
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

export class PrismaDeleteOrderRepository implements DeleteOrderRepository {
  async delete(orderId: string): Promise<{ id: string; code: string }> {
    return prisma.$transaction(async (tx) => {
      const order = await tx.storeOrder.findUnique({
        where: { id: orderId },
      });

      if (!order) {
        throw new Error("El pedido no existe");
      }

      await tx.storeOrder.delete({
        where: { id: orderId },
      });

      return {
        id: order.id,
        code: order.code,
      };
    });
  }
}
