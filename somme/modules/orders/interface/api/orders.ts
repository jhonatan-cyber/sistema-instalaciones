import { logger } from "@/lib/server/logger";
import { recordAuditEvent } from "@/modules/audit/infrastructure/prisma/audit-event";
/**
 * Order API Interface
 * HTTP adapter layer for order endpoints
 */

import { NextRequest, NextResponse } from "next/server";
import {
  mapStorefrontOrder,
  type StorefrontOrderSource,
} from "@/modules/orders/infrastructure/mappers/storefront-order-mapper";
import {
  assertValidOrderInput,
  isValidPaymentStatus,
  OrderInput,
} from "../../domain/order";
import {
  InsufficientStockError,
  OrderValidationError,
  ProductNotFoundError,
} from "../../domain/errors";
import {
  PrismaCreateOrderRepository,
  PrismaDeleteOrderRepository,
  PrismaGetOrderRepository,
  PrismaListOrdersRepository,
  PrismaProcessOrderRepository,
  PrismaUpdatePaymentStatusRepository,
} from "../../infrastructure/prisma/prisma-order-repository";
import { getOrder } from "../../application/use-cases/order-use-cases";
import type {
  StoreOrderRow,
  StoreOrderItemRow,
  StoreOrderPaymentRow,
  PaymentEmailEventRow,
  OrderResponse,
  StoreOrderBusinessStatus,
} from "../../application/ports/order-repository";

/* ============================================================================
 * Type Conversion - OrderResponse to StorefrontOrderSource
 * Converts repository response to format expected by mapStorefrontOrder
 * ============================================================================ */

function toStorefrontOrderSource(
  response: OrderResponse,
): StorefrontOrderSource {
  const source = {
    id: response.id,
    code: response.code,
    customerName: response.customerName,
    customerEmail: response.customerEmail,
    customerPhone: response.customerPhone,
    customerAddress: response.customerAddress,
    subtotal: response.subtotal,
    tax: response.tax,
    discount: response.discount,
    total: response.total,
    status: response.status,
    deliveryMethod: response.deliveryMethod as "pickup" | "delivery",
    paymentMethod: response.paymentMethod as "cash" | "qr" | "transfer",
    paymentStatus: response.paymentStatus,
    paymentVerifiedBy: response.paymentVerifiedBy,
    paymentReference: response.paymentReference,
    paymentQrImageUrl: response.paymentQrImageUrl,
    voucherImageUrl: response.voucherImageUrl,
    paymentQrExpiresAt: response.paymentQrExpiresAt,
    paidAt: response.paidAt,
    notes: response.notes,
    paymentNotes: response.paymentNotes,
    source: response.source as "storefront" | "admin" | "pos",
    createdAt: response.createdAt,
    updatedAt: response.updatedAt,
    items: response.items.map((item) => ({
      id: item.id,
      storeOrderId: response.id,
      productId: item.productId,
      productCatalogId: item.productCatalogId,
      productCode: item.productCode,
      productName: item.productName,
      productPhoto: item.productPhoto,
      productPrice: item.productPrice,
      quantity: item.quantity,
      subtotal: item.subtotal,
      createdAt: item.createdAt,
      updatedAt: item.createdAt,
    })),
    payments: response.payments.map((payment) => ({
      id: payment.id,
      storeOrderId: response.id,
      provider: payment.provider,
      status: payment.status,
      verifiedBy: payment.verifiedBy,
      providerReference: payment.providerReference,
      amountExpected: payment.amountExpected,
      amountPaid: payment.amountPaid,
      qrExpiresAt: payment.qrExpiresAt,
      paidAt: payment.paidAt,
      createdAt: payment.createdAt,
      updatedAt: payment.createdAt,
      providerPaymentId: null,
      qrPayload: null,
      qrImageUrl: null,
      rawPayload: null,
    })),
  };

  return source as unknown as StorefrontOrderSource;
}

/* ============================================================================
 * Helpers
 * ============================================================================ */

function readSearchParam(value: string | null): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function readOptionalText(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function extractVoucherImageUrl(
  paymentNotes: string | null | undefined,
): string | null {
  if (!paymentNotes) return null;
  const match = paymentNotes.match(/\[voucher_image_url:([^\]]+)\]/i);
  const url = match?.[1]?.trim();
  return url && url.length > 0 ? url : null;
}

function getStoreOrderBusinessStatus(
  order: Pick<StoreOrderRow, "status" | "paymentStatus">,
): StoreOrderBusinessStatus {
  if (order.status === "cancelled" || order.paymentStatus === "cancelled") {
    return "cancelled";
  }

  if (order.status === "confirmed") {
    return "completed";
  }

  return "pending";
}

/* ============================================================================
 * Storefront Order Handlers
 * ============================================================================ */

export async function handleCreateStorefrontOrder(request: NextRequest) {
  try {
    const { origin } = new URL(request.url);

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "El cuerpo de la orden es inválido" },
        { status: 400 },
      );
    }

    const { normalizeStorefrontOrderPayload } =
      await import("@/modules/orders/infrastructure/mappers/storefront-order-mapper");
    let payload: OrderInput;
    try {
      payload = normalizeStorefrontOrderPayload(body) as OrderInput;
      payload.idempotencyKey =
        payload.idempotencyKey ?? request.headers.get("idempotency-key");
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "El payload de la orden es inválido";
      return NextResponse.json({ error: message }, { status: 400 });
    }

    assertValidOrderInput(payload);

    const repository = new PrismaCreateOrderRepository();
    const createdOrder = await repository.create(payload);
    const storefrontSource = toStorefrontOrderSource(createdOrder);

    return NextResponse.json(
      {
        orderId: createdOrder.id,
        orderCode: createdOrder.code,
        data: mapStorefrontOrder(storefrontSource, origin),
      },
      { status: 201, headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    logger.error("Error creating storefront order:", error);

    if (error instanceof OrderValidationError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: 400 },
      );
    }

    if (error instanceof InsufficientStockError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }

    if (error instanceof ProductNotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }

    const message =
      error instanceof Error
        ? error.message
        : "Failed to create storefront order";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function handleGetStorefrontOrder(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const { origin } = new URL(request.url);

    const repository = new PrismaGetOrderRepository();
    const order = await getOrder(repository, id);

    if (!order) {
      return NextResponse.json(
        { error: "Orden no encontrada" },
        { status: 404, headers: { "Cache-Control": "no-store" } },
      );
    }

    const storefrontSource = toStorefrontOrderSource(order);

    return NextResponse.json(
      { data: mapStorefrontOrder(storefrontSource, origin) },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    logger.error("Error fetching storefront order:", error);
    return NextResponse.json(
      { error: "Error al obtener la orden" },
      { status: 500 },
    );
  }
}

export async function handleListStoreAdminOrders(request: NextRequest) {
  try {
    const { requirePermission, isPermissionError } =
      await import("@/lib/api-permissions");
    const permissionCheck = await requirePermission(
      request,
      "store-admin",
      "view",
    );
    if (isPermissionError(permissionCheck)) {
      return permissionCheck;
    }

    const { searchParams } = new URL(request.url);
    const paymentStatus = searchParams.get("paymentStatus");
    const search = searchParams.get("search");

    const repository = new PrismaListOrdersRepository();
    const { listOrders } =
      await import("../../application/use-cases/order-use-cases");
    const result = await listOrders(repository, { paymentStatus, search });

    const total = result.orders.length;
    const pending = result.orders.filter(
      (o) => o.status !== "confirmed" && o.status !== "cancelled",
    ).length;
    const completed = result.orders.filter(
      (o) => o.status === "confirmed",
    ).length;
    const cancelled = result.orders.filter(
      (o) => o.status === "cancelled",
    ).length;
    const completedRevenue = result.orders
      .filter((o) => o.status === "confirmed")
      .reduce((sum, o) => sum + Number(o.total || 0), 0);
    const completedAverageTicket =
      completed > 0 ? Math.round(completedRevenue / completed) : 0;
    const cancellationRate =
      total > 0 ? Math.round((cancelled / total) * 100) : 0;

    const itemsByOrderId = new Map<string, StoreOrderItemRow[]>();
    for (const item of result.items) {
      const list = itemsByOrderId.get(item.storeOrderId) ?? [];
      list.push(item);
      itemsByOrderId.set(item.storeOrderId, list);
    }

    const paymentsByOrderId = new Map<string, StoreOrderPaymentRow[]>();
    for (const payment of result.payments) {
      const list = paymentsByOrderId.get(payment.storeOrderId) ?? [];
      list.push(payment);
      paymentsByOrderId.set(payment.storeOrderId, list);
    }

    const emailEventsByOrderId = new Map<string, PaymentEmailEventRow[]>();
    for (const event of result.emailEvents) {
      if (!event.storeOrderId) continue;
      const list = emailEventsByOrderId.get(event.storeOrderId) ?? [];
      list.push(event);
      emailEventsByOrderId.set(event.storeOrderId, list);
    }

    return NextResponse.json({
      data: result.orders.map((order) => {
        const orderItems = itemsByOrderId.get(order.id) ?? [];
        const latestPayment =
          (paymentsByOrderId.get(order.id) ?? [])
            .slice()
            .sort(
              (a, b) =>
                new Date(b.createdAt).getTime() -
                new Date(a.createdAt).getTime(),
            )[0] ?? null;
        const latestEmailEvent =
          (emailEventsByOrderId.get(order.id) ?? [])
            .slice()
            .sort(
              (a, b) =>
                new Date(b.receivedAt).getTime() -
                new Date(a.receivedAt).getTime(),
            )[0] ?? null;

        return {
          ...order,
          businessStatus: getStoreOrderBusinessStatus(order),
          voucherImageUrl:
            order.voucherImageUrl ?? extractVoucherImageUrl(order.paymentNotes),
          itemsCount: orderItems.length,
          items: orderItems,
          latestPayment,
          latestEmailEvent,
        };
      }),
      stats: {
        total,
        pending,
        completed,
        cancelled,
        completedRevenue,
        completedAverageTicket,
        cancellationRate,
      },
    });
  } catch (error) {
    logger.error("Error listing store admin orders:", error);
    return NextResponse.json(
      { error: "No se pudieron listar los pedidos" },
      { status: 500 },
    );
  }
}

export async function handleDeleteStoreAdminOrder(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { requirePermission, isPermissionError } =
      await import("@/lib/api-permissions");
    const permissionCheck = await requirePermission(
      request,
      "store-admin",
      "delete",
    );
    if (isPermissionError(permissionCheck)) {
      return permissionCheck;
    }

    const { id } = await params;
    const repository = new PrismaDeleteOrderRepository();
    const deleted = await repository.delete(id);

    return NextResponse.json({
      data: deleted,
      message: `Pedido ${deleted.code} eliminado correctamente`,
    });
  } catch (error) {
    logger.error("Error deleting store order:", error);

    const message =
      error instanceof Error ? error.message : "No se pudo eliminar el pedido";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function handleUpdatePaymentStatus(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { requirePermission, isPermissionError } =
      await import("@/lib/api-permissions");
    const permissionCheck = await requirePermission(request, "sales", "edit");
    if (isPermissionError(permissionCheck)) {
      return permissionCheck;
    }

    const { id } = await params;
    const body = await request.json();
    const {
      paymentStatus,
      paymentReference,
      paymentNotes,
      paymentMethod,
      tax,
      branchId,
    } = body;

    const repository = new PrismaUpdatePaymentStatusRepository();
    const { updatePaymentStatus } =
      await import("../../application/use-cases/order-use-cases");
    const result = await updatePaymentStatus(repository, {
      orderId: id,
      userId: permissionCheck.userId,
      paymentStatus,
      paymentReference,
      paymentNotes,
      paymentMethod,
      tax: tax ? Number(tax) : null,
      branchId: branchId ?? null,
    });

    return NextResponse.json({ data: result });
  } catch (error) {
    logger.error("Error updating payment status:", error);
    return NextResponse.json(
      { error: "No se pudo actualizar el estado de pago" },
      { status: 500 },
    );
  }
}

export async function handleProcessStoreAdminOrder(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { requirePermission, isPermissionError } =
      await import("@/lib/api-permissions");
    const permissionCheck = await requirePermission(request, "sales", "edit");
    if (isPermissionError(permissionCheck)) {
      return permissionCheck;
    }

    const { id } = await params;
    const body = await request.json();
    const { branchId, paymentMethod, paymentReference, paymentNotes, tax } =
      body ?? {};

    const repository = new PrismaProcessOrderRepository();
    const { processOrder } =
      await import("../../application/use-cases/order-use-cases");
    const result = await processOrder(repository, {
      orderId: id,
      userId: permissionCheck.userId,
      branchId:
        typeof branchId === "string" && branchId.trim().length > 0
          ? branchId
          : null,
      paymentMethod:
        typeof paymentMethod === "string" && paymentMethod.trim().length > 0
          ? paymentMethod
          : null,
      paymentReference:
        typeof paymentReference === "string" &&
        paymentReference.trim().length > 0
          ? paymentReference
          : null,
      paymentNotes:
        typeof paymentNotes === "string" && paymentNotes.trim().length > 0
          ? paymentNotes
          : null,
      tax: typeof tax === "number" ? tax : null,
    });

    return NextResponse.json({ data: result });
  } catch (error) {
    logger.error("Error processing store order:", error);
    const message =
      error instanceof Error ? error.message : "No se pudo procesar el pedido";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function handleCancelStoreAdminOrder(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { requirePermission, isPermissionError } =
    await import("@/lib/api-permissions");

  try {
    const permissionCheck = await requirePermission(request, "sales", "edit");
    if (isPermissionError(permissionCheck)) {
      return permissionCheck;
    }

    const { id } = await context.params;

    // Import prisma directly
    const { prisma } = await import("@/lib/prisma");

    const order = await prisma.$transaction(async (tx) => {
      const cancelled = await tx.storeOrder.update({
        where: { id },
        data: { status: "cancelled", paymentStatus: "cancelled" },
      });
      await tx.stockReservation.updateMany({
        where: { orderId: id, status: "active" },
        data: { status: "released" },
      });
      await tx.inventorySerial.updateMany({
        where: { orderId: id, status: "reserved" },
        data: { status: "available", orderId: null },
      });
      await recordAuditEvent(tx, {
        entityType: "store_order",
        entityId: id,
        action: "cancel",
        userId: permissionCheck.userId,
        before: { status: "active" },
        after: { status: "cancelled" },
      });
      return cancelled;
    });

    return NextResponse.json({
      data: {
        id: order.id,
        code: order.code,
        paymentStatus: order.paymentStatus,
      },
      message: `Pedido ${order.code} cancelado correctamente`,
    });
  } catch (error) {
    logger.error("Error canceling store order:", error);

    const message =
      error instanceof Error ? error.message : "No se pudo cancelar el pedido";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
