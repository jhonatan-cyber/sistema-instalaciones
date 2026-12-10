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
  const branch = await prisma.branch.findFirst({
    where: {
      name: {
        contains: "Panamericana",
        mode: "insensitive",
      },
    },
  });

  if (!branch) {
    console.error("No se encontró la sucursal Panamericana");
    return;
  }

  console.log("Buscando productos con 'Control' en el nombre...");
  const products = await prisma.product.findMany({
    where: {
      branchId: branch.id,
      name: {
        contains: "Control",
        mode: "insensitive",
      },
    },
    select: {
      id: true,
      name: true,
      stock: true,
      catalogProductId: true,
    },
  });

  console.log(`\nProductos encontrados: ${products.length}`);
  products.forEach((p) => {
    console.log(`  - "${p.name}" | stock: ${p.stock} | id: ${p.id}`);
  });

  // También buscar sin filtro de sucursal
  console.log("\n\nBuscando en TODAS las sucursales...");
  const allProducts = await prisma.product.findMany({
    where: {
      name: {
        contains: "Control",
        mode: "insensitive",
      },
    },
    select: {
      id: true,
      name: true,
      stock: true,
      branchId: true,
      branch: {
        select: {
          name: true,
        },
      },
    },
  });

  console.log(`Productos encontrados: ${allProducts.length}`);
  allProducts.forEach((p) => {
    console.log(`  - "${p.name}" | stock: ${p.stock} | sucursal: ${p.branch?.name || 'N/A'} | id: ${p.id}`);
  });

  await prisma.$disconnect();
}

main().catch(console.error);
