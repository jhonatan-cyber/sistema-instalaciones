import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getStorefrontBaseUrl } from "@/modules/storefront-products/application/use-cases/storefront-base-url"
import { mapStorefrontCatalogProduct } from "@/modules/storefront-products/infrastructure/mappers/storefront-product-mapper"

export const dynamic = "force-dynamic"
export async function GET() {
  try {
    const products = await prisma.productCatalog.findMany({
      where: {
        active: true,
        category: { is: { active: true } },
        inventories: { some: { status: "active" } },
      },
      include: {
        category: { include: { parent: true } },
        brand: true,
        inventories: {
          where: { status: "active" },
          include: { branch: true },
        },
      },
      orderBy: [{ createdAt: "desc" }, { name: "asc" }],
    })
    const baseUrl = getStorefrontBaseUrl()
    return NextResponse.json(
      {
        data: products.map((product) =>
          mapStorefrontCatalogProduct(product, baseUrl),
        ),
        pagination: {
          page: 1,
          limit: products.length,
          total: products.length,
          totalPages: 1,
        },
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json(
      { error: "No se pudieron cargar los productos para cotizar" },
      { status: 500 },
    );
  }
}
