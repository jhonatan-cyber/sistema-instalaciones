import type { Prisma, PrismaClient } from "@prisma/client";
import {
  resolveTransactionProduct,
  resolveTransactionProductName,
  withFrozenProductName,
} from "@/modules/products-catalog/domain/services/TransactionPresenter";
import type {
  ListSalesFilters,
  SalesQueryRepository,
} from "../../application/ports/sales-query-repository";
import {
  boliviaDateRange,
  startOfDayBolivia,
  endOfDayBolivia,
  todayBoliviaRange,
  weekBoliviaRange,
  monthBoliviaRange,
  previousMonthBoliviaRange,
  yearBoliviaRange,
} from "@/lib/server/date-utils";

export class PrismaSalesQueryRepository implements SalesQueryRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async listPaginated(filters: ListSalesFilters) {
    const whereClause = this.buildWhereClause(filters);
    const page = Math.max(1, Number(filters.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(filters.limit) || 20));
    const skip = (page - 1) * limit;

    const [total, sales] = await Promise.all([
      this.prisma.sale.count({ where: whereClause }),
      this.prisma.sale.findMany({
        where: whereClause,
        include: {
          client: true,
          seller: true,
          branch: true,
          items: {
            include: {
              product: true,
              productCatalog: true,
            },
          },
        },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
    ]);

    const data = sales.map((sale) => ({
      id: sale.id,
      date: sale.date.toISOString(),
      clientId: sale.clientId,
      client: sale.client,
      clientName: sale.client
        ? `${sale.client.firstName} ${sale.client.lastName}`
        : sale.clientName || "Cliente Manual",
      sellerUserId: sale.sellerUserId,
      seller: sale.seller,
      sellerName: `${sale.seller.firstName} ${sale.seller.lastName}`,
      branchId: sale.branchId,
      branch: sale.branch,
      branchName: sale.branch?.name || null,
      items: sale.items.map((item) => ({
        productId: item.productId,
        // El nombre congelado se impone sobre el producto porque la UI lee
        // `item.product.name`.
        product: withFrozenProductName(
          resolveTransactionProduct(item.product, item.productCatalog),
          item.productName,
        ),
        productName: resolveTransactionProductName({
          product: item.product,
          productCatalog: item.productCatalog,
          snapshotName: item.productName,
          productId: item.productId,
        }),
        quantity: item.quantity,
        price: item.price,
        priceType: (item as { priceType?: string | null }).priceType ?? null,
        subtotal: item.subtotal,
        serialNumbers:
          (item as { serialNumbers?: string[] }).serialNumbers ?? [],
      })),
      subtotal: sale.subtotal,
      tax: sale.tax,
      discount: sale.discount,
      total: sale.total,
      paymentMethod: sale.paymentMethod,
      payments: sale.payments as { method: string; amount: number }[] | null,
      status: sale.status,
      installationStatus: sale.installationStatus,
      installationCost: sale.installationCost,
      saleDetails: sale.saleDetails,
      notes: sale.notes,
      installationDetails: sale.installationDetails,
      installerId: sale.installerId,
      quotationId: sale.quotationId,
      createdAt: sale.createdAt.toISOString(),
    }));

    return {
      data,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  private buildWhereClause(filters: ListSalesFilters): Prisma.SaleWhereInput {
    const whereClause: Prisma.SaleWhereInput = {};

    if (filters.installerId) {
      whereClause.installerId = filters.installerId;
    }

    if (filters.branchId) {
      whereClause.branchId = filters.branchId;
    }

    if (filters.status && filters.status !== "all") {
      whereClause.status = filters.status;
    }

    if (filters.paymentMethod && filters.paymentMethod !== "all") {
      const method = filters.paymentMethod.toLowerCase().trim();
      if (method === "mixto") {
        whereClause.paymentMethod = "mixto";
      } else {
        // Para métodos no mixtos, incluir ventas mixtas SOLO si realmente contienen ese método en payments JSON
        // Usamos string_contains sobre el JSON serializado para verificar sin raw SQL
        whereClause.OR = [
          { paymentMethod: method },
          {
            paymentMethod: "mixto",
            payments: {
              string_contains: `"method":"${method}"`,
            } as unknown as Prisma.JsonFilter,
          },
          // Fallback para mixto con mayúsculas o formato legacy
          {
            paymentMethod: "mixto",
            payments: {
              string_contains: method,
            } as unknown as Prisma.JsonFilter,
          },
        ];
      }
    }

    const dateRange = resolveSaleDateRange(filters);
    if (dateRange) {
      whereClause.date = dateRange;
    }

    const normalizedSearch = filters.search?.trim();
    if (normalizedSearch) {
      // Preservar filtros ya en OR (paymentMethod mixto) intersectando con AND
      const searchOr: Prisma.SaleWhereInput[] = [
        { id: { contains: normalizedSearch } },
        { clientName: { contains: normalizedSearch, mode: "insensitive" } },
        { clientPhone: { contains: normalizedSearch, mode: "insensitive" } },
        {
          client: {
            firstName: { contains: normalizedSearch, mode: "insensitive" },
          },
        },
        {
          client: {
            lastName: { contains: normalizedSearch, mode: "insensitive" },
          },
        },
      ];
      if (whereClause.OR) {
        const existingOr = whereClause.OR;
        delete whereClause.OR;
        whereClause.AND = [{ OR: existingOr }, { OR: searchOr }];
      } else {
        whereClause.OR = searchOr;
      }
    }

    return whereClause;
  }

  async list(filters: ListSalesFilters) {
    // Si se solicitan page/limit, delegar a la implementación paginada (Fase 9)
    if (filters.page != null || filters.limit != null) {
      return this.listPaginated(filters);
    }
    const whereClause = this.buildWhereClause(filters);

    const sales = await this.prisma.sale.findMany({
      where: whereClause,
      include: {
        client: true,
        seller: true,
        installer: true,
        branch: true,
        items: {
          include: {
            product: true,
            productCatalog: true,
          },
        },
        installation: {
          include: {
            kits: {
              include: {
                kit: true,
              },
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return sales.map((sale) => ({
      id: sale.id,
      date: sale.date.toISOString(),
      clientId: sale.clientId,
      client: sale.client,
      clientName: sale.client
        ? `${sale.client.firstName} ${sale.client.lastName}`
        : sale.clientName || "Cliente Manual",
      sellerUserId: sale.sellerUserId,
      seller: sale.seller,
      sellerName: `${sale.seller.firstName} ${sale.seller.lastName}`,
      branchId: sale.branchId,
      branch: sale.branch,
      branchName: sale.branch?.name || null,
      items: sale.items.map((item) => ({
        productId: item.productId,
        // El nombre congelado se impone sobre el producto porque la UI lee
        // `item.product.name`.
        product: withFrozenProductName(
          resolveTransactionProduct(item.product, item.productCatalog),
          item.productName,
        ),
        productName: resolveTransactionProductName({
          product: item.product,
          productCatalog: item.productCatalog,
          snapshotName: item.productName,
          productId: item.productId,
        }),
        quantity: item.quantity,
        price: item.price,
        priceType: (item as { priceType?: string | null }).priceType ?? null,
        subtotal: item.subtotal,
        serialNumbers:
          (item as { serialNumbers?: string[] }).serialNumbers ?? [],
      })),
      subtotal: sale.subtotal,
      tax: sale.tax,
      discount: sale.discount,
      total: sale.total,
      paymentMethod: sale.paymentMethod,
      payments: sale.payments as { method: string; amount: number }[] | null,
      status: sale.status,
      installationStatus: sale.installationStatus,
      installationCost: sale.installationCost,
      saleDetails: sale.saleDetails,
      notes: sale.notes,
      installationDetails: sale.installationDetails,
      installerId: sale.installerId,
      installer: sale.installer,
      installerName: sale.installer
        ? `${sale.installer.firstName} ${sale.installer.lastName}`
        : null,
      installerCommission: sale.installerCommission,
      installationScheduledAt: sale.installationScheduledAt
        ? sale.installationScheduledAt.toISOString()
        : null,
      kits: sale.installation?.kits || [],
      quotationId: sale.quotationId,
      createdAt: sale.createdAt.toISOString(),
    }));
  }
}

function resolveSaleDateRange(
  filters: ListSalesFilters,
): Prisma.DateTimeFilter | undefined {
  if (filters.date) {
    // Filtro por día específico usando zona horaria Bolivia
    const { gte, lte } = boliviaDateRange(filters.date, filters.date);
    return { gte, lte };
  }

  const dateFilter = filters.dateFilter;
  if (!dateFilter || dateFilter === "all") {
    return undefined;
  }

  const now = new Date();
  const start = new Date();

  switch (dateFilter) {
    case "today":
      return todayBoliviaRange();
    case "week":
      return weekBoliviaRange();
    case "month":
      return monthBoliviaRange();
    case "previous-month":
      return previousMonthBoliviaRange();
    case "year":
      return yearBoliviaRange();
    case "custom":
      return resolveCustomDateRange(filters.startDate, filters.endDate);
    default:
      return undefined;
  }
}

function resolveCustomDateRange(
  startDate?: string | null,
  endDate?: string | null,
): Prisma.DateTimeFilter | undefined {
  if (!startDate && !endDate) {
    return undefined;
  }

  const range: Prisma.DateTimeFilter = {};

  if (startDate) {
    range.gte = startOfDayBolivia(startDate);
  }

  if (endDate) {
    range.lte = endOfDayBolivia(endDate);
  }

  return range;
}
