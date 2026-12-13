import { logger } from "@/lib/server/logger";
import { prisma } from "@/lib/prisma";
import type { ProductHistoryEntry } from "../../application/ports/product-repository";

export class PrismaProductHistoryRepository {
  private toVehicleMovementLabel(type?: string | null) {
    const normalized = (type ?? "").toLowerCase();
    if (normalized === "supply") return "Abastecimiento";
    if (normalized === "assignment") return "Asignacion";
    if (normalized === "adjustment") return "Ajuste";
    if (normalized === "withdrawal") return "Retiro";
    if (normalized === "transfer") return "Transferencia";
    return type ?? "Movimiento";
  }

  private parsePurchaseStockEntryNotes(notes?: string | null) {
    if (!notes) return null;
    if (!notes.startsWith("Entrada por compra.")) return null;

    const [, rawDetails = ""] = notes.split("Entrada por compra.");
    const segments = rawDetails
      .split("|")
      .map((segment) => segment.trim())
      .filter(Boolean);

    const data: Record<string, string> = {};
    for (const segment of segments) {
      if (/^\[purchase:(.+)\]$/i.test(segment)) {
        continue;
      }

      const eqIndex = segment.indexOf("=");
      if (eqIndex <= 0) continue;

      const key = segment.slice(0, eqIndex).trim();
      const value = segment.slice(eqIndex + 1).trim();
      if (!key || !value) continue;
      data[key] = value;
    }

    const toMoney = (value?: string) => {
      if (!value) return null;
      const parsed = Number(value);
      if (!Number.isFinite(parsed)) return null;
      return parsed.toFixed(2);
    };

    const summaryParts = [
      data.proveedor ? `Proveedor: ${data.proveedor}` : null,
      data.metodoPago ? `Metodo: ${data.metodoPago}` : null,
      toMoney(data.montoTotal) ? `Total: Bs ${toMoney(data.montoTotal)}` : null,
      toMoney(data.precioUnitario)
        ? `P/U: Bs ${toMoney(data.precioUnitario)}`
        : null,
      toMoney(data.subtotalItem)
        ? `Subtotal: Bs ${toMoney(data.subtotalItem)}`
        : null,
      data.cantidad ? `Cantidad: ${data.cantidad}` : null,
      data.nota ? `Nota: ${data.nota}` : null,
    ].filter(Boolean);

    return summaryParts.length > 0 ? summaryParts.join(" | ") : notes;
  }

  private extractPurchaseIdFromStockEntryNotes(notes?: string | null) {
    if (!notes) return null;
    const match = notes.match(/\[purchase:([^\]]+)\]/i);
    return match?.[1] ?? null;
  }

  private toActorName(
    user?: { firstName?: string | null; lastName?: string | null } | null,
  ) {
    if (!user?.firstName && !user?.lastName) {
      return null;
    }

    return `${user.firstName ?? ""} ${user.lastName ?? ""}`.trim();
  }

  async getRegistrationHistory(
    id: string,
    catalogProductId?: string | null,
  ): Promise<ProductHistoryEntry | null> {
    const log = await prisma.activityLog.findFirst({
      where: {
        action: "PRODUCT_CREATED",
        OR: [
          { metadata: { path: ["productId"], equals: id } },
          ...(catalogProductId
            ? [
                {
                  metadata: {
                    path: ["catalogProductId"],
                    equals: catalogProductId,
                  },
                },
              ]
            : []),
        ],
      },
      include: {
        user: {
          select: { firstName: true, lastName: true },
        },
      },
      orderBy: { timestamp: "asc" },
    });

    if (!log) return null;

    return {
      id: `log-${log.id}`,
      occurredAt: log.timestamp.toISOString(),
      sourceType: "activity_log",
      direction: "neutral",
      quantity: 0,
      title: "Producto registrado en el sistema",
      detail: log.description ?? undefined,
      branchName: null,
      actorName: this.toActorName(log.user),
      referenceId: log.id,
    };
  }

  async getHistory(
    id: string,
    limit = 80,
  ): Promise<ProductHistoryEntry[] | null> {
    const product = await prisma.product.findUnique({
      where: { id },
      select: {
        id: true,
        catalogProductId: true,
        createdAt: true,
        createdByUser: {
          select: {
            firstName: true,
            lastName: true,
          },
        },
      },
    });

    if (!product) {
      return null;
    }

    const siblingProducts = await prisma.product.findMany({
      where: product.catalogProductId
        ? { catalogProductId: product.catalogProductId }
        : { id: product.id },
      select: { id: true },
    });

    const productIds = siblingProducts.map((item) => item.id);
    const resolvedCatalogProductId = product.catalogProductId;

    const safeQuery = async <T>(
      label: string,
      query: () => Promise<T>,
      fallback: T,
    ) => {
      try {
        return await query();
      } catch (error) {
        logger.error(`[kardex:${label}]`, error);
        return fallback;
      }
    };

    const [
      entries,
      withdrawals,
      transferItems,
      purchaseItems,
      saleItems,
      vehicleMovements,
      activityLogs,
    ] = await Promise.all([
      safeQuery(
        "stock_entries",
        () =>
          prisma.stockEntry.findMany({
            where: {
              OR: [
                { productId: { in: productIds } },
                ...(resolvedCatalogProductId
                  ? [{ productCatalogId: resolvedCatalogProductId }]
                  : []),
              ],
            },
            include: {
              branch: {
                select: { name: true },
              },
              user: {
                select: { firstName: true, lastName: true },
              },
            },
            orderBy: { date: "desc" },
            take: limit,
          }),
        [],
      ),
      safeQuery(
        "withdrawals",
        () =>
          prisma.withdrawal.findMany({
            where: {
              OR: [
                { productId: { in: productIds } },
                ...(resolvedCatalogProductId
                  ? [{ productCatalogId: resolvedCatalogProductId }]
                  : []),
              ],
            },
            include: {
              branch: {
                select: { name: true },
              },
              user: {
                select: { firstName: true, lastName: true },
              },
              deliveredByUser: {
                select: { firstName: true, lastName: true },
              },
            },
            orderBy: { date: "desc" },
            take: limit,
          }),
        [],
      ),
      resolvedCatalogProductId
        ? safeQuery(
            "stock_transfers",
            () =>
              prisma.stockTransferItem.findMany({
                where: { productCatalogId: resolvedCatalogProductId },
                include: {
                  transfer: {
                    include: {
                      fromBranch: {
                        select: { name: true },
                      },
                      toBranch: {
                        select: { name: true },
                      },
                      user: {
                        select: { firstName: true, lastName: true },
                      },
                    },
                  },
                },
                orderBy: { transfer: { createdAt: "desc" } },
                take: limit,
              }),
            [],
          )
        : Promise.resolve([]),
      safeQuery(
        "purchases",
        () =>
          prisma.purchaseItem.findMany({
            where: {
              OR: [
                { productId: { in: productIds } },
                ...(resolvedCatalogProductId
                  ? [{ productCatalogId: resolvedCatalogProductId }]
                  : []),
              ],
            },
            include: {
              purchase: {
                include: {
                  branch: {
                    select: { name: true },
                  },
                  buyer: {
                    select: { firstName: true, lastName: true },
                  },
                  supplier: {
                    select: { name: true },
                  },
                },
              },
            },
            orderBy: { purchase: { date: "desc" } },
            take: limit,
          }),
        [],
      ),
      safeQuery(
        "sales",
        () =>
          prisma.saleItem.findMany({
            where: {
              AND: [
                {
                  OR: [
                    { productId: { in: productIds } },
                    ...(resolvedCatalogProductId
                      ? [{ productCatalogId: resolvedCatalogProductId }]
                      : []),
                  ],
                },
                { sale: { id: { not: "" } } },
              ],
            },
            include: {
              sale: {
                include: {
                  branch: {
                    select: { name: true },
                  },
                  seller: {
                    select: { firstName: true, lastName: true },
                  },
                },
              },
            },
            orderBy: { sale: { date: "desc" } },
            take: limit,
          }),
        [],
      ),
      safeQuery(
        "vehicle_movements",
        () =>
          prisma.vehicleMovement.findMany({
            where: { productId: { in: productIds } },
            include: {
              vehicle: {
                select: { placa: true },
              },
              user: {
                select: { firstName: true, lastName: true },
              },
            },
            orderBy: { createdAt: "desc" },
            take: limit,
          }),
        [],
      ),
      safeQuery(
        "activity_logs",
        () =>
          prisma.activityLog.findMany({
            where: {
              action: { in: ["PRODUCT_CREATED", "PRODUCT_UPDATED"] },
              OR: [
                {
                  metadata: {
                    path: ["productId"],
                    equals: id,
                  },
                },
                ...(resolvedCatalogProductId
                  ? [
                      {
                        metadata: {
                          path: ["catalogProductId"],
                          equals: resolvedCatalogProductId,
                        },
                      },
                    ]
                  : []),
              ],
            },
            include: {
              user: {
                select: { firstName: true, lastName: true },
              },
            },
            orderBy: { timestamp: "desc" },
            take: limit,
          }),
        [],
      ),
    ]);

    const purchaseIdsAlreadyRepresented = new Set(
      entries
        .map((entry) => this.extractPurchaseIdFromStockEntryNotes(entry.notes))
        .filter((value): value is string => Boolean(value)),
    );

    const hasEquivalentStockEntry = (item: (typeof purchaseItems)[number]) =>
      entries.some((entry) => {
        const sameProduct =
          entry.productId === item.productId ||
          (item.productCatalogId &&
            entry.productCatalogId &&
            entry.productCatalogId === item.productCatalogId);
        if (!sameProduct) return false;

        const sameQuantity = entry.quantity === item.quantity;
        const sameBranch = entry.branchId === item.purchase.branchId;
        const sameUser = entry.userId === item.purchase.buyerUserId;
        const sameMinute =
          Math.abs(entry.date.getTime() - item.purchase.date.getTime()) <=
          60_000;

        return sameQuantity && sameBranch && sameUser && sameMinute;
      });

    const uniquePurchaseItems = purchaseItems.filter((item) => {
      if (purchaseIdsAlreadyRepresented.has(item.purchase.id)) {
        return false;
      }
      if (hasEquivalentStockEntry(item)) {
        return false;
      }
      return true;
    });

    const filteredVehicleMovements = vehicleMovements.filter((movement) => {
      const movementType = (movement.type ?? "").toLowerCase();
      return movementType === "supply" || movementType === "assignment";
    });

    const history: ProductHistoryEntry[] = [
      ...entries.map((entry) => ({
        id: `entry-${entry.id}`,
        occurredAt: entry.date.toISOString(),
        sourceType: "stock_entry" as const,
        direction: entry.quantity >= 0 ? ("in" as const) : ("out" as const),
        quantity: Math.abs(entry.quantity),
        stockBefore: entry.stockBefore,
        stockAfter: entry.stockAfter,
        title:
          entry.reason === "compra"
            ? "Entrada de stock por compra"
            : `Entrada de stock por ${entry.reason}`,
        detail:
          this.parsePurchaseStockEntryNotes(entry.notes) ??
          entry.notes ??
          undefined,
        branchName: entry.branch?.name ?? null,
        actorName: this.toActorName(entry.user),
        referenceId: entry.id,
      })),
      ...withdrawals.map((withdrawal) => {
        const receiver = this.toActorName(withdrawal.user);
        const deliverer = withdrawal.deliveredByUser
          ? this.toActorName(withdrawal.deliveredByUser)
          : null;
        const detailParts = [`Entregado a: ${receiver}`];
        if (deliverer) detailParts.push(`Entregado por: ${deliverer}`);
        if (withdrawal.notes) detailParts.push(`Nota: ${withdrawal.notes}`);

        const isCancelled =
          withdrawal.status === "cancelled" ||
          withdrawal.status === "anulado" ||
          withdrawal.status === "anulada";
        const titleSuffix = isCancelled ? " (ANULADO)" : "";

        return {
          id: `withdrawal-${withdrawal.id}`,
          occurredAt: withdrawal.date.toISOString(),
          sourceType: "withdrawal" as const,
          direction: "out" as const,
          quantity: withdrawal.quantity,
          title: `Salida por ${withdrawal.reason}${titleSuffix}`,
          detail: detailParts.join(" | "),
          branchName: withdrawal.branch?.name ?? null,
          actorName: receiver,
          referenceId: withdrawal.id,
        };
      }),
      ...transferItems.map((item) => {
        const isCancelled =
          item.transfer.status === "cancelled" ||
          item.transfer.status === "anulado" ||
          item.transfer.status === "anulada";
        const titleSuffix = isCancelled ? " (ANULADA)" : "";
        return {
          id: `transfer-${item.id}`,
          occurredAt: item.transfer.createdAt.toISOString(),
          sourceType: "transfer" as const,
          direction: "neutral" as const,
          quantity: item.quantity,
          title: `Transferencia entre sucursales${titleSuffix}`,
          detail: `De: ${item.transfer.fromBranch?.name ?? "Origen"} -> Para: ${item.transfer.toBranch?.name ?? "Destino"}${item.transfer.notes ? ` | Nota: ${item.transfer.notes}` : ""}`,
          branchName:
            item.transfer.toBranch?.name ??
            item.transfer.fromBranch?.name ??
            null,
          actorName: this.toActorName(item.transfer.user),
          referenceId: item.transfer.id,
        };
      }),
      ...uniquePurchaseItems.map((item) => {
        const isCancelled =
          item.purchase.status === "cancelled" ||
          item.purchase.status === "anulado" ||
          item.purchase.status === "anulada";
        const titleSuffix = isCancelled ? " (ANULADA)" : "";
        return {
          id: `purchase-${item.id}`,
          occurredAt: item.purchase.date.toISOString(),
          sourceType: "purchase" as const,
          direction: "in" as const,
          quantity: item.quantity,
          title: `Compra registrada${titleSuffix}`,
          detail: `Proveedor: ${item.purchase.supplier.name} | Método: ${item.purchase.paymentMethod}`,
          branchName: item.purchase.branch?.name ?? null,
          actorName: this.toActorName(item.purchase.buyer),
          referenceId: item.purchase.id,
        };
      }),
      ...saleItems.map((item) => {
        const clientNameStr = item.sale.clientName || "Cliente no registrado";
        const isCancelled =
          item.sale.status === "cancelada" ||
          item.sale.status === "cancelled" ||
          item.sale.status === "anulado" ||
          item.sale.status === "anulada";
        const titleSuffix = isCancelled ? " (ANULADA)" : "";
        return {
          id: `sale-${item.id}`,
          occurredAt: item.sale.date.toISOString(),
          sourceType: "sale" as const,
          direction: "out" as const,
          quantity: item.quantity,
          title: `Venta realizada${titleSuffix}`,
          detail: `Cliente: ${clientNameStr} | Pago: ${item.sale.paymentMethod} · Estado: ${item.sale.status}`,
          branchName: item.sale.branch?.name ?? null,
          actorName: this.toActorName(item.sale.seller),
          referenceId: item.sale.id,
        };
      }),
      ...filteredVehicleMovements.map((movement) => ({
        id: `vehicle-${movement.id}`,
        occurredAt: movement.createdAt.toISOString(),
        sourceType: "vehicle_movement" as const,
        direction: movement.quantity >= 0 ? ("out" as const) : ("in" as const),
        quantity: Math.abs(movement.quantity),
        title: `Movimiento en vehiculo: ${this.toVehicleMovementLabel(movement.type)}`,
        detail: `Vehículo: ${movement.vehicle.placa}${movement.reason ? ` | Motivo: ${movement.reason}` : ""}`,
        branchName: null,
        actorName: this.toActorName(movement.user),
        referenceId: movement.id,
      })),
      ...activityLogs.map((log) => {
        const metadata =
          (typeof log.metadata === "string"
            ? JSON.parse(log.metadata)
            : log.metadata) || {};
        const isCreate = log.action === "PRODUCT_CREATED";

        let qty = 0;
        let dir: "in" | "out" | "neutral" = "neutral";
        let diffDetails = "";

        if (!isCreate && metadata.newValues && metadata.oldValues) {
          const oldStock = metadata.oldValues.stock ?? 0;
          const newStock = metadata.newValues.stock ?? 0;
          if (newStock !== oldStock) {
            qty = Math.abs(newStock - oldStock);
            dir = newStock > oldStock ? "in" : "out";
          }

          const changedFields: string[] = [];
          const fields = [
            "name",
            "code",
            "purchasePrice",
            "salePrice",
            "minimumStock",
          ];
          const labels: Record<string, string> = {
            name: "Nombre",
            code: "Código",
            purchasePrice: "Precio Compra",
            salePrice: "Precio Venta",
            minimumStock: "Stock Mínimo",
          };

          for (const field of fields) {
            const oldVal = metadata.oldValues[field];
            const newVal = metadata.newValues[field];
            if (
              oldVal !== undefined &&
              newVal !== undefined &&
              oldVal !== newVal
            ) {
              changedFields.push(
                `${labels[field] || field} ("${oldVal}" -> "${newVal}")`,
              );
            }
          }
          if (changedFields.length > 0) {
            diffDetails = changedFields.join(" | ");
          }
        }

        return {
          id: `log-${log.id}`,
          occurredAt: log.timestamp.toISOString(),
          sourceType: "activity_log" as const,
          direction: dir,
          quantity: qty,
          title: isCreate
            ? "Producto registrado en el sistema"
            : `Edición de producto`,
          detail: diffDetails || log.description || undefined,
          branchName: null,
          actorName: this.toActorName(log.user),
          referenceId: log.id,
        };
      }),
    ];

    const hasCreationLog = activityLogs.some(
      (log) => log.action === "PRODUCT_CREATED",
    );
    if (!hasCreationLog && product.createdAt) {
      history.push({
        id: `synthetic-create-${product.id}`,
        occurredAt: product.createdAt.toISOString(),
        sourceType: "activity_log" as const,
        direction: "neutral" as const,
        quantity: 0,
        title: "Producto registrado en el sistema",
        detail: "Registro inicial del producto",
        branchName: null,
        actorName: product.createdByUser
          ? `${product.createdByUser.firstName} ${product.createdByUser.lastName}`
          : null,
        referenceId: product.id,
      });
    }

    return history
      .sort(
        (a, b) =>
          new Date(b.occurredAt).getTime() - new Date(a.occurredAt).getTime(),
      )
      .slice(0, limit);
  }
}
