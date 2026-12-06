import { PrismaClient } from "@prisma/client";

const DATABASE_URL = process.env.DATABASE_URL || "postgresql://admin:Ancasi96nuwe%2B@72.61.223.93:5432/somme";

const prisma = new PrismaClient({
  datasources: {
    db: {
      url: DATABASE_URL,
    },
  },
});

async function main() {
  const productId = "bf4afef5-1a8c-4d1c-ab95-a7b0687a45f5";
  const branchId = "efb66c9d-7f41-47ac-9cc9-6984c35f70d1";
  const userId = "15567b18-ed37-4de1-a60a-951296ed2f27";

  console.log("Buscando producto: Control Remoto 433,92 Mhz...");
  const product = await prisma.product.findUnique({
    where: { id: productId },
    include: {
      catalogProduct: true,
    },
  });

  if (!product) {
    console.error("Producto no encontrado");
    await prisma.$disconnect();
    process.exit(1);
  }

  console.log(`Producto: ${product.name} | Stock actual: ${product.stock}`);

  const delta = -1;
  const stockBefore = product.stock;

  if (stockBefore + delta < 0) {
    console.error("Stock insuficiente");
    await prisma.$disconnect();
    process.exit(1);
  }

  const result = await prisma.$transaction(async (tx) => {
    // Actualizar stock del producto
    const updatedProduct = await tx.product.update({
      where: {
        id: productId,
        stock: { gte: -delta },
      },
      data: {
        stock: { decrement: 1 },
      },
    });

    // Crear StockEntry
    const entry = await tx.stockEntry.create({
      data: {
        productId: productId,
        productCatalogId: product.catalogProductId || null,
        productName: product.catalogProduct?.name || product.name,
        quantity: delta,
        stockBefore: stockBefore,
        stockAfter: updatedProduct.stock,
        userId: userId,
        reason: "ajuste",
        notes: "Ajuste manual: resta de 1 unidad",
        branchId: branchId,
        date: new Date(),
      },
    });

    // Sincronizar ProductBranchInventory
    if (product.catalogProductId) {
      const inventory = await tx.productBranchInventory.findFirst({
        where: {
          productCatalogId: product.catalogProductId,
          branchId: branchId,
        },
      });

      if (inventory && inventory.stock + delta >= 0) {
        await tx.productBranchInventory.update({
          where: { id: inventory.id },
          data: {
            stock: { decrement: 1 },
          },
        });
        console.log(`ProductBranchInventory actualizado (stock: ${inventory.stock - 1})`);
      }
    }

    return entry;
  });

  console.log(`✅ Stock actualizado: ${stockBefore} → ${stockBefore + delta}`);
  console.log(`✅ StockEntry creado (id: ${result.id})`);

  await prisma.$disconnect();
}

main().catch(console.error);
