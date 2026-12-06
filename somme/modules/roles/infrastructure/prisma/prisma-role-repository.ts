// Prisma repository implementations for Role module

import { prisma } from "@/lib/prisma"
import { Prisma } from "@prisma/client"
import type { RoleInput, RoleUpdateInput } from "../../domain/role"
import type {
  ListRoleRepository,
  GetRoleRepository,
  CreateRoleRepository,
  UpdateRoleRepository,
  DeleteRoleRepository,
  ToggleRoleRepository,
  GetRolePermissionsRepository,
  UpdateRolePermissionsRepository,
  RoleResponse,
} from "../../application/ports/role-repository"

function transformRole(role: {
  id: string
  name: string
  description: string | null
  status: string
  permissions: string[]
  createdAt: Date
  _count?: { users: number }
}): RoleResponse {
  return {
    id: role.id,
    name: role.name,
    description: role.description,
    status: role.status || "active",
    permissions: role.permissions || [],
    createdAt: role.createdAt.toISOString(),
    userCount: role._count?.users,
  }
}

export class PrismaListRoleRepository implements ListRoleRepository {
  async list(params: { search?: string } = {}): Promise<{ data: RoleResponse[]; count: number }> {
    const where: Prisma.RoleWhereInput = {}

    if (params.search) {
      where.OR = [
        { name: { contains: params.search, mode: "insensitive" } },
        { description: { contains: params.search, mode: "insensitive" } },
      ]
    }

    const [roles, count] = await Promise.all([
      prisma.role.findMany({
        where,
        include: {
          _count: {
            select: {
              users: true,
            },
          },
        },
        orderBy: {
          name: "asc",
        },
      }),
      prisma.role.count({ where }),
    ])

    return {
      data: roles.map(transformRole),
      count,
    }
  }
}

export class PrismaGetRoleRepository implements GetRoleRepository {
  async getById(id: string): Promise<RoleResponse | null> {
    const role = await prisma.role.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            users: true,
          },
        },
      },
    })

    if (!role) return null
    return transformRole(role)
  }

  async getByName(name: string): Promise<RoleResponse | null> {
    const role = await prisma.role.findFirst({
      where: { name: { equals: name, mode: "insensitive" } },
      include: {
        _count: {
          select: {
            users: true,
          },
        },
      },
    })

    if (!role) return null
    return transformRole(role)
  }
}

export class PrismaCreateRoleRepository implements CreateRoleRepository {
  async create(input: RoleInput): Promise<RoleResponse> {
    const role = await prisma.role.create({
      data: {
        name: input.name.toLowerCase(),
        description: input.description || null,
        permissions: input.permissions || [],
        status: "active",
      },
      include: {
        _count: {
          select: {
            users: true,
          },
        },
      },
    })

    return transformRole(role)
  }
}

export class PrismaUpdateRoleRepository implements UpdateRoleRepository {
  async update(id: string, input: RoleUpdateInput): Promise<RoleResponse> {
    const updateData: Prisma.RoleUpdateInput = {
      name: input.name?.toLowerCase(),
      description: input.description !== undefined ? input.description : undefined,
      permissions: input.permissions !== undefined ? { set: input.permissions } : undefined,
    }

    // Remove undefined values
    Object.keys(updateData).forEach((key) => {
      if (updateData[key as keyof typeof updateData] === undefined) {
        delete updateData[key as keyof typeof updateData]
      }
    })

    const role = await prisma.role.update({
      where: { id },
      data: updateData,
      include: {
        _count: {
          select: {
            users: true,
          },
        },
      },
    })

    return transformRole(role)
  }

  async getById(id: string): Promise<RoleResponse | null> {
    const role = await prisma.role.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            users: true,
          },
        },
      },
    })

    if (!role) return null
    return transformRole(role)
  }
}

export class PrismaDeleteRoleRepository implements DeleteRoleRepository {
  async delete(id: string): Promise<{ deleted: boolean; affectedUsers: number }> {
    // Get users count before deletion
    const userCount = await prisma.user.count({
      where: { roleId: id },
    })

    // Delete users first (or deactivate) - in this case we just delete the role
    // The use case handles the "in use" check

    await prisma.role.delete({
      where: { id },
    })

    return { deleted: true, affectedUsers: userCount }
  }

  async getById(id: string): Promise<RoleResponse | null> {
    const role = await prisma.role.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            users: true,
          },
        },
      },
    })

    if (!role) return null
    return transformRole(role)
  }

  async countUsersByRoleId(id: string): Promise<number> {
    return prisma.user.count({
      where: { roleId: id },
    })
  }
}

export class PrismaToggleRoleRepository implements ToggleRoleRepository {
  async toggleStatus(id: string, status: string): Promise<RoleResponse> {
    try {
      const role = await prisma.role.update({
        where: { id },
        data: { status },
        include: {
          _count: {
            select: {
              users: true,
            },
          },
        },
      })

      // Also update users with this role
      await prisma.user.updateMany({
        where: { roleId: id },
        data: { status },
      })

      return transformRole(role)
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
        throw new Error("Rol no encontrado", {
          cause: error,
        })
      }
      throw error
    }
  }

  async getById(id: string): Promise<RoleResponse | null> {
    const role = await prisma.role.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            users: true,
          },
        },
      },
    })

    if (!role) return null
    return transformRole(role)
  }
}

export class PrismaGetRolePermissionsRepository implements GetRolePermissionsRepository {
  async getByName(name: string): Promise<RoleResponse | null> {
    const role = await prisma.role.findFirst({
      where: { name: { equals: name, mode: "insensitive" } },
      include: {
        _count: {
          select: {
            users: true,
          },
        },
      },
    })

    if (!role) return null
    return transformRole(role)
  }
}

export class PrismaUpdateRolePermissionsRepository
  implements UpdateRolePermissionsRepository
{
  async updatePermissionsByName(name: string, permissions: string[]): Promise<RoleResponse | null> {
    try {
      // Primero buscar el rol con case-insensitive
      const existingRole = await prisma.role.findFirst({
        where: { name: { equals: name, mode: "insensitive" } },
        select: { id: true },
      })

      if (!existingRole) return null

      // Actualizar por ID (usa la constraint unique)
      const role = await prisma.role.update({
        where: { id: existingRole.id },
        data: { permissions },
        include: {
          _count: {
            select: {
              users: true,
            },
          },
        },
      })

      return transformRole(role)
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
        return null
      }
      throw error
    }
  }
}
