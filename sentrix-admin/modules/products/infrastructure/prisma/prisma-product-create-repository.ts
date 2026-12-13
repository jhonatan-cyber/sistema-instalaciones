import { prisma } from "@/lib/prisma";
import { serializeAdminProduct } from "@/modules/products-catalog/infrastructure/mappers/ProductMapper";
import { normalizeProductPhotos } from "@/modules/products-catalog/domain/services/CatalogSyncService";
import { upsertCatalogFromProduct } from "@/modules/products-catalog/infrastructure/prisma/catalog-sync";
import { createCatalogProductWithBranchCoverage } from "@/modules/products-catalog/infrastructure/prisma/create-product";
import { triggerInventoryUpdate } from "@/modules/products-catalog/infrastructure/realtime/PusherInventoryPublisher";
import type { ProductInput } from "../../domain/product";
import type { ProductResponse } from "../../application/ports/product-repository";

export class PrismaCreateProductRepository {
  async create(input: ProductInput): Promise<ProductResponse> {
    const code =
      input.code && input.code.trim() !== ""
        ? input.code
        : `PROD-${Date.now().toString().slice(-6)}`;

    const existingCatalog = await prisma.productCatalog.findFirst({
      where: { code },
      select: {
        id: true,
        name: true,
        category: {
          select: {
            name: true,
            parent: {
              select: {
                name: true,
              },
            },
          },
        },
      },
    });

    if (existingCatalog) {
      const categoryPath = existingCatalog.category?.parent?.name
        ? `${existingCatalog.category.parent.name} > ${existingCatalog.category.name}`
        : (existingCatalog.category?.name ?? "Categoria sin nombre");

      throw new Error(
        `Ya existe un producto con el codigo "${code}" en el catalogo. Se encuentra en la categoria "${categoryPath}" (producto: "${existingCatalog.name}").`,
      );
    }

    const normalizedImages = normalizeProductPhotos(
      input.photo ?? null,
      input.photos ?? [],
    );

    const activeBranches = await prisma.branch.findMany({
      where: { active: true },
      orderBy: { name: "asc" },
      select: { id: true },
    });

    const targetBranchIds = activeBranches.map((branch) => branch.id);

    const product = await prisma.$transaction(
      async (tx) => {
        const catalog = await upsertCatalogFromProduct(tx, {
          code,
          name: input.name,
          categoryId: input.categoryId,
          purchasePrice: input.purchasePrice ?? 0,
          salePrice: input.salePrice,
          minimumStock: input.minimumStock ?? 0,
          unit: input.unit ?? "unidad",
          supplierId: input.supplierId ?? null,
          brandId: input.brandId ?? null,
          brandText: input.brand ?? null,
          model: input.model ?? null,
          nextArrivalDate: input.nextArrivalDate
            ? new Date(input.nextArrivalDate)
            : null,
          description: input.description ?? null,
          photo: normalizedImages.photo,
          photos: normalizedImages.photos,
          active: true,
        });

        const newProduct = await createCatalogProductWithBranchCoverage(tx, {
          code,
          name: input.name,
          categoryId: input.categoryId,
          parentId: input.parentId,
          purchasePrice: input.purchasePrice ?? 0,
          salePrice: input.salePrice,
          minimumStock: input.minimumStock ?? 0,
          unit: input.unit ?? "unidad",
          supplierId: input.supplierId ?? null,
          brandId: input.brandId ?? null,
          brandText: input.brand ?? null,
          model: input.model ?? null,
          sn: input.sn ?? null,
          nextArrivalDate: input.nextArrivalDate
            ? new Date(input.nextArrivalDate)
            : null,
          description: input.description ?? null,
          photo: normalizedImages.photo,
          photos: normalizedImages.photos,
          catalogProductId: catalog.id,
          branchIds: targetBranchIds,
          createdByUserId: input.createdByUserId ?? null,
        });

        if (input.createdByUserId) {
          await tx.activityLog.create({
            data: {
              userId: input.createdByUserId,
              action: "PRODUCT_CREATED",
              description: `Producto registrado: ${newProduct.name}`,
              metadata: {
                productId: newProduct.id,
                catalogProductId: catalog.id,
                name: newProduct.name,
                code: newProduct.code,
                stock: newProduct.stock,
                purchasePrice: newProduct.purchasePrice,
                salePrice: newProduct.salePrice,
              },
            },
          });
        }

        return newProduct;
      },
      {
        maxWait: 10_000,
        timeout: 15_000,
      },
    );

    await triggerInventoryUpdate({
      type: "create",
      catalogProductId: product.catalogProductId ?? undefined,
      message: `Nuevo producto creado: ${product.name}`,
    });

    return serializeAdminProduct(product) as unknown as ProductResponse;
  }
}
