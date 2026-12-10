import { prisma } from "@/lib/prisma"
import type { BrandInput } from "../../domain/brand"
import type {
  ListBrandRepository,
  GetBrandRepository,
  CreateBrandRepository,
  UpdateBrandRepository,
  DeleteBrandRepository,
  ToggleBrandRepository,
  BrandResponse,
} from "../../application/ports/brand-repository"

function transformBrand(brand: unknown): BrandResponse {
  const b = brand as {
    id: string
    name: string
    logo: string | null
    active: boolean
    createdAt: Date
    updatedAt?: Date | null
    _count: { products: number }
  }
  return {
    ...b,
    createdAt: b.createdAt.toISOString(),
    updatedAt: b.updatedAt?.toISOString(),
  }
}

export class PrismaListBrandRepository implements ListBrandRepository {
  async list(active?: boolean, search?: string): Promise<BrandResponse[]> {
    const where: Record<string, unknown> = {}
    if (active !== undefined) where.active = active
    if (search) where.name = { contains: search, mode: "insensitive" }

    const brands = await prisma.brand.findMany({
      where,
      orderBy: { name: "asc" },
      include: { _count: { select: { products: true } } },
    })
    return brands.map(transformBrand)
  }
}

export class PrismaGetBrandRepository implements GetBrandRepository {
  async getById(id: string): Promise<BrandResponse | null> {
    const brand = await prisma.brand.findUnique({
      where: { id },
      include: { _count: { select: { products: true } } },
    })
    if (!brand) return null
    return transformBrand(brand)
  }
}

export class PrismaCreateBrandRepository implements CreateBrandRepository {
  async create(input: BrandInput): Promise<BrandResponse> {
    const brand = await prisma.brand.create({
      data: { ...(input.id ? { id: input.id } : {}), name: input.name, logo: input.logo ?? null, active: true },
      include: { _count: { select: { products: true } } },
    })
    return transformBrand(brand)
  }
}

export class PrismaUpdateBrandRepository implements UpdateBrandRepository {
  async update(id: string, input: Partial<BrandInput>): Promise<BrandResponse> {
    const brand = await prisma.brand.update({
      where: { id },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.logo !== undefined ? { logo: input.logo } : {}),
      },
      include: { _count: { select: { products: true } } },
    })
    return transformBrand(brand)
  }
}

export class PrismaToggleBrandRepository implements ToggleBrandRepository {
  async toggle(id: string, active: boolean): Promise<BrandResponse> {
    const brand = await prisma.brand.update({
      where: { id },
      data: { active },
      include: { _count: { select: { products: true } } },
    })

    // Cascade: deactivate products when brand is deactivated
    if (!active) {
      await prisma.product.updateMany({
        where: { brandId: id },
        data: { active: false },
      })
    }

    return transformBrand(brand)
  }
}

export class PrismaDeleteBrandRepository implements DeleteBrandRepository {
  async delete(id: string): Promise<void> {
    await prisma.$transaction([
      prisma.product.updateMany({
        where: { brandId: id },
        data: { brandId: null, brandText: null },
      }),
      prisma.productCatalog.updateMany({
        where: { brandId: id },
        data: { brandId: null, brandText: null },
      }),
      prisma.brand.delete({ where: { id } }),
    ])
  }
}