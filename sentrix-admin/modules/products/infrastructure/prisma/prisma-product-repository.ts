import { prisma } from "@/lib/prisma";
import { PrismaProductHistoryRepository } from "./prisma-product-history-repository";
import {
  buildAdminProductWhere,
  serializeAdminProduct,
  serializeGroupedAdminProducts,
} from "@/modules/products-catalog/infrastructure/mappers/ProductMapper";
import type {
  ProductExportItem,
  ProductResponse,
  ProductListResponse,
} from "../../application/ports/product-repository";

export type { ProductInput } from "../../domain/product";

export class PrismaProductQueryRepository extends PrismaProductHistoryRepository {
  async list(params: {
    search?: string;
    categoryId?: string;
    subcategoryId?: string;
    supplierId?: string;
    brandId?: string;
    branchId?: string;
    lowStock?: boolean;
    page?: number;
    limit?: number;
    grouped?: boolean;
    customerPriceMultiplier?: number;
  }): Promise<ProductListResponse> {
    const {
      search,
      categoryId,
      subcategoryId,
      supplierId,
      brandId,
      branchId,
      lowStock = false,
      page = 1,
      limit = 50,
      grouped = true,
    } = params;

    const pageNum = typeof page === "string" ? parseInt(page) : page;
    const limitNum = typeof limit === "string" ? parseInt(limit) : limit;
    const skip = (pageNum - 1) * limitNum;

    const where = await buildAdminProductWhere({
      search,
      categoryId,
      subcategoryId,
      supplierId,
      brandId,
      branchId,
      lowStock: grouped ? false : lowStock,
      customerPriceMultiplier: params.customerPriceMultiplier,
    });

    const productInclude = {
      category: true,
      parent: true,
      supplier: true,
      branch: true,
      brand: true,
      createdByUser: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
        },
      },
    };

    if (grouped) {
      const products = await prisma.product.findMany({
        where,
        include: productInclude,
        orderBy: [{ name: "asc" }, { createdAt: "asc" }],
      });

      const groupedProducts = serializeGroupedAdminProducts(products).filter(
        (product) => (lowStock ? (product.lowStockBranchCount ?? 0) > 0 : true),
      );

      const paginatedProducts = groupedProducts.slice(skip, skip + limitNum);

      return {
        data: paginatedProducts as unknown as ProductResponse[],
        pagination: {
          total: groupedProducts.length,
          page: pageNum,
          limit: limitNum,
          totalPages: Math.ceil(groupedProducts.length / limitNum),
        },
      };
    }

    const [total, paginatedProducts] = await Promise.all([
      prisma.product.count({ where }),
      prisma.product.findMany({
        where,
        include: productInclude,
        orderBy: [{ name: "asc" }, { createdAt: "asc" }],
        skip,
        take: limitNum,
      }),
    ]);

    return {
      data: paginatedProducts.map(
        serializeAdminProduct,
      ) as unknown as ProductResponse[],
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum),
      },
    };
  }

  async getById(
    id: string,
    branchId?: string,
  ): Promise<ProductResponse | null> {
    const product = await prisma.product.findFirst({
      where: { id, ...(branchId ? { branchId } : {}) },
      include: {
        category: true,
        parent: true,
        supplier: true,
        branch: true,
        brand: true,
        createdByUser: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    });

    if (!product) return null;

    if (product.catalogProductId) {
      const siblingProducts = await prisma.product.findMany({
        where: {
          catalogProductId: product.catalogProductId,
          ...(branchId ? { branchId } : {}),
        },
        include: {
          category: true,
          parent: true,
          supplier: true,
          branch: true,
          brand: true,
          createdByUser: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
            },
          },
        },
        orderBy: [{ name: "asc" }, { createdAt: "asc" }],
      });

      const groupedProduct = serializeGroupedAdminProducts(siblingProducts)[0];

      if (groupedProduct) {
        return groupedProduct as unknown as ProductResponse;
      }
    }

    return serializeAdminProduct(product) as unknown as ProductResponse;
  }

  async getByCode(code: string): Promise<ProductResponse | null> {
    const product = await prisma.product.findFirst({
      where: { code },
      include: {
        category: true,
        parent: true,
        supplier: true,
        branch: true,
        brand: true,
        createdByUser: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    });

    if (!product) return null;

    return serializeAdminProduct(product) as unknown as ProductResponse;
  }

  async listForExport(params: {
    search?: string;
    categoryId?: string | null;
    supplierId?: string | null;
    branchId?: string | null;
  }): Promise<ProductExportItem[]> {
    const where = buildAdminProductWhere({
      activeOnly: true,
      search: params.search ?? "",
      categoryId: params.categoryId ?? undefined,
      supplierId: params.supplierId ?? undefined,
      branchId: params.branchId ?? undefined,
    });

    const products = await prisma.product.findMany({
      where,
      include: {
        category: true,
        supplier: true,
        branch: true,
      },
      orderBy: [{ category: { name: "asc" } }, { name: "asc" }],
    });

    return serializeGroupedAdminProducts(
      products,
    ) as unknown as ProductExportItem[];
  }
}

export { PrismaCreateProductRepository } from "./prisma-product-create-repository";

export { PrismaUpdateProductRepository } from "./prisma-product-write-repository";
