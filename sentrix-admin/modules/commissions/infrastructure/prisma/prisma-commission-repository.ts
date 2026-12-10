import { prisma } from "@/lib/prisma"
import type {
  CommissionRelationChecksRepository,
  CommissionResponse,
  CreateCommissionRepository,
  ListCommissionsRepository,
} from "../../application/ports/commission-repository"
import type { CommissionCreateInput, CommissionListParams } from "../../domain/commission"

type CommissionRecord = {
  id: string
  userId: string
  saleId: string
  amount: number
  percentage: number
  type: string
  date: Date
  status: string
  installerId: string | null
  installerName: string | null
  installerCommission: number | null
  installationDate: Date | null
  clientName: string | null
  description: string | null
  user: {
    firstName: string
    lastName: string
    role: {
      name: string
    } | null
  }
  sale: {
    id: string
    total: number
    client: {
      firstName: string
      lastName: string
    } | null
  }
}

function buildWhere(params: CommissionListParams): Record<string, unknown> {
  const where: Record<string, unknown> = {}

  if (params.userId) {
    where.userId = params.userId
  }

  if (params.type) {
    where.type = params.type
  }

  if (params.status) {
    where.status = params.status
  }

  return where
}

function transformCommission(commission: CommissionRecord): CommissionResponse {
  const sellerName = `${commission.user.firstName} ${commission.user.lastName}`.trim()

  return {
    id: commission.id,
    userId: commission.userId,
    sellerId: commission.userId,
    sellerName,
    saleId: commission.saleId,
    amount: commission.amount,
    percentage: commission.percentage,
    type: commission.type,
    date: commission.date,
    status: commission.status,
    installerId: commission.installerId,
    installerName: commission.installerName,
    installerCommission: commission.installerCommission,
    installationDate: commission.installationDate,
    clientName: commission.clientName,
    description: commission.description,
    user: commission.user,
    seller: {
      id: commission.userId,
      firstName: commission.user.firstName,
      lastName: commission.user.lastName,
      role: commission.user.role?.name ?? null,
    },
    sale: commission.sale,
  }
}

export class PrismaCommissionRepository
  implements
    ListCommissionsRepository,
    CreateCommissionRepository,
    CommissionRelationChecksRepository
{
  async list(params: CommissionListParams): Promise<CommissionResponse[]> {
    const commissions = await prisma.commission.findMany({
      where: buildWhere(params),
      include: {
        user: {
          select: {
            firstName: true,
            lastName: true,
            role: {
              select: {
                name: true,
              },
            },
          },
        },
        sale: {
          select: {
            id: true,
            total: true,
            client: {
              select: {
                firstName: true,
                lastName: true,
              },
            },
          },
        },
      },
      orderBy: {
        date: "desc",
      },
    })

    return commissions.map((commission) =>
      transformCommission(commission as unknown as CommissionRecord),
    )
  }

  async create(input: CommissionCreateInput): Promise<CommissionResponse> {
    const commission = await prisma.commission.create({
      data: {
        userId: input.userId,
        saleId: input.saleId,
        amount: input.amount,
        percentage: input.percentage,
        type: input.type,
        status: input.status,
        date: input.date,
        installerId: input.installerId,
        installerName: input.installerName,
        installerCommission: input.installerCommission,
        installationDate: input.installationDate,
        clientName: input.clientName,
        description: input.description,
      },
      include: {
        user: {
          select: {
            firstName: true,
            lastName: true,
            role: {
              select: {
                name: true,
              },
            },
          },
        },
        sale: {
          select: {
            id: true,
            total: true,
            client: {
              select: {
                firstName: true,
                lastName: true,
              },
            },
          },
        },
      },
    })

    return transformCommission(commission as unknown as CommissionRecord)
  }

  async saleExists(id: string): Promise<boolean> {
    const sale = await prisma.sale.findUnique({
      where: { id },
      select: { id: true },
    })

    return !!sale
  }

  async userExists(id: string): Promise<boolean> {
    const user = await prisma.user.findUnique({
      where: { id },
      select: { id: true },
    })

    return !!user
  }
}
