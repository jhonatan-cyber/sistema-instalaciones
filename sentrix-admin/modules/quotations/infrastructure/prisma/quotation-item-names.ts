import type { PrismaClient } from "@prisma/client";
import { prisma as defaultPrisma } from "@/lib/prisma";

type QuotationLineInput = {
  productId?: string | null;
  productName?: string | null;
};








export async function resolveQuotationItemNames(
  items: QuotationLineInput[],
  client: PrismaClient = defaultPrisma,
): Promise<Map<string, string | null>> {
  const productIds = [
    ...new Set(
      items
        .map((item) => item.productId)
        .filter((id): id is string => typeof id === "string" && id.length > 0),
    ),
  ];

  if (productIds.length === 0) {
    return new Map();
  }

  const products = await client.product.findMany({
    where: { id: { in: productIds } },
    select: {
      id: true,
      name: true,
      catalogProduct: { select: { name: true } },
    },
  });

  const resolvedByProductId = new Map(
    products.map((product) => [
      product.id,
      product.catalogProduct?.name ?? product.name,
    ]),
  );

  const frozenNames = new Map<string, string | null>();

  for (const item of items) {
    const key = item.productId || "";
    if (!key || frozenNames.has(key)) continue;

    frozenNames.set(
      key,
      item.productName?.trim() || resolvedByProductId.get(key) || null,
    );
  }

  return frozenNames;
}
