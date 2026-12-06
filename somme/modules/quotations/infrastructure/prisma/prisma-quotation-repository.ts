import { prisma } from "@/lib/prisma";
import { todayBoliviaRange } from "@/lib/server/date-utils";
import type {
  CreateQuotationInput,
  QuotationStatus,
  UpdateQuotationInput,
} from "../../domain/quotation";
import type {
  CreateQuotationRepository,
  UpdateQuotationRepository,
  QuotationQueryRepository,
  ListQuotationsFilters,
  QuotationResponse,
} from "../../application/ports/quotation-repository";
import { presentQuotation } from "../presenters/quotation-presenter";
import { resolveQuotationItemNames } from "./quotation-item-names";

export class PrismaQuotationQueryRepository implements QuotationQueryRepository {
  private buildWhereClause(
    filters: ListQuotationsFilters,
  ): Record<string, unknown> {
    const where: Record<string, unknown> = {};

    if (filters.search) {
      where.OR = [
        {
          client: {
            firstName: { contains: filters.search, mode: "insensitive" },
          },
        },
        {
          client: {
            lastName: { contains: filters.search, mode: "insensitive" },
          },
        },
        { clientName: { contains: filters.search, mode: "insensitive" } },
        {
          seller: {
            firstName: { contains: filters.search, mode: "insensitive" },
          },
        },
        {
          seller: {
            lastName: { contains: filters.search, mode: "insensitive" },
          },
        },
      ];
    }

    if (filters.status) {
      where.status = filters.status;
    }

    if (filters.dateFilter && filters.dateFilter !== "all") {
      const now = new Date();
      const startDate = new Date();

      switch (filters.dateFilter) {
        case "today":
          where.date = { gte: todayBoliviaRange().gte };
          break;
        case "week":
          startDate.setDate(now.getDate() - 7);
          where.date = { gte: startDate };
          break;
        case "month":
          startDate.setMonth(now.getMonth() - 1);
          where.date = { gte: startDate };
          break;
        case "year":
          startDate.setFullYear(now.getFullYear() - 1);
          where.date = { gte: startDate };
          break;
      }
    }

    return where;
  }

  async list(filters: ListQuotationsFilters): Promise<QuotationResponse[]> {
    const quotations = await prisma.quotation.findMany({
      where: this.buildWhereClause(filters),
      include: {
        client: true,
        seller: true,
        items: {
          include: {
            product: true,
            productCatalog: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return quotations.map((quotation) =>
      presentQuotation(
        quotation as unknown as Parameters<typeof presentQuotation>[0],
      ),
    );
  }

  async getById(id: string): Promise<QuotationResponse | null> {
    const quotation = await prisma.quotation.findUnique({
      where: { id },
      include: {
        client: true,
        seller: true,
        items: {
          include: {
            product: true,
            productCatalog: true,
          },
        },
      },
    });

    if (!quotation) return null;

    return presentQuotation(quotation);
  }
}

export class PrismaCreateQuotationRepository implements CreateQuotationRepository {
  async create(input: CreateQuotationInput): Promise<QuotationResponse> {
    const productIds = [
      ...new Set(
        input.items
          .map((item) => item.productId)
          .filter(
            (id): id is string => typeof id === "string" && id.length > 0,
          ),
      ),
    ];

    const productCatalogMap = new Map(
      (
        await prisma.product.findMany({
          where: { id: { in: productIds } },
          select: { id: true, catalogProductId: true },
        })
      ).map((p) => [p.id, p.catalogProductId ?? null]),
    );

    // El nombre se congela en el servidor: renombrar el producto despues no
    // debe reescribir la cotizacion.
    const frozenItemNames = await resolveQuotationItemNames(input.items);

    const quotation = await prisma.quotation.create({
      data: {
        date: new Date(input.date),
        clientId: input.clientId || null,
        clientName: input.clientName || null,
        clientPhone: input.clientPhone || null,
        sellerUserId: input.sellerUserId,
        subtotal: input.subtotal,
        tax: input.tax,
        discount: input.discount,
        shippingCost: input.shippingCost || 0,
        installationCost: input.installationCost || 0,
        iva: input.iva !== undefined ? input.iva : 16,
        installationDetail: input.installationDetail || null,
        notes: input.notes || null,
        total: input.total,
        validUntil: new Date(input.validUntil),
        status: "activa",
        items: {
          create: input.items.map((item) => ({
            productId: item.productId || null,
            productCatalogId: item.productId
              ? (productCatalogMap.get(item.productId) ?? null)
              : null,
            productName: item.productId
              ? (frozenItemNames.get(item.productId) ?? null)
              : item.productName?.trim() || null,
            quantity: item.quantity,
            price: item.price,
            subtotal: item.subtotal,
          })),
        },
      },
      include: {
        client: true,
        seller: true,
        items: {
          include: {
            product: true,
            productCatalog: true,
          },
        },
      },
    });

    return presentQuotation(quotation);
  }
}

export class PrismaUpdateQuotationRepository implements UpdateQuotationRepository {
  async update(
    id: string,
    input: UpdateQuotationInput,
  ): Promise<QuotationResponse> {
    const productIds = [
      ...new Set(
        input.items
          .map((item) => item.productId)
          .filter(
            (id): id is string => typeof id === "string" && id.length > 0,
          ),
      ),
    ];

    const productCatalogMap = new Map(
      (
        await prisma.product.findMany({
          where: { id: { in: productIds } },
          select: { id: true, catalogProductId: true },
        })
      ).map((p) => [p.id, p.catalogProductId ?? null]),
    );

    // Al editar, las lineas se recrean: vuelve a congelar el nombre vigente.
    const frozenItemNames = await resolveQuotationItemNames(input.items);

    const quotation = await prisma.quotation.update({
      where: { id },
      data: {
        date: new Date(input.date),
        clientId: input.clientId || null,
        clientName: input.clientName || null,
        clientPhone: input.clientPhone || null,
        sellerUserId: input.sellerUserId,
        subtotal: input.subtotal,
        tax: input.tax,
        discount: input.discount,
        shippingCost: input.shippingCost || 0,
        installationCost: input.installationCost || 0,
        iva: input.iva !== undefined ? input.iva : 16,
        installationDetail: input.installationDetail || null,
        notes: input.notes || null,
        total: input.total,
        validUntil: new Date(input.validUntil),
        status: input.status || "activa",
        items: {
          deleteMany: {},
          create: input.items.map((item) => ({
            productId: item.productId || null,
            productCatalogId: item.productId
              ? (productCatalogMap.get(item.productId) ?? null)
              : null,
            productName: item.productId
              ? (frozenItemNames.get(item.productId) ?? null)
              : item.productName?.trim() || null,
            quantity: item.quantity,
            price: item.price,
            subtotal: item.subtotal,
          })),
        },
      },
      include: {
        client: true,
        seller: true,
        items: {
          include: {
            product: true,
            productCatalog: true,
          },
        },
      },
    });

    return presentQuotation(quotation);
  }

  async delete(id: string): Promise<{ success: boolean }> {
    await prisma.quotation.delete({ where: { id } });
    return { success: true };
  }

  async updateStatus(
    id: string,
    status: QuotationStatus,
  ): Promise<QuotationResponse> {
    const quotation = await prisma.quotation.update({
      where: { id },
      data: { status },
      include: {
        client: true,
        seller: true,
        items: {
          include: {
            product: true,
            productCatalog: true,
          },
        },
      },
    });

    return presentQuotation(quotation);
  }
}
