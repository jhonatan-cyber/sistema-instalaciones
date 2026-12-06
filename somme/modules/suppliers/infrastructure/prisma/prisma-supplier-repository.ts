// Prisma repository implementations for Supplier module

import { prisma } from "@/lib/prisma"
import { Prisma } from "@prisma/client"
import type { SupplierInput } from "../../domain/supplier"
import type {
  ListSupplierRepository,
  GetSupplierRepository,
  CreateSupplierRepository,
  UpdateSupplierRepository,
  ToggleSupplierRepository,
  DeleteSupplierRepository,
  SupplierResponse,
} from "../../application/ports/supplier-repository"

function transformSupplier(supplier: unknown): SupplierResponse {
  const s = supplier as {
    id: string
    name: string
    company: string | null
    phone: string
    email: string | null
    address: string | null
    totalPurchases: number
    active: boolean
    createdAt: Date
    updatedAt?: Date | null
  }
  return {
    id: s.id,
    name: s.name,
    company: s.company,
    phone: s.phone,
    email: s.email,
    address: s.address,
    totalPurchases: s.totalPurchases,
    active: s.active,
    createdAt: s.createdAt.toISOString(),
  }
}

export class PrismaListSupplierRepository implements ListSupplierRepository {
  async list(params: { search?: string }): Promise<SupplierResponse[]> {
    const where: Prisma.SupplierWhereInput = {}

    if (params.search) {
      where.OR = [
        { name: { contains: params.search, mode: "insensitive" } },
        { company: { contains: params.search, mode: "insensitive" } },
        { phone: { contains: params.search, mode: "insensitive" } },
        { email: { contains: params.search, mode: "insensitive" } },
      ]
    }

    const suppliers = await prisma.supplier.findMany({
      where,
      orderBy: { createdAt: "desc" },
    })

    return suppliers.map(transformSupplier)
  }
}

export class PrismaGetSupplierRepository implements GetSupplierRepository {
  async getById(id: string): Promise<SupplierResponse | null> {
    const supplier = await prisma.supplier.findUnique({
      where: { id },
    })

    if (!supplier) return null
    return transformSupplier(supplier)
  }
}

export class PrismaCreateSupplierRepository implements CreateSupplierRepository {
  async create(input: SupplierInput): Promise<SupplierResponse> {
    const supplier = await prisma.supplier.create({
      data: {
        name: input.name,
        company: input.company || null,
        phone: input.phone,
        email: input.email || null,
        address: input.address || null,
        totalPurchases: 0,
        active: true,
      },
    })

    return transformSupplier(supplier)
  }
}

export class PrismaUpdateSupplierRepository implements UpdateSupplierRepository {
  async update(id: string, input: Partial<SupplierInput>): Promise<SupplierResponse> {
    const supplier = await prisma.supplier.update({
      where: { id },
      data: {
        name: input.name,
        company: input.company ?? undefined,
        phone: input.phone,
        email: input.email ?? undefined,
        address: input.address ?? undefined,
      },
    })

    return transformSupplier(supplier)
  }
}

export class PrismaToggleSupplierRepository implements ToggleSupplierRepository {
  async toggleActive(id: string, active: boolean): Promise<SupplierResponse> {
    try {
      const supplier = await prisma.supplier.update({
        where: { id },
        data: { active },
      })

      return transformSupplier(supplier)
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
        throw new Error("Proveedor no encontrado", {
          cause: error,
        })
      }
      throw error
    }
  }
}

export class PrismaDeleteSupplierRepository implements DeleteSupplierRepository {
  async delete(id: string): Promise<void> {
    await prisma.supplier.delete({ where: { id } })
  }

  async checkDependencies(id: string): Promise<{ hasProducts: boolean; hasPurchases: boolean }> {
    const supplier = await prisma.supplier.findUnique({
      where: { id },
      include: {
        products: true,
        purchases: true,
      },
    })

    if (!supplier) {
      throw new Error("Proveedor no encontrado")
    }

    return {
      hasProducts: supplier.products.length > 0,
      hasPurchases: supplier.purchases.length > 0,
    }
  }
}
