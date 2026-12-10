import { prisma } from "@/lib/prisma"
import type { InstallationKitInput, InstallationKitListParams } from "../../domain/installation-kit"
import { InstallationKitNotFoundError } from "../../domain/installation-kit"
import type {
  ListInstallationKitRepository,
  GetInstallationKitRepository,
  CreateInstallationKitRepository,
  UpdateInstallationKitRepository,
  DeleteInstallationKitRepository,
  ToggleInstallationKitStatusRepository,
  CountInstallationKitUsageRepository,
  InstallationKitResponse,
  InstallationKitListResponse,
} from "../../application/ports/installation-kit-repository"

function transformInstallationKit(kit: unknown): InstallationKitResponse {
  // ponytail: cast único — Prisma retorna Decimal/JsonValue, el shape manual usa number/unknown
  const k = kit as {
    id: string
    name: string
    description: string
    price: number
    components: unknown
    features: unknown
    warranty: string | null
    installationIncluded: boolean
    status: string
    createdAt: Date
    updatedAt: Date
  }
  return {
    id: k.id,
    name: k.name,
    description: k.description,
    price: k.price,
    components: k.components,
    features: k.features,
    warranty: k.warranty,
    installationIncluded: k.installationIncluded,
    status: k.status,
    createdAt: k.createdAt.toISOString(),
    updatedAt: k.updatedAt.toISOString(),
  }
}

function transformInstallationKitWithInstallations(kit: unknown): InstallationKitResponse & {
  installations: Array<{
    id: string
    name: string | null
    description: string | null
    components: unknown
    features: unknown
    warranty: string | null
    quantity: number
    unitPrice: number
    installationId: string
    installation: {
      id: string
      clientName: string
      status: string
      scheduledAt: string
    }
  }>
} {
  // ponytail: cast único — Prisma retorna Decimal/JsonValue
  const k = kit as {
    id: string
    name: string
    description: string
    price: number
    components: unknown
    features: unknown
    warranty: string | null
    installationIncluded: boolean
    status: string
    createdAt: Date
    updatedAt: Date
    installations: Array<{
      id: string
      name: string | null
      description: string | null
      components: unknown
      features: unknown
      warranty: string | null
      quantity: number
      unitPrice: number
      installationId: string
      installation: {
        id: string
        clientName: string
        status: string
        scheduledAt: Date
      }
    }>
  }
  return {
    id: k.id,
    name: k.name,
    description: k.description,
    price: k.price,
    components: k.components,
    features: k.features,
    warranty: k.warranty,
    installationIncluded: k.installationIncluded,
    status: k.status,
    createdAt: k.createdAt.toISOString(),
    updatedAt: k.updatedAt.toISOString(),
    installations: k.installations.map((inst) => ({
      id: inst.id,
      name: inst.name,
      description: inst.description,
      components: inst.components,
      features: inst.features,
      warranty: inst.warranty,
      quantity: inst.quantity,
      unitPrice: inst.unitPrice,
      installationId: inst.installationId,
      installation: {
        id: inst.installation.id,
        clientName: inst.installation.clientName,
        status: inst.installation.status,
        scheduledAt: inst.installation.scheduledAt.toISOString(),
      },
    })),
  }
}

export class PrismaGetInstallationKitRepository implements GetInstallationKitRepository {
  async getById(id: string): Promise<InstallationKitResponse | null> {
    const kit = await prisma.installationKit.findUnique({
      where: { id },
      include: {
        installations: {
          include: {
            installation: {
              select: {
                id: true,
                clientName: true,
                status: true,
                scheduledAt: true,
              },
            },
          },
        },
      },
    })

    if (!kit) return null

    // Return with installations included
    return transformInstallationKitWithInstallations(kit)
  }
}

export class PrismaListInstallationKitRepository implements ListInstallationKitRepository {
  async list(params: InstallationKitListParams): Promise<InstallationKitListResponse> {
    const { status, search, page, limit } = params

    const where: Record<string, unknown> = {}

    // Filter by status
    if (status && status !== "all") {
      where.status = status
    }

    // Search by name or description
    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { description: { contains: search, mode: "insensitive" } },
      ]
    }

    const [kits, total] = await Promise.all([
      prisma.installationKit.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.installationKit.count({ where }),
    ])

    return {
      kits: kits.map(transformInstallationKit),
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    }
  }
}

export class PrismaCreateInstallationKitRepository implements CreateInstallationKitRepository {
  async create(input: InstallationKitInput): Promise<InstallationKitResponse> {
    const kit = await prisma.installationKit.create({
      data: {
        name: input.name,
        description: input.description || "",
        price: input.price,
        components: input.components.filter((c) => c.name.trim() !== ""),
        features: input.features?.filter((f) => f.trim() !== "") || [],
        warranty: input.warranty || null,
        installationIncluded: input.installationIncluded ?? true,
        status: input.status || "active",
      },
    })

    return transformInstallationKit(kit)
  }
}

export class PrismaUpdateInstallationKitRepository implements UpdateInstallationKitRepository {
  async getById(id: string): Promise<InstallationKitResponse | null> {
    const kit = await prisma.installationKit.findUnique({
      where: { id },
    })
    if (!kit) return null
    return transformInstallationKit(kit)
  }

  async update(
    id: string,
    input: InstallationKitInput
  ): Promise<InstallationKitResponse> {
    const kit = await prisma.installationKit.update({
      where: { id },
      data: {
        name: input.name,
        description: input.description || "",
        price: input.price,
        components: input.components.filter((c) => c.name.trim() !== ""),
        features: input.features?.filter((f) => f.trim() !== "") || [],
        warranty: input.warranty || null,
        installationIncluded: input.installationIncluded ?? true,
        status: input.status || "active",
      },
    })

    return transformInstallationKit(kit)
  }
}

export class PrismaDeleteInstallationKitRepository implements DeleteInstallationKitRepository {
  async getById(id: string): Promise<InstallationKitResponse | null> {
    const kit = await prisma.installationKit.findUnique({
      where: { id },
    })
    if (!kit) return null
    return transformInstallationKit(kit)
  }

  async delete(id: string): Promise<void> {
    await prisma.installationKit.delete({
      where: { id },
    })
  }
}

export class PrismaToggleInstallationKitStatusRepository
  implements ToggleInstallationKitStatusRepository
{
  async toggleStatus(id: string): Promise<InstallationKitResponse> {
    // Get current status
    const kit = await prisma.installationKit.findUnique({
      where: { id },
    })

    if (!kit) {
      throw new InstallationKitNotFoundError()
    }

    const newStatus = kit.status === "active" ? "inactive" : "active"

    const updatedKit = await prisma.installationKit.update({
      where: { id },
      data: {
        status: newStatus,
        updatedAt: new Date(),
      },
    })

return transformInstallationKit(updatedKit)
  }
}

export class PrismaCountInstallationKitUsageRepository
  implements CountInstallationKitUsageRepository
{
  async countUsages(id: string): Promise<number> {
    return prisma.installationKitInstallation.count({
      where: { kitId: id },
    })
  }
}