/**
 * Prisma implementation of SubcategoryQueryPort.
 * Infrastructure layer - can use Prisma directly.
 */

import { prisma } from "@/lib/prisma"
import type { SubcategoryQueryPort } from "../../application/use-cases/list-storefront-products"

export class PrismaSubcategoryQuery implements SubcategoryQueryPort {
  async getSubcategoryIdsForParent(parentId: string): Promise<string[]> {
    const subcategories = await prisma.category.findMany({
      where: { parentId, active: true },
      select: { id: true },
    })
    return subcategories.map((s) => s.id)
  }
}