import { prisma } from "@/lib/prisma"
import { Prisma } from "@prisma/client"
import type { ClientInput } from "../../domain/client"
import type {
  ListClientRepository,
  GetClientRepository,
  CreateClientRepository,
  UpdateClientRepository,
  ToggleClientRepository,
  DeleteClientRepository,
  GetClientWithRelationsRepository,
  ClientResponse,
} from "../../application/ports/client-repository"

function transformClient(client: unknown): ClientResponse {
  const c = client as {
    id: string
    firstName: string
    lastName: string
    ci: string | null
    phone: string | null
    address: string | null
    totalPurchases: number
    creditLimit: number
    creditBalance: number
    active: boolean
    createdAt: Date
  }
  return {
    ...c,
    createdAt: c.createdAt.toISOString(),
  }
}

export class PrismaListClientRepository implements ListClientRepository {
  async list(search?: string): Promise<ClientResponse[]> {
    const where: Prisma.ClientWhereInput = {}
    const searchTerms = search?.trim().split(/\s+/).filter(Boolean) ?? []
    if (searchTerms.length > 0) {
      where.AND = searchTerms.map((term) => ({
        OR: [
          { firstName: { contains: term, mode: "insensitive" } },
          { lastName: { contains: term, mode: "insensitive" } },
          { ci: { contains: term, mode: "insensitive" } },
          { phone: { contains: term, mode: "insensitive" } },
          { address: { contains: term, mode: "insensitive" } },
        ],
      }))
    }
    const clients = await prisma.client.findMany({
      where,
      orderBy: { createdAt: "desc" },
    })
    if (clients.length === 0) return []

    const purchaseTotals = await prisma.sale.groupBy({
      by: ["clientId"],
      where: {
        clientId: { in: clients.map(({ id }) => id) },
        status: "completada",
        deletedAt: null,
      },
      _sum: { total: true },
    })
    const totalsByClient = new Map(
      purchaseTotals.map(({ clientId, _sum }) => [clientId, Number(_sum.total ?? 0)]),
    )

    return clients.map((client) =>
      transformClient({ ...client, totalPurchases: totalsByClient.get(client.id) ?? 0 }),
    )
  }
}

export class PrismaGetClientRepository implements GetClientRepository {
  async getById(id: string): Promise<ClientResponse | null> {
    const client = await prisma.client.findUnique({ where: { id } })
    if (!client) return null
    return transformClient(client)
  }
}

export class PrismaGetClientWithRelationsRepository implements GetClientWithRelationsRepository {
  async getByIdWithRelations(id: string) {
    return prisma.client.findUnique({
      where: { id },
      include: { sales: true, quotations: true },
    })
  }
}

export class PrismaCreateClientRepository implements CreateClientRepository {
  async create(input: ClientInput): Promise<ClientResponse> {
    const client = await prisma.client.create({
      data: {
        firstName: input.firstName,
        lastName: input.lastName,
        ci: input.ci ?? null,
        phone: input.phone ?? null,
        address: input.address ?? null,
        active: true,
        totalPurchases: 0,
        creditLimit: input.creditLimit ?? 0,
      },
    })
    return transformClient(client)
  }
}

export class PrismaUpdateClientRepository implements UpdateClientRepository {
  async update(id: string, input: Partial<ClientInput>): Promise<ClientResponse> {
    const client = await prisma.client.update({
      where: { id },
      data: input,
    })
    return transformClient(client)
  }
}

export class PrismaToggleClientRepository implements ToggleClientRepository {
  async toggle(id: string, active: boolean): Promise<ClientResponse> {
    const client = await prisma.client.update({
      where: { id },
      data: { active },
    })
    return transformClient(client)
  }
}

export class PrismaDeleteClientRepository implements DeleteClientRepository {
  async delete(id: string): Promise<void> {
    await prisma.client.delete({ where: { id } })
  }
}