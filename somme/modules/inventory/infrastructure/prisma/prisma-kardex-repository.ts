/**
 * Kardex Repository — Unified stock movement history from all sources.
 *
 * Queries StockEntry, StockTransfer items, Sale items, and Withdrawals,
 * normalizes them into KardexMovement objects, and returns them sorted by date.
 */

import type { Prisma, PrismaClient } from "@prisma/client";
import type {
  KardexMovement,
  KardexFilters,
  KardexProductSummary,
} from "../../domain/kardex";
import { classifyMovement } from "../../domain/kardex";

export class PrismaKardexRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async getMovements(filters: KardexFilters, additionalMovements: KardexMovement[] = []): Promise<{
    movements: KardexMovement[];
    total: number;
  }> {
    const page = filters.page || 1;
    const limit = Math.min(filters.limit || 50, 200);
    const offset = (page - 1) * limit;

    // Build date range filter
    const dateFilter: Record<string, Date> = {};
    if (filters.startDate) {
      dateFilter.gte = new Date(filters.startDate);
    }
    if (filters.endDate) {
      const end = new Date(filters.endDate);
      end.setHours(23, 59, 59, 999);
      dateFilter.lte = end;
    }

    const search = filters.search?.trim();
    const productIds = [...new Set([filters.productId, ...(filters.productIds ?? [])].filter(
      (productId): productId is string => Boolean(productId),
    ))];
    const take = offset + limit;
    const stockSourceMatchesType =
      !filters.source ||
      !filters.type ||
      (filters.source === "ajuste"
        ? filters.type === "ajuste"
        : ["compra", "devolucion", "otro"].includes(filters.source) &&
          (filters.type === "entrada" || filters.type === "salida"));
    const includeStockEntries =
      (!filters.source ||
        ["compra", "ajuste", "devolucion", "otro"].includes(filters.source)) &&
      (!filters.type || filters.type !== "transferencia") &&
      stockSourceMatchesType;
    const includeTransfers =
      (!filters.source || filters.source === "transferencia") &&
      (!filters.type || filters.type === "transferencia");
    const includeSales =
      (!filters.source || filters.source === "venta") &&
      (!filters.type || filters.type === "salida");
    const includeWithdrawals =
      (!filters.source || filters.source === "retiro") &&
      (!filters.type || filters.type === "salida");

    const stockEntryConditions: Prisma.StockEntryWhereInput[] = [
      {
        reason:
          filters.source === "compra" ||
          filters.source === "ajuste" ||
          filters.source === "devolucion"
            ? filters.source
            : filters.source === "otro"
              ? { notIn: ["compra", "ajuste", "devolucion", "transferencia"] }
              : { not: "transferencia" },
      },
    ];
    if (filters.type === "entrada") {
      stockEntryConditions.push({
        quantity: { gt: 0 },
        reason: { notIn: ["ajuste", "transferencia"] },
      });
    } else if (filters.type === "salida") {
      stockEntryConditions.push({
        quantity: { lt: 0 },
        reason: { notIn: ["ajuste", "transferencia"] },
      });
    } else if (filters.type === "ajuste") {
      stockEntryConditions.push({ reason: "ajuste" });
    }

    const stockEntryWhere: Prisma.StockEntryWhereInput = {
      ...(filters.branchId ? { branchId: filters.branchId } : {}),
      ...(Object.keys(dateFilter).length ? { date: dateFilter } : {}),
      AND: [
        ...stockEntryConditions,
        ...(productIds.length || filters.productCatalogId
          ? [{
              OR: [
                ...(productIds.length ? [{ productId: { in: productIds } }] : []),
                ...(filters.productCatalogId ? [{ productCatalogId: filters.productCatalogId }] : []),
              ],
            }]
          : []),
      ],
      ...(search
        ? {
            OR: [
              { id: { contains: search, mode: "insensitive" } },
              { product: { name: { contains: search, mode: "insensitive" } } },
              { product: { code: { contains: search, mode: "insensitive" } } },
              {
                user: { firstName: { contains: search, mode: "insensitive" } },
              },
              { user: { lastName: { contains: search, mode: "insensitive" } } },
            ],
          }
        : {}),
    };

    const transferConditions: Prisma.StockTransferWhereInput[] = [];
    if (filters.branchId) {
      transferConditions.push({
        OR: [
          { fromBranchId: filters.branchId },
          { toBranchId: filters.branchId },
        ],
      });
    }
    if (Object.keys(dateFilter).length) {
      transferConditions.push({ createdAt: dateFilter });
    }
    if (search) {
      transferConditions.push({
        OR: [
          { id: { contains: search, mode: "insensitive" } },
          { user: { firstName: { contains: search, mode: "insensitive" } } },
          { user: { lastName: { contains: search, mode: "insensitive" } } },
        ],
      });
    }

    const transferWhere: Prisma.StockTransferItemWhereInput = {
      transfer: { AND: transferConditions },
      ...(filters.productCatalogId || filters.productId
        ? { productCatalogId: filters.productCatalogId || filters.productId! }
        : {}),
      ...(search
        ? {
            OR: [
              {
                productCatalog: {
                  name: { contains: search, mode: "insensitive" },
                },
              },
              {
                productCatalog: {
                  code: { contains: search, mode: "insensitive" },
                },
              },
              { transfer: { id: { contains: search, mode: "insensitive" } } },
            ],
          }
        : {}),
    };

    const saleWhere: Prisma.SaleItemWhereInput = {
      sale: {
        status: "completada",
        ...(filters.branchId ? { branchId: filters.branchId } : {}),
        ...(Object.keys(dateFilter).length ? { date: dateFilter } : {}),
      },
      ...(productIds.length || filters.productCatalogId
        ? {
            AND: [{
              OR: [
                ...(productIds.length ? [{ productId: { in: productIds } }] : []),
                ...(filters.productCatalogId ? [{ productCatalogId: filters.productCatalogId }] : []),
              ],
            }],
          }
        : {}),
      ...(search
        ? {
            OR: [
              { id: { contains: search, mode: "insensitive" } },
              { product: { name: { contains: search, mode: "insensitive" } } },
              { product: { code: { contains: search, mode: "insensitive" } } },
              {
                sale: {
                  seller: {
                    firstName: { contains: search, mode: "insensitive" },
                  },
                },
              },
              {
                sale: {
                  seller: {
                    lastName: { contains: search, mode: "insensitive" },
                  },
                },
              },
            ],
          }
        : {}),
    };

    const withdrawalWhere: Prisma.WithdrawalWhereInput = {
      status: "completed",
      ...(productIds.length || filters.productCatalogId
        ? {
            AND: [{
              OR: [
                ...(productIds.length ? [{ productId: { in: productIds } }] : []),
                ...(filters.productCatalogId ? [{ productCatalogId: filters.productCatalogId }] : []),
              ],
            }],
          }
        : {}),
      ...(filters.branchId ? { branchId: filters.branchId } : {}),
      ...(Object.keys(dateFilter).length ? { date: dateFilter } : {}),
      ...(search
        ? {
            OR: [
              { id: { contains: search, mode: "insensitive" } },
              { product: { name: { contains: search, mode: "insensitive" } } },
              { product: { code: { contains: search, mode: "insensitive" } } },
              {
                user: { firstName: { contains: search, mode: "insensitive" } },
              },
              { user: { lastName: { contains: search, mode: "insensitive" } } },
            ],
          }
        : {}),
    };

    // Each source only returns enough rows to determine the requested global page.
    const [
      stockEntries,
      stockTransfers,
      saleItems,
      withdrawals,
      entryCount,
      transferCount,
      saleCount,
      withdrawalCount,
    ] = await Promise.all([
      // 1. StockEntry (purchases, adjustments, returns)
      includeStockEntries
        ? this.prisma.stockEntry.findMany({
            where: stockEntryWhere,
            include: {
              product: { select: { id: true, name: true, code: true } },
              productCatalog: { select: { id: true } },
              branch: { select: { id: true, name: true } },
              user: { select: { id: true, firstName: true, lastName: true } },
            },
            orderBy: { date: "desc" },
            take,
          })
        : Promise.resolve([]),

      // 2. StockTransfer items (inter-branch transfers)
      includeTransfers
        ? this.prisma.stockTransferItem.findMany({
            where: transferWhere,
            include: {
              productCatalog: { select: { id: true, name: true, code: true } },
              transfer: {
                include: {
                  fromBranch: { select: { id: true, name: true } },
                  toBranch: { select: { id: true, name: true } },
                  user: {
                    select: { id: true, firstName: true, lastName: true },
                  },
                },
              },
            },
            orderBy: { transfer: { createdAt: "desc" } },
            take,
          })
        : Promise.resolve([]),

      // 3. Sale items (stock decrements on completed sales)
      includeSales
        ? this.prisma.saleItem.findMany({
            where: saleWhere,
            include: {
              sale: {
                include: {
                  branch: { select: { id: true, name: true } },
                  seller: {
                    select: { id: true, firstName: true, lastName: true },
                  },
                  client: {
                    select: { firstName: true, lastName: true },
                  },
                },
              },
              product: { select: { id: true, name: true, code: true } },
            },
            orderBy: { sale: { date: "desc" } },
            take,
          })
        : Promise.resolve([]),

      // 4. Withdrawals (product withdrawals)
      includeWithdrawals
        ? this.prisma.withdrawal.findMany({
            where: withdrawalWhere,
            include: {
              product: { select: { id: true, name: true, code: true } },
              productCatalog: { select: { id: true } },
              branch: { select: { id: true, name: true } },
              user: { select: { id: true, firstName: true, lastName: true } },
            },
            orderBy: { date: "desc" },
            take,
          })
        : Promise.resolve([]),
      includeStockEntries
        ? this.prisma.stockEntry.count({ where: stockEntryWhere })
        : 0,
      includeTransfers
        ? this.prisma.stockTransferItem.count({ where: transferWhere })
        : 0,
      includeSales ? this.prisma.saleItem.count({ where: saleWhere }) : 0,
      includeWithdrawals
        ? this.prisma.withdrawal.count({ where: withdrawalWhere })
        : 0,
    ]);

    // Normalize all sources into KardexMovement[]
    const allMovements: KardexMovement[] = [];

    // StockEntry movements
    for (const entry of stockEntries) {
      const { type, source } = classifyMovement(entry.reason, entry.quantity);
      if (filters.type && type !== filters.type) continue;
      if (filters.source && source !== filters.source) continue;

      allMovements.push({
        id: entry.id,
        date: entry.date,
        productId: entry.productId,
        productCatalogId: entry.productCatalogId,
        productName: entry.productName || entry.product.name,
        productCode: entry.product.code,
        branchId: entry.branchId,
        branchName: entry.branch?.name || null,
        type,
        source,
        quantity: entry.quantity,
        stockBefore: entry.stockBefore,
        stockAfter: entry.stockAfter,
        unitPrice: null,
        referenceId: entry.id,
        referenceCode: `StockEntry-${entry.id.slice(0, 8)}`,
        userId: entry.userId,
        userName: `${entry.user.firstName} ${entry.user.lastName}`,
        notes: entry.notes,
      });
    }

    // StockTransfer movements
    for (const item of stockTransfers) {
      const transfer = item.transfer;
      const isOutgoing = Boolean(filters.branchId && transfer.fromBranchId === filters.branchId);

      const quantity = filters.branchId && isOutgoing ? -item.quantity : item.quantity;
      const { type, source } = classifyMovement("transferencia", quantity);
      if (filters.type && type !== filters.type) continue;
      if (filters.source && source !== filters.source) continue;

      allMovements.push({
        id: `${transfer.id}-${item.id}`,
        date: transfer.createdAt,
        productId: item.productCatalogId,
        productCatalogId: item.productCatalogId,
        productName: item.productCatalog.name,
        productCode: item.productCatalog.code,
        branchId: filters.branchId
          ? isOutgoing
            ? (transfer.fromBranchId ?? null)
            : (transfer.toBranchId ?? null)
          : null,
        branchName: filters.branchId
          ? isOutgoing
            ? (transfer.fromBranch?.name ?? null)
            : (transfer.toBranch?.name ?? null)
          : `${transfer.fromBranch?.name ?? "Origen"} → ${transfer.toBranch?.name ?? "Destino"}`,
        type,
        source,
        quantity,
        stockBefore: null,
        stockAfter: null,
        unitPrice: null,
        referenceId: transfer.id,
        referenceCode: `Transfer-${transfer.id.slice(0, 8)}`,
        userId: transfer.userId,
        userName: `${transfer.user.firstName} ${transfer.user.lastName}`,
        notes: transfer.notes,
      });
    }

    // Sale item movements (stock exits)
    for (const item of saleItems) {
      if (filters.type && filters.type !== "salida") continue;
      if (filters.source && filters.source !== "venta") continue;
      const clientName = item.sale.clientName?.trim() ||
        `${item.sale.client?.firstName ?? ""} ${item.sale.client?.lastName ?? ""}`.trim() ||
        null

      allMovements.push({
        id: `${item.saleId}-${item.id}`,
        date: item.sale.date,
        productId: item.productId,
        productCatalogId: null,
        productName: item.productName || item.product?.name || "Producto",
        productCode: item.product?.code || null,
        branchId: item.sale.branchId,
        branchName: item.sale.branch?.name || null,
        type: "salida",
        source: "venta",
        quantity: -item.quantity,
        stockBefore: null,
        stockAfter: null,
        unitPrice: Number(item.price),
        referenceId: item.saleId,
        referenceCode: `Venta-${item.saleId.slice(0, 8)}`,
        userId: item.sale.sellerUserId,
        userName: item.sale.seller
          ? `${item.sale.seller.firstName} ${item.sale.seller.lastName}`
          : "Vendedor",
        notes: null,
        clientName,
      });
    }

    // Withdrawal movements (stock exits)
    for (const withdrawal of withdrawals) {
      if (filters.type && filters.type !== "salida") continue;
      if (filters.source && filters.source !== "retiro") continue;

      allMovements.push({
        id: withdrawal.id,
        date: withdrawal.date,
        productId: withdrawal.productId,
        productCatalogId: withdrawal.productCatalogId,
        productName: withdrawal.productName || withdrawal.product.name,
        productCode: withdrawal.product.code,
        branchId: withdrawal.branchId,
        branchName: withdrawal.branch?.name || null,
        type: "salida",
        source: "retiro",
        quantity: -withdrawal.quantity,
        stockBefore: null,
        stockAfter: null,
        unitPrice: null,
        referenceId: withdrawal.id,
        referenceCode: `Retiro-${withdrawal.id.slice(0, 8)}`,
        userId: withdrawal.userId,
        userName: `${withdrawal.user.firstName} ${withdrawal.user.lastName}`,
        notes: withdrawal.notes,
      });
    }

    const includedAdditionalMovements = additionalMovements.filter((movement) =>
      (!filters.type || movement.type === filters.type) &&
      (!filters.source || movement.source === filters.source),
    )
    allMovements.push(...includedAdditionalMovements)

    // Sort by date descending
    allMovements.sort((a, b) => {
      const dateA = new Date(a.date).getTime();
      const dateB = new Date(b.date).getTime();
      return dateB - dateA;
    });

    const total = entryCount + transferCount + saleCount + withdrawalCount + includedAdditionalMovements.length
    const paginated = allMovements.slice(offset, offset + limit);

    return { movements: paginated, total };
  }

  async getMovementStats(filters: Pick<
    KardexFilters,
    "productId" | "productIds" | "productCatalogId" | "branchId" | "startDate" | "endDate"
  >): Promise<{ entries: number; exits: number; transfers: number }> {
    const dateFilter: Record<string, Date> = {};
    if (filters.startDate) {
      dateFilter.gte = new Date(filters.startDate);
    }
    if (filters.endDate) {
      const end = new Date(filters.endDate);
      end.setHours(23, 59, 59, 999);
      dateFilter.lte = end;
    }

    const productIds = [...new Set([filters.productId, ...(filters.productIds ?? [])].filter(
      (productId): productId is string => Boolean(productId),
    ))];
    const productMatch = productIds.length || filters.productCatalogId
      ? {
          AND: [{
            OR: [
              ...(productIds.length ? [{ productId: { in: productIds } }] : []),
              ...(filters.productCatalogId ? [{ productCatalogId: filters.productCatalogId }] : []),
            ],
          }],
        }
      : {};
    const stockEntryBase = {
      ...(filters.branchId ? { branchId: filters.branchId } : {}),
      ...(Object.keys(dateFilter).length ? { date: dateFilter } : {}),
      reason: { notIn: ["transferencia"] },
      ...productMatch,
    };
    const saleWhere = {
      sale: {
        status: "completada",
        ...(filters.branchId ? { branchId: filters.branchId } : {}),
        ...(Object.keys(dateFilter).length ? { date: dateFilter } : {}),
      },
      ...productMatch,
    };
    const withdrawalWhere = {
      status: "completed",
      ...(filters.branchId ? { branchId: filters.branchId } : {}),
      ...(Object.keys(dateFilter).length ? { date: dateFilter } : {}),
      ...productMatch,
    };
    const transferConditions: Prisma.StockTransferWhereInput[] = [];
    if (filters.branchId) {
      transferConditions.push({
        OR: [
          { fromBranchId: filters.branchId },
          { toBranchId: filters.branchId },
        ],
      });
    }
    if (Object.keys(dateFilter).length) {
      transferConditions.push({ createdAt: dateFilter });
    }
    const receivedTransferConditions: Prisma.StockTransferWhereInput[] = [
      {
        toBranchId: filters.branchId ? filters.branchId : { not: null },
      },
    ];
    if (Object.keys(dateFilter).length) {
      receivedTransferConditions.push({ createdAt: dateFilter });
    }
    const transferWhere: Prisma.StockTransferItemWhereInput = {
      ...(filters.productCatalogId || filters.productId
        ? { productCatalogId: filters.productCatalogId || filters.productId! }
        : {}),
      transfer: { AND: transferConditions },
    };
    const receivedTransferWhere: Prisma.StockTransferItemWhereInput = {
      ...(filters.productCatalogId || filters.productId
        ? { productCatalogId: filters.productCatalogId || filters.productId! }
        : {}),
      transfer: { AND: receivedTransferConditions },
    };

    const [entries, stockExits, sales, withdrawals, receivedTransfers, transfers] = await Promise.all([
      this.prisma.stockEntry.aggregate({
        where: { ...stockEntryBase, quantity: { gt: 0 } },
        _sum: { quantity: true },
      }),
      this.prisma.stockEntry.aggregate({
        where: { ...stockEntryBase, quantity: { lt: 0 } },
        _sum: { quantity: true },
      }),
      this.prisma.saleItem.aggregate({ where: saleWhere, _sum: { quantity: true } }),
      this.prisma.withdrawal.aggregate({ where: withdrawalWhere, _sum: { quantity: true } }),
      this.prisma.stockTransferItem.aggregate({ where: receivedTransferWhere, _sum: { quantity: true } }),
      this.prisma.stockTransferItem.aggregate({ where: transferWhere, _sum: { quantity: true } }),
    ]);

    return {
      entries: Number(entries._sum.quantity ?? 0) + Number(receivedTransfers._sum.quantity ?? 0),
      exits: Math.abs(Number(stockExits._sum.quantity ?? 0)) +
        Number(sales._sum.quantity ?? 0) +
        Number(withdrawals._sum.quantity ?? 0),
      transfers: Number(transfers._sum.quantity ?? 0),
    };
  }

  async getProductSummaries(
    filters: Omit<KardexFilters, "type" | "source" | "page" | "limit">,
  ): Promise<KardexProductSummary[]> {
    // Get current stock from ProductBranchInventory
    const where: Record<string, unknown> = {
      status: "active",
      productCatalog: { active: true },
    };
    if (filters.branchId && filters.branchId !== "all") {
      where.branchId = filters.branchId;
    }
    if (filters.productId) {
      where.productCatalogId = filters.productId;
    }

    const entries = await this.prisma.productBranchInventory.findMany({
      where,
      include: {
        branch: { select: { id: true, name: true } },
        productCatalog: { select: { id: true, code: true, name: true } },
      },
    });

    // Aggregate by product+branch
    const summaryMap = new Map<string, KardexProductSummary>();

    for (const entry of entries) {
      const key = `${entry.productCatalogId}-${entry.branchId || "all"}`;
      const existing = summaryMap.get(key);

      if (existing) {
        existing.currentStock += entry.stock;
      } else {
        summaryMap.set(key, {
          productId: entry.productCatalogId,
          productName: entry.productCatalog.name,
          productCode: entry.productCatalog.code,
          branchId: entry.branchId,
          branchName: entry.branch?.name || null,
          currentStock: entry.stock,
          totalEntries: 0,
          totalExits: 0,
          netMovement: 0,
          lastMovementDate: null,
        });
      }
    }

    return Array.from(summaryMap.values());
  }

  async getLowStockAlerts(
    branchId?: string | null,
  ): Promise<import("../../domain/kardex").LowStockAlert[]> {
    const where: Record<string, unknown> = {
      status: "active",
      productCatalog: {
        active: true,
        minimumStock: { gt: 0 },
      },
    };
    if (branchId && branchId !== "all") {
      where.branchId = branchId;
    }

    const entries = await this.prisma.productBranchInventory.findMany({
      where,
      include: {
        branch: { select: { id: true, name: true } },
        productCatalog: {
          select: {
            id: true,
            code: true,
            name: true,
            minimumStock: true,
            unit: true,
            category: { select: { name: true } },
          },
        },
      },
    });

    const alerts: import("../../domain/kardex").LowStockAlert[] = [];

    for (const entry of entries) {
      if (entry.stock <= entry.productCatalog.minimumStock) {
        alerts.push({
          productId: entry.productCatalogId,
          productCatalogId: entry.productCatalogId,
          productName: entry.productCatalog.name,
          productCode: entry.productCatalog.code,
          branchId: entry.branchId,
          branchName: entry.branch?.name || null,
          currentStock: entry.stock,
          minimumStock: entry.productCatalog.minimumStock,
          unit: entry.productCatalog.unit,
          deficit: entry.productCatalog.minimumStock - entry.stock,
          category: entry.productCatalog.category?.name || null,
        });
      }
    }

    // Sort by deficit descending (most urgent first)
    alerts.sort((a, b) => b.deficit - a.deficit);

    return alerts;
  }
}
