/**
 * Prisma Order Repository
 * Infrastructure implementation of order data access
 */

import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type {
  DeleteOrderRepository,
  GetOrderRepository,
  ListOrdersRepository,
  UpdatePaymentStatusRepository,
  OrderResponse,
  StoreOrderRow,
  StoreOrderItemRow,
  StoreOrderPaymentRow,
  PaymentEmailEventRow,
} from "../../application/ports/order-repository";
import {
  mapOrder,
  STORE_ORDER_INCLUDE,
  UUID_PATTERN,
} from "./prisma-order-repository-helpers";
export { PrismaCreateOrderRepository } from "./prisma-create-order-repository";
export { PrismaProcessOrderRepository } from "./prisma-process-order-repository";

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
