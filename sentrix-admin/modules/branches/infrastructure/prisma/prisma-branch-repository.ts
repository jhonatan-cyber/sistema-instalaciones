// Prisma repository implementations for Branch module

import { prisma } from "@/lib/prisma"
import { Prisma } from "@prisma/client"
import type { BranchInput } from "../../domain/branch"
import { triggerInventoryUpdate } from "@/modules/products-catalog/infrastructure/realtime/PusherInventoryPublisher"
import type {
  ListBranchRepository,
  GetBranchRepository,
  CreateBranchRepository,
  UpdateBranchRepository,
  ToggleBranchRepository,
  DeleteBranchRepository,
  BranchResponse,
} from "../../application/ports/branch-repository"

function transformBranch(branch: unknown): BranchResponse {
  const b = branch as {
    id: string
    name: string
    address: string | null
    phone: string | null
    email: string | null
    type: string
    active: boolean
    createdAt: Date
    updatedAt?: Date | null
  }
  return {
    id: b.id,
    name: b.name,
    address: b.address,
    phone: b.phone,
    email: b.email,
    type: b.type,
    active: b.active,
    createdAt: b.createdAt.toISOString(),
    updatedAt: b.updatedAt?.toISOString(),
  }
}

export class PrismaListBranchRepository implements ListBranchRepository {
  async list(params: { search?: string; type?: string }): Promise<{ data: BranchResponse[]; count: number }> {
    const where: Prisma.BranchWhereInput = {}

    if (params.search) {
      where.OR = [
        { name: { contains: params.search, mode: "insensitive" } },
        { address: { contains: params.search, mode: "insensitive" } },
        { phone: { contains: params.search, mode: "insensitive" } },
        { email: { contains: params.search, mode: "insensitive" } },
      ]
    }

    if (params.type) {
      where.type = params.type
    }

    const [branches, count] = await Promise.all([
      prisma.branch.findMany({
        where,
        orderBy: { createdAt: "desc" },
      }),
      prisma.branch.count({ where }),
    ])

    return {
      data: branches.map(transformBranch),
      count,
    }
  }
}

export class PrismaGetBranchRepository implements GetBranchRepository {
  async getById(id: string): Promise<BranchResponse | null> {
    const branch = await prisma.branch.findUnique({
      where: { id },
    })

    if (!branch) return null
    return transformBranch(branch)
  }
}

export class PrismaCreateBranchRepository implements CreateBranchRepository {
  async create(input: BranchInput): Promise<BranchResponse> {
    const branch = await prisma.$transaction(async (tx) => {
      const newBranch = await tx.branch.create({
        data: {
          id: input.id,
          name: input.name,
          address: input.address || null,
          phone: input.phone || null,
          email: input.email || null,
          type: input.type,
          active: true,
        },
      })

      const catalogItems = await tx.productCatalog.findMany({
        where: { active: true },
      })

      if (catalogItems.length > 0) {
        await tx.product.createMany({
          data: catalogItems.map((item) => ({
            code: item.code || `PROD-${Math.random().toString(36).slice(2, 11).toUpperCase()}`,
            name: item.name,
            description: item.description,
            purchasePrice: item.purchasePrice || 0,
            salePrice: item.salePrice || 0,
            stock: 0,
            minimumStock: item.minimumStock || 0,
            unit: item.unit || "unidad",
            categoryId: item.categoryId,
            supplierId: item.supplierId,
            brandId: item.brandId,
            brandText: item.brandText,
            model: item.model,
            photo: item.photo,
            photos: item.photos,
            branchId: newBranch.id,
            catalogProductId: item.id,
            active: true,
          })),
        })

        await tx.productBranchInventory.createMany({
          data: catalogItems.map((item) => ({
            productCatalogId: item.id,
            branchId: newBranch.id,
            stock: 0,
            status: "active",
          })),
        })
      }

      return newBranch
    })

    // Trigger inventory update after successful creation
    await triggerInventoryUpdate({
      type: "create",
      message: `Nueva sucursal creada: ${branch.name}. Inventario universalizado.`,
    })

    return transformBranch(branch)
  }
}

export class PrismaUpdateBranchRepository implements UpdateBranchRepository {
  async update(id: string, input: Partial<BranchInput>): Promise<BranchResponse> {
    const branch = await prisma.branch.update({
      where: { id },
      data: {
        name: input.name,
        address: input.address ?? undefined,
        phone: input.phone ?? undefined,
        email: input.email ?? undefined,
        type: input.type,
      },
    })

    return transformBranch(branch)
  }

  async getById(id: string): Promise<BranchResponse | null> {
    const branch = await prisma.branch.findUnique({
      where: { id },
    })
    if (!branch) return null
    return transformBranch(branch)
  }
}

export class PrismaToggleBranchRepository implements ToggleBranchRepository {
  async toggleActive(id: string, active: boolean): Promise<BranchResponse> {
    try {
      const branch = await prisma.branch.update({
        where: { id },
        data: { active },
      })

      // Trigger inventory update when deactivating a branch
      if (!active) {
        await triggerInventoryUpdate({
          type: "update",
          branchId: id,
          message: `Sucursal "${branch.name}" desactivada. Inventario actualizado.`,
        })
      }

      return transformBranch(branch)
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
        throw new Error("Sucursal no encontrada", {
          cause: error,
        })
      }
      throw error
    }
  }

  async getById(id: string): Promise<BranchResponse | null> {
    const branch = await prisma.branch.findUnique({
      where: { id },
    })
    if (!branch) return null
    return transformBranch(branch)
  }
}

export class PrismaDeleteBranchRepository implements DeleteBranchRepository {
  async delete(id: string): Promise<void> {
    await prisma.branch.delete({ where: { id } })
  }

  async getById(id: string): Promise<BranchResponse | null> {
    const branch = await prisma.branch.findUnique({
      where: { id },
    })
    if (!branch) return null
    return transformBranch(branch)
  }
}
