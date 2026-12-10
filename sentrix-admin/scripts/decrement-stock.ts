







import { PrismaClient } from "@prisma/client";

const DATABASE_URL = process.env.DATABASE_URL || "postgresql://admin:Ancasi96nuwe%2B@72.61.223.93:5432/somme";

const prisma = new PrismaClient({
  datasources: {
    db: {
      url: DATABASE_URL,
    },
  },
  log: ["query", "error", "warn"],
});

async function main() {
  console.log("🔌 Conectando a la base de datos remota...");


  const branch = await prisma.branch.findFirst({
    where: {
      name: {
        contains: "Panamericana",
        mode: "insensitive",
      },
    },
  });

  if (!branch) {
    console.error("❌ No se encontró la sucursal 'Panamericana'");

    const branches = await prisma.branch.findMany({
      select: {
        id: true,
        name: true,
      },
    });
    console.log("Sucursales disponibles:");
    branches.forEach((b) => console.log(`  - ${b.name} (id: ${b.id})`));
    await prisma.$disconnect();
    process.exit(1);
  }

  console.log(`✅ Sucursal encontrada: ${branch.name} (id: ${branch.id})`);


  const productNames = ["Control Remoto 433,92 MHz", "Router Wr3n N300"];
  const products = await prisma.product.findMany({
    where: {
      branchId: branch.id,
      OR: productNames.map((name) => ({
        name: {
          contains: name.split(" ")[0],
          mode: "insensitive",
        },
      })),
    },
    include: {
      catalogProduct: true,
    },
  });


  const matchedProducts = products.filter((p) =>
    productNames.some((name) => p.name.toLowerCase().includes(name.toLowerCase().replace(",", "")))
  );

  if (matchedProducts.length === 0) {
    console.error("❌ No se encontraron productos que coincidan con los nombres buscados");
    console.log("Productos encontrados en la sucursal Panamericana:");
    products.forEach((p) => console.log(`  - ${p.name} (stock: ${p.stock})`));
    await prisma.$disconnect();
    process.exit(1);
  }

  console.log(`\n📦 Productos encontrados (${matchedProducts.length}):`);
  matchedProducts.forEach((p) => {
    console.log(`  - ${p.name} (id: ${p.id}, stock actual: ${p.stock})`);
  });


  const user = await prisma.user.findFirst({
    select: {
      id: true,
      firstName: true,
      lastName: true,
    },
  });

  if (!user) {
    console.error("❌ No se encontró ningún usuario para registrar el movimiento");
    await prisma.$disconnect();
    process.exit(1);
  }

  console.log(`\n👤 Usuario para registrar movimiento: ${user.firstName} ${user.lastName} (id: ${user.id})`);


  const delta = -1;
  const results: Array<{ productName: string; stockBefore: number; stockAfter: number; entryId: string }> = [];

  for (const product of matchedProducts) {
    console.log(`\n📉 Procesando: ${product.name}`);

    if (product.stock + delta < 0) {
      console.error(`  ⚠️  Stock insuficiente para ${product.name} (actual: ${product.stock})`);
      continue;
    }

    const stockBefore = product.stock;

    try {
      const result = await prisma.$transaction(async (tx) => {

        const updatedProduct = await tx.product.update({
          where: {
            id: product.id,
            stock: {
              gte: -delta,
            },
          },
          data: {
            stock: {
              decrement: 1,
            },
          },
        });


        const entry = await tx.stockEntry.create({
          data: {
            productId: product.id,
            productCatalogId: product.catalogProductId || null,
            productName: product.catalogProduct?.name || product.name,
            quantity: delta,
            stockBefore: stockBefore,
            stockAfter: updatedProduct.stock,
            userId: user.id,
            reason: "ajuste",
            notes: "Ajuste manual: resta de 1 unidad",
            branchId: branch.id,
            date: new Date(),
          },
        });


        if (product.catalogProductId) {
          const inventory = await tx.productBranchInventory.findFirst({
            where: {
              productCatalogId: product.catalogProductId,
              branchId: branch.id,
            },
          });

          if (inventory && inventory.stock + delta >= 0) {
            await tx.productBranchInventory.update({
              where: {
                id: inventory.id,
              },
              data: {
                stock: {
                  decrement: 1,
                },
              },
            });
            console.log(`  📋 ProductBranchInventory actualizado (stock: ${inventory.stock - 1})`);
          }
        }

        return entry;
      });

      results.push({
        productName: product.name,
        stockBefore: stockBefore,
        stockAfter: stockBefore + delta,
        entryId: result.id,
      });

      console.log(`  ✅ Stock actualizado: ${stockBefore} → ${stockBefore + delta}`);
      console.log(`  ✅ StockEntry creado (id: ${result.id})`);
    } catch (error) {
      console.error(`  ❌ Error al procesar ${product.name}:`, error);
    }
  }


  console.log("\n" + "=".repeat(60));
  console.log("📊 RESUMEN DE OPERACIÓN");
  console.log("=".repeat(60));
  console.log(`Sucursal: ${branch.name}`);
  console.log(`Productos procesados: ${results.length}`);
  results.forEach((r) => {
    console.log(`  - ${r.productName}: ${r.stockBefore} → ${r.stockAfter} (StockEntry: ${r.entryId})`);
  });
  console.log("=".repeat(60));

  await prisma.$disconnect();
  console.log("\n✅ Operación completada exitosamente");
}

main()
  .catch((e) => {
    console.error("❌ Error fatal:", e);
    process.exit(1);
  });
