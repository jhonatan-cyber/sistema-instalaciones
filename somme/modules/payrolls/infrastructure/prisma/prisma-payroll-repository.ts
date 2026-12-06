import { prisma } from "@/lib/prisma"
import type { Prisma } from "@prisma/client"
import type { PayrollPaymentInput, PayrollInput, PayrollUpdateInput } from "../../domain/payroll"
import type {
  ListPayrollRepository,
  GetPayrollRepository,
  CreatePayrollRepository,
  UpdatePayrollRepository,
  DeletePayrollRepository,
  GetPayrollPaymentRepository,
  MarkPayrollAsPaidRepository,
  PayrollListFilters,
  PayrollPaymentInfoResponse,
  PayrollExportFilters,
  PayrollReportFilters,
  PayrollReportResponse,
  ExportPayrollsRepository,
  ReportPayrollsRepository,
  PayrollResponse,
} from "../../application/ports/payroll-repository"

type PayrollWithUser = Prisma.PayrollGetPayload<{
  include: {
    user: {
      select: {
        id: true
        firstName: true
        lastName: true
        email: true
        ci: true
      }
    }
  }
}>

function transformPayroll(payroll: PayrollWithUser): PayrollResponse {
  const user = payroll.user
  return {
    id: payroll.id,
    userId: payroll.userId,
    user: user
      ? {
          id: payroll.userId,
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          ci: user.ci,
        }
      : undefined,
    userName: user ? `${user.firstName} ${user.lastName}` : undefined,
    userCi: user?.ci ?? null,
    periodStart: payroll.periodStart.toISOString().split("T")[0],
    periodEnd: payroll.periodEnd.toISOString().split("T")[0],
    baseSalary: Number(payroll.baseSalary),
    hoursWorked: payroll.hoursWorked,
    hourlyRate: Number(payroll.hourlyRate),
    overtimeHours: payroll.overtimeHours,
    overtimeRate: Number(payroll.overtimeRate),
    salesCommissions: Number(payroll.salesCommissions),
    installCommissions: Number(payroll.installCommissions),
    bonuses: Number(payroll.bonuses),
    deductions: Number(payroll.deductions),
    grossPay: Number(payroll.grossPay),
    netPay: Number(payroll.netPay),
    type: payroll.type,
    status: payroll.status,
    description: payroll.description,
    notes: payroll.notes,
    paymentDate: payroll.paymentDate
      ? payroll.paymentDate.toISOString().split("T")[0]
      : null,
    paymentMethod: payroll.paymentMethod,
    paymentBankName: payroll.paymentBankName,
    paymentAccountNumber: payroll.paymentAccountNumber,
    paymentTransactionRef: payroll.paymentTransactionRef,
    paymentCheckNumber: payroll.paymentCheckNumber,
    paymentWalletName: payroll.paymentWalletName,
    paymentWalletNumber: payroll.paymentWalletNumber,
    paymentWalletReference: payroll.paymentWalletReference,
    paymentNotes: payroll.paymentNotes,
    createdAt: payroll.createdAt.toISOString(),
    updatedAt: payroll.updatedAt.toISOString(),
  }
}

function transformPayrollPaymentInfo(payroll: PayrollWithUser): PayrollPaymentInfoResponse {
  return {
    id: payroll.id,
    status: payroll.status,
    netPay: Number(payroll.netPay),
    paymentDate: payroll.paymentDate
      ? payroll.paymentDate.toISOString().split("T")[0]
      : null,
    paymentMethod: payroll.paymentMethod,
    paymentBankName: payroll.paymentBankName,
    paymentAccountNumber: payroll.paymentAccountNumber,
    paymentTransactionRef: payroll.paymentTransactionRef,
    paymentCheckNumber: payroll.paymentCheckNumber,
    paymentWalletName: payroll.paymentWalletName,
    paymentWalletNumber: payroll.paymentWalletNumber,
    paymentWalletReference: payroll.paymentWalletReference,
    paymentNotes: payroll.paymentNotes,
    user: payroll.user
      ? {
          id: payroll.user.id,
          firstName: payroll.user.firstName,
          lastName: payroll.user.lastName,
          email: payroll.user.email,
          ci: payroll.user.ci,
        }
      : undefined,
  }
}

export class PrismaListPayrollRepository implements ListPayrollRepository {
  async list(filters?: PayrollListFilters): Promise<PayrollResponse[]> {
    const where: Prisma.PayrollWhereInput = {}

    if (filters?.search) {
      where.OR = [
        { description: { contains: filters.search, mode: "insensitive" } },
        { notes: { contains: filters.search, mode: "insensitive" } },
        {
          user: {
            firstName: { contains: filters.search, mode: "insensitive" },
          },
        },
        {
          user: {
            lastName: { contains: filters.search, mode: "insensitive" },
          },
        },
      ]
    }

    if (filters?.status && filters.status !== "all") {
      where.status = filters.status
    }

    if (filters?.userId) {
      where.userId = filters.userId
    }

    if (filters?.startDate && filters?.endDate) {
      where.periodStart = {
        gte: new Date(filters.startDate),
        lte: new Date(filters.endDate),
      }
    }

    const payrolls = await prisma.payroll.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            ci: true,
          },
        },
      },
      orderBy: { periodStart: "desc" },
    })

    return payrolls.map(transformPayroll)
  }
}

export class PrismaGetPayrollRepository implements GetPayrollRepository {
  async getById(id: string): Promise<PayrollResponse | null> {
    const payroll = await prisma.payroll.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            ci: true,
          },
        },
      },
    })
    if (!payroll) return null
    return transformPayroll(payroll)
  }

  async getByUserAndPeriod(
    userId: string,
    periodStart: Date,
    periodEnd: Date,
  ): Promise<PayrollResponse | null> {
    const payroll = await prisma.payroll.findFirst({
      where: {
        userId,
        periodStart,
        periodEnd,
      },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            ci: true,
          },
        },
      },
    })
    if (!payroll) return null
    return transformPayroll(payroll)
  }
}

export class PrismaCreatePayrollRepository implements CreatePayrollRepository {
  async create(input: PayrollInput): Promise<PayrollResponse> {
    const user = await prisma.user.findUnique({
      where: { id: input.userId },
    })
    if (!user) {
      throw new Error("User not found")
    }

    const payroll = await prisma.payroll.create({
      data: {
        userId: input.userId,
        periodStart: new Date(input.periodStart),
        periodEnd: new Date(input.periodEnd),
        baseSalary: input.baseSalary ?? 0,
        hoursWorked: input.hoursWorked ?? 0,
        hourlyRate: input.hourlyRate ?? 0,
        overtimeHours: input.overtimeHours ?? 0,
        overtimeRate: input.overtimeRate ?? 0,
        salesCommissions: input.salesCommissions ?? 0,
        installCommissions: input.installCommissions ?? 0,
        bonuses: input.bonuses ?? 0,
        deductions: input.deductions ?? 0,
        grossPay: input.grossPay ?? 0,
        netPay: input.netPay ?? 0,
        type: input.type ?? "monthly",
        status: input.status ?? "pending",
        description: input.description ?? null,
        notes: input.notes ?? null,
        paymentDate: input.paymentDate ? new Date(input.paymentDate) : null,
        paymentMethod: input.paymentMethod ?? null,
        paymentBankName: input.paymentBankName ?? null,
        paymentAccountNumber: input.paymentAccountNumber ?? null,
        paymentTransactionRef: input.paymentTransactionRef ?? null,
        paymentCheckNumber: input.paymentCheckNumber ?? null,
        paymentWalletName: input.paymentWalletName ?? null,
        paymentWalletNumber: input.paymentWalletNumber ?? null,
        paymentWalletReference: input.paymentWalletReference ?? null,
        paymentNotes: input.paymentNotes ?? null,
      },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            ci: true,
          },
        },
      },
    })

    return transformPayroll(payroll)
  }
}

export class PrismaUpdatePayrollRepository implements UpdatePayrollRepository {
  async update(id: string, input: PayrollUpdateInput): Promise<PayrollResponse> {
    const updateData: Prisma.PayrollUncheckedUpdateInput = {}

    if (input.userId !== undefined) updateData.userId = input.userId
    if (input.periodStart !== undefined) updateData.periodStart = new Date(input.periodStart)
    if (input.periodEnd !== undefined) updateData.periodEnd = new Date(input.periodEnd)
    if (input.baseSalary !== undefined) updateData.baseSalary = input.baseSalary
    if (input.hoursWorked !== undefined) updateData.hoursWorked = input.hoursWorked
    if (input.hourlyRate !== undefined) updateData.hourlyRate = input.hourlyRate
    if (input.overtimeHours !== undefined) updateData.overtimeHours = input.overtimeHours
    if (input.overtimeRate !== undefined) updateData.overtimeRate = input.overtimeRate
    if (input.salesCommissions !== undefined) updateData.salesCommissions = input.salesCommissions
    if (input.installCommissions !== undefined) updateData.installCommissions = input.installCommissions
    if (input.bonuses !== undefined) updateData.bonuses = input.bonuses
    if (input.deductions !== undefined) updateData.deductions = input.deductions
    if (input.grossPay !== undefined) updateData.grossPay = input.grossPay
    if (input.netPay !== undefined) updateData.netPay = input.netPay
    if (input.type !== undefined) updateData.type = input.type
    if (input.status !== undefined) updateData.status = input.status
    if (input.description !== undefined) updateData.description = input.description
    if (input.notes !== undefined) updateData.notes = input.notes
    if (input.paymentDate !== undefined) {
      updateData.paymentDate = input.paymentDate ? new Date(input.paymentDate) : null
    }
    if (input.paymentMethod !== undefined) updateData.paymentMethod = input.paymentMethod
    if (input.paymentBankName !== undefined) updateData.paymentBankName = input.paymentBankName
    if (input.paymentAccountNumber !== undefined) {
      updateData.paymentAccountNumber = input.paymentAccountNumber
    }
    if (input.paymentTransactionRef !== undefined) {
      updateData.paymentTransactionRef = input.paymentTransactionRef
    }
    if (input.paymentCheckNumber !== undefined) updateData.paymentCheckNumber = input.paymentCheckNumber
    if (input.paymentWalletName !== undefined) updateData.paymentWalletName = input.paymentWalletName
    if (input.paymentWalletNumber !== undefined) updateData.paymentWalletNumber = input.paymentWalletNumber
    if (input.paymentWalletReference !== undefined) {
      updateData.paymentWalletReference = input.paymentWalletReference
    }
    if (input.paymentNotes !== undefined) updateData.paymentNotes = input.paymentNotes

    const payroll = await prisma.payroll.update({
      where: { id },
      data: updateData,
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            ci: true,
          },
        },
      },
    })

    return transformPayroll(payroll)
  }
}

export class PrismaDeletePayrollRepository implements DeletePayrollRepository {
  async delete(id: string): Promise<void> {
    await prisma.payroll.delete({
      where: { id },
    })
  }
}

export class PrismaGetPayrollPaymentRepository implements GetPayrollPaymentRepository {
  async getPaymentById(id: string): Promise<PayrollPaymentInfoResponse | null> {
    const payroll = await prisma.payroll.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            ci: true,
          },
        },
      },
    })

    if (!payroll) return null
    return transformPayrollPaymentInfo(payroll)
  }
}

export class PrismaMarkPayrollAsPaidRepository implements MarkPayrollAsPaidRepository {
  async markAsPaid(id: string, input: PayrollPaymentInput): Promise<PayrollResponse | null> {
    const existing = await prisma.payroll.findUnique({
      where: { id },
    })

    if (!existing) return null
    if (existing.status === "paid") {
      throw new Error("PAYROLL_ALREADY_PAID")
    }

    const payroll = await prisma.payroll.update({
      where: { id },
      data: {
        status: "paid",
        paymentDate: new Date(input.paymentDate),
        paymentMethod: input.paymentMethod,
        paymentBankName: input.bankName ?? null,
        paymentAccountNumber: input.accountNumber ?? null,
        paymentTransactionRef: input.transactionReference ?? null,
        paymentCheckNumber: input.checkNumber ?? null,
        paymentWalletName: input.walletName ?? null,
        paymentWalletNumber: input.walletNumber ?? null,
        paymentWalletReference: input.walletReference ?? null,
        paymentNotes: input.notes ?? null,
      },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            ci: true,
          },
        },
      },
    })

    return transformPayroll(payroll)
  }
}

export class PrismaExportPayrollsRepository implements ExportPayrollsRepository {
  async export(filters: PayrollExportFilters): Promise<PayrollResponse[]> {
    const payrolls = await prisma.payroll.findMany({
      where: {
        periodStart: {
          gte: new Date(filters.startDate),
          lte: new Date(`${filters.endDate}T23:59:59`),
        },
      },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            ci: true,
          },
        },
      },
      orderBy: {
        periodStart: "desc",
      },
    })

    return payrolls.map(transformPayroll)
  }
}

type UserReportTotals = {
  userId: string
  userName: string
  userCi: string | null
  count: number
  totalGrossPay: number
  totalNetPay: number
  payrolls: Array<{
    id: string
    periodStart: string
    periodEnd: string
    grossPay: number
    netPay: number
    status: string
  }>
}

export class PrismaReportPayrollsRepository implements ReportPayrollsRepository {
  async report(filters: PayrollReportFilters): Promise<PayrollReportResponse> {
    const where: Prisma.PayrollWhereInput = {}

    if (filters.startDate && filters.endDate) {
      where.periodStart = {
        gte: new Date(filters.startDate),
        lte: new Date(filters.endDate),
      }
    }

    if (filters.status && filters.status !== "all") {
      where.status = filters.status
    }

    const payrolls = await prisma.payroll.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            ci: true,
          },
        },
      },
      orderBy: { periodStart: "desc" },
    })

    const totalPayrolls = payrolls.length
    const totalGrossPay = payrolls.reduce((sum, payroll) => sum + Number(payroll.grossPay), 0)
    const totalNetPay = payrolls.reduce((sum, payroll) => sum + Number(payroll.netPay), 0)
    const totalDeductions = payrolls.reduce((sum, payroll) => sum + Number(payroll.deductions), 0)
    const totalCommissions = payrolls.reduce(
      (sum, payroll) => sum + Number(payroll.salesCommissions) + Number(payroll.installCommissions),
      0,
    )

    const byStatus = {
      pending: payrolls.filter((payroll) => payroll.status === "pending").length,
      approved: payrolls.filter((payroll) => payroll.status === "approved").length,
      paid: payrolls.filter((payroll) => payroll.status === "paid").length,
    }

    const byUserMap = payrolls.reduce((acc, payroll) => {
      const userId = payroll.userId
      if (!acc[userId]) {
        acc[userId] = {
          userId,
          userName: `${payroll.user.firstName} ${payroll.user.lastName}`,
          userCi: payroll.user.ci,
          count: 0,
          totalGrossPay: 0,
          totalNetPay: 0,
          payrolls: [],
        }
      }

      acc[userId].count++
      acc[userId].totalGrossPay += Number(payroll.grossPay)
      acc[userId].totalNetPay += Number(payroll.netPay)
      acc[userId].payrolls.push({
        id: payroll.id,
        periodStart: payroll.periodStart.toISOString().split("T")[0],
        periodEnd: payroll.periodEnd.toISOString().split("T")[0],
        grossPay: Number(payroll.grossPay),
        netPay: Number(payroll.netPay),
        status: payroll.status,
      })
      return acc
    }, {} as Record<string, UserReportTotals>)

    return {
      period: {
        startDate: filters.startDate ?? null,
        endDate: filters.endDate ?? null,
      },
      summary: {
        totalPayrolls,
        totalGrossPay: Math.round(totalGrossPay * 100) / 100,
        totalNetPay: Math.round(totalNetPay * 100) / 100,
        totalDeductions: Math.round(totalDeductions * 100) / 100,
        totalCommissions: Math.round(totalCommissions * 100) / 100,
        byStatus,
      },
      byUser: Object.values(byUserMap),
    }
  }
}
