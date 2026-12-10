/**
 * scripts/decrement-stock.ts
 * Resta 1 unidad de stock a los productos especificados de la sucursal Panamericana
 * y registra el movimiento en StockEntry.
 *
 * Uso: DATABASE_URL="..." npx tsx scripts/decrement-stock.ts
 */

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

  // 1. Buscar la sucursal "Panamericana"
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
    // Listar sucursales disponibles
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

  // 2. Buscar los productos por nombre en esa sucursal
  const productNames = ["Control Remoto 433,92 MHz", "Router Wr3n N300"];
  const products = await prisma.product.findMany({
    where: {
      branchId: branch.id,
      OR: productNames.map((name) => ({
        name: {
          contains: name.split(" ")[0], // Buscar por primera palabra para mayor flexibilidad
          mode: "insensitive",
        },
      })),
    },
    include: {
      catalogProduct: true,
    },
  });

  // Filtrar solo los productos que coinciden con los nombres buscados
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

  // 3. Obtener un usuario válido para registrar el movimiento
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

  // 4. Restar 1 unidad de stock a cada producto y registrar StockEntry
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
        // Actualizar stock del producto
        const updatedProduct = await tx.product.update({
          where: {
            id: product.id,
            stock: {
              gte: -delta, // Asegurar que hay stock suficiente
            },
          },
          data: {
            stock: {
              decrement: 1,
            },
          },
        });

        // Crear StockEntry para registrar el movimiento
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

        // Sincronizar con ProductBranchInventory si existe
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

  // 5. Resumen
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
