import { prisma } from "@/lib/prisma";
import { serializeAdminProduct } from "@/modules/products-catalog/infrastructure/mappers/ProductMapper";
import { normalizeProductPhotos } from "@/modules/products-catalog/domain/services/CatalogSyncService";
import {
  upsertCatalogFromProduct,
  syncCatalogBranchInventory,
  syncCatalogStateFromLegacy,
} from "@/modules/products-catalog/infrastructure/prisma/catalog-sync";
import { triggerInventoryUpdate } from "@/modules/products-catalog/infrastructure/realtime/PusherInventoryPublisher";
import type { ProductInput } from "../../domain/product";
import type { ProductResponse } from "../../application/ports/product-repository";

export class PrismaUpdateProductRepository {
  async update(
    id: string,
    input: Partial<ProductInput>,
    userId?: string,
  ): Promise<ProductResponse> {
    const currentProduct = await prisma.product.findUnique({
      where: { id },
      select: {
        id: true,
        code: true,
        name: true,
        categoryId: true,
        parentId: true,
        purchasePrice: true,
        salePrice: true,
        stock: true,
        minimumStock: true,
        unit: true,
        supplierId: true,
        active: true,
        brandText: true,
        brandId: true,
        model: true,
        nextArrivalDate: true,
        description: true,
        photo: true,
        photos: true,
        catalogProductId: true,
        branchId: true,
      },
    });

    if (!currentProduct) {
      throw new Error("Product not found");
    }

    const newCode = input.code || currentProduct.code;

    if (input.code) {
      const existingCatalog = await prisma.productCatalog.findFirst({
        where: {
          code: newCode,
          id: { not: currentProduct.catalogProductId ?? undefined },
        },
        select: { id: true },
      });

      if (existingCatalog) {
        throw new Error(
          `Ya existe otro producto con el código "${newCode}" en el catálogo`,
        );
      }
    }

    const mergedPhotoSource =
      input.photo !== undefined ? input.photo : currentProduct.photo;
    const mergedPhotosSource =
      input.photos !== undefined ? input.photos : currentProduct.photos;
    const normalizedImages = normalizeProductPhotos(
      mergedPhotoSource ?? null,
      mergedPhotosSource ?? [],
    );

    const product = await prisma.$transaction(
      async (tx) => {
        const catalog = await upsertCatalogFromProduct(
          tx,
          {
            code: newCode,
            name: input.name ?? currentProduct.name,
            categoryId: input.categoryId ?? currentProduct.categoryId,
            purchasePrice: Number(
              input.purchasePrice ?? currentProduct.purchasePrice,
            ),
            salePrice: Number(input.salePrice ?? currentProduct.salePrice),
            minimumStock: input.minimumStock ?? currentProduct.minimumStock,
            unit: input.unit ?? currentProduct.unit,
            supplierId:
              input.supplierId !== undefined
                ? input.supplierId
                : currentProduct.supplierId,
            brandId:
              input.brandId !== undefined
                ? input.brandId
                : currentProduct.brandId,
            brandText:
              input.brand !== undefined
                ? input.brand
                : currentProduct.brandText,
            model:
              input.model !== undefined ? input.model : currentProduct.model,
            nextArrivalDate:
              input.nextArrivalDate !== undefined
                ? input.nextArrivalDate
                  ? new Date(input.nextArrivalDate)
                  : null
                : currentProduct.nextArrivalDate,
            description:
              input.description !== undefined
                ? input.description
                : currentProduct.description,
            photo: normalizedImages.photo,
            photos: normalizedImages.photos,
            active: input.branchId
              ? currentProduct.active
              : (input.active ?? currentProduct.active),
          },
          currentProduct.catalogProductId,
        );

        const sharedLegacyProductData = {
          ...(input.code !== undefined && { code: input.code }),
          ...(input.name !== undefined && { name: input.name }),
          ...(input.categoryId !== undefined && {
            categoryId: input.categoryId,
          }),
          ...(input.parentId !== undefined && { parentId: input.parentId }),
          ...(input.purchasePrice !== undefined && {
            purchasePrice: input.purchasePrice,
          }),
          ...(input.salePrice !== undefined && { salePrice: input.salePrice }),
          ...(input.minimumStock !== undefined && {
            minimumStock: input.minimumStock,
          }),
          ...(input.unit !== undefined && { unit: input.unit }),
          ...(input.supplierId !== undefined && {
            supplierId: input.supplierId === null ? null : input.supplierId,
          }),
          ...(input.brandId !== undefined && {
            brandId: input.brandId === null ? null : input.brandId,
          }),
          ...(input.brand !== undefined && { brandText: input.brand }),
          ...(input.model !== undefined && { model: input.model }),
          ...(input.sn !== undefined && { sn: input.sn }),
          ...(input.nextArrivalDate !== undefined && {
            nextArrivalDate: input.nextArrivalDate
              ? new Date(input.nextArrivalDate)
              : null,
          }),
          ...(input.description !== undefined && {
            description: input.description,
          }),
          ...(input.photo !== undefined || input.photos !== undefined
            ? { photo: normalizedImages.photo, photos: normalizedImages.photos }
            : {}),
          catalogProductId: catalog.id,
        };

        if (input.branchId && input.active !== undefined) {
          await tx.product.updateMany({
            where: { catalogProductId: catalog.id, branchId: input.branchId },
            data: { active: input.active },
          });
        } else if (!input.branchId && input.active !== undefined) {
          await tx.product.updateMany({
            where: { catalogProductId: catalog.id },
            data: { active: input.active },
          });
        }

        const updatedProduct = await tx.product.update({
          where: { id },
          data: {
            ...(input.stock !== undefined && { stock: input.stock }),
            ...sharedLegacyProductData,
          },
          include: {
            category: true,
            parent: true,
            supplier: true,
            branch: true,
            brand: true,
          },
        });

        if (currentProduct.catalogProductId) {
          await tx.product.updateMany({
            where: {
              catalogProductId: currentProduct.catalogProductId,
              id: { not: id },
            },
            data: sharedLegacyProductData,
          });
        }

        if (
          currentProduct.catalogProductId &&
          currentProduct.catalogProductId !== catalog.id
        ) {
          await syncCatalogBranchInventory(
            tx,
            currentProduct.catalogProductId,
            currentProduct.branchId ?? null,
          );
          await syncCatalogStateFromLegacy(tx, currentProduct.catalogProductId);
        }

        const siblingBranches = await tx.product.findMany({
          where: { catalogProductId: catalog.id },
          select: { branchId: true },
        });

        const uniqueBranchIds = Array.from(
          new Set(siblingBranches.map((sibling) => sibling.branchId ?? null)),
        );
        await Promise.all(
          uniqueBranchIds.map((branchId) =>
            syncCatalogBranchInventory(tx, catalog.id, branchId),
          ),
        );

        await syncCatalogStateFromLegacy(tx, catalog.id);

        if (userId) {
          const changes: string[] = [];
          if (input.name !== undefined && input.name !== currentProduct.name)
            changes.push(
              `Nombre ("${currentProduct.name}" -> "${input.name}")`,
            );
          if (input.code !== undefined && input.code !== currentProduct.code)
            changes.push(
              `Código ("${currentProduct.code}" -> "${input.code}")`,
            );
          if (
            input.purchasePrice !== undefined &&
            Number(input.purchasePrice) !== Number(currentProduct.purchasePrice)
          )
            changes.push(
              `Precio Compra (${currentProduct.purchasePrice} -> ${input.purchasePrice})`,
            );
          if (
            input.salePrice !== undefined &&
            Number(input.salePrice) !== Number(currentProduct.salePrice)
          )
            changes.push(
              `Precio Venta (${currentProduct.salePrice} -> ${input.salePrice})`,
            );
          if (input.stock !== undefined && input.stock !== currentProduct.stock)
            changes.push(`Stock (${currentProduct.stock} -> ${input.stock})`);
          if (
            input.minimumStock !== undefined &&
            input.minimumStock !== currentProduct.minimumStock
          )
            changes.push(
              `Stock Mínimo (${currentProduct.minimumStock} -> ${input.minimumStock})`,
            );
          if (
            input.description !== undefined &&
            input.description !== currentProduct.description
          )
            changes.push(`Descripción`);
          if (
            input.brandId !== undefined &&
            input.brandId !== currentProduct.brandId
          )
            changes.push(`Marca`);
          if (input.model !== undefined && input.model !== currentProduct.model)
            changes.push(`Modelo`);

          const changesText =
            changes.length > 0 ? `: ${changes.join(" | ")}` : "";

          await tx.activityLog.create({
            data: {
              userId,
              action: "PRODUCT_UPDATED",
              description: `Producto editado${changesText}`,
              metadata: {
                productId: updatedProduct.id,
                catalogProductId: catalog.id,
                oldValues: {
                  name: currentProduct.name,
                  code: currentProduct.code,
                  purchasePrice: currentProduct.purchasePrice,
                  salePrice: currentProduct.salePrice,
                  stock: currentProduct.stock,
                  minimumStock: currentProduct.minimumStock,
                },
                newValues: {
                  name: updatedProduct.name,
                  code: updatedProduct.code,
                  purchasePrice: updatedProduct.purchasePrice,
                  salePrice: updatedProduct.salePrice,
                  stock: updatedProduct.stock,
                  minimumStock: updatedProduct.minimumStock,
                },
              },
            },
          });
        }

        return updatedProduct;
      },
      {
        maxWait: 10_000,
        timeout: 30_000,
      },
    );

    await triggerInventoryUpdate({
      type: "update",
      productId: product.id,
      catalogProductId: product.catalogProductId ?? undefined,
      message: `Producto actualizado: ${product.name}`,
    });

    return serializeAdminProduct(product) as unknown as ProductResponse;
  }

  async delete(
    id: string,
  ): Promise<{
    message: string;
    deletedProducts: number;
    deletedCatalog: boolean;
  }> {
    const existingProduct = await prisma.product.findUnique({
      where: { id },
    });

    if (!existingProduct) {
      throw new Error("Product not found");
    }

    const catalogIdToDelete = existingProduct.catalogProductId;
    const productIdsToDelete = catalogIdToDelete
      ? (
          await prisma.product.findMany({
            where: { catalogProductId: catalogIdToDelete },
            select: { id: true },
          })
        ).map((product) => product.id)
      : [id];

    await prisma.$transaction([
      prisma.saleItem.deleteMany({
        where: { productId: { in: productIdsToDelete } },
      }),
      prisma.purchaseItem.deleteMany({
        where: { productId: { in: productIdsToDelete } },
      }),
      prisma.quotationItem.deleteMany({
        where: { productId: { in: productIdsToDelete } },
      }),
      prisma.stockEntry.deleteMany({
        where: { productId: { in: productIdsToDelete } },
      }),
      prisma.withdrawal.deleteMany({
        where: { productId: { in: productIdsToDelete } },
      }),
      ...(catalogIdToDelete
        ? [
            prisma.stockTransferItem.deleteMany({
              where: { productCatalogId: catalogIdToDelete },
            }),
          ]
        : []),
      prisma.product.deleteMany({ where: { id: { in: productIdsToDelete } } }),
      ...(catalogIdToDelete
        ? [prisma.productCatalog.delete({ where: { id: catalogIdToDelete } })]
        : []),
    ]);

    triggerInventoryUpdate({
      type: "delete",
      productId: id,
      catalogProductId: catalogIdToDelete ?? undefined,
    }).catch(() => {});

    return {
      message: "Product deleted successfully",
      deletedProducts: productIdsToDelete.length,
      deletedCatalog: Boolean(catalogIdToDelete),
    };
  }

  async toggleActive(id: string, _active: boolean): Promise<ProductResponse> {
    const product = await prisma.product.findUnique({
      where: { id },
      include: {
        category: true,
        supplier: true,
        branch: true,
        brand: true,
      },
    });

    if (!product) {
      throw new Error("Product found");
    }

    return serializeAdminProduct(product) as unknown as ProductResponse;
  }
}
