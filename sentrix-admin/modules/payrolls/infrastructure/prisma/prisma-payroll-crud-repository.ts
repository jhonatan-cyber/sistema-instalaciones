import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { PayrollInput, PayrollUpdateInput } from "../../domain/payroll";
import type {
  CreatePayrollRepository,
  DeletePayrollRepository,
  GetPayrollRepository,
  ListPayrollRepository,
  PayrollListFilters,
  PayrollResponse,
  UpdatePayrollRepository,
} from "../../application/ports/payroll-repository";
import { transformPayroll } from "./payroll-repository-mappers";

export class PrismaListPayrollRepository implements ListPayrollRepository {
  async list(filters?: PayrollListFilters): Promise<PayrollResponse[]> {
    const where: Prisma.PayrollWhereInput = {};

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
      ];
    }

    if (filters?.status && filters.status !== "all") {
      where.status = filters.status;
    }
    if (filters?.userId) where.userId = filters.userId;
    if (filters?.startDate && filters?.endDate) {
      where.periodStart = {
        gte: new Date(filters.startDate),
        lte: new Date(filters.endDate),
      };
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
    });

    return payrolls.map(transformPayroll);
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
    });
    if (!payroll) return null;
    return transformPayroll(payroll);
  }

  async getByUserAndPeriod(
    userId: string,
    periodStart: Date,
    periodEnd: Date,
  ): Promise<PayrollResponse | null> {
    const payroll = await prisma.payroll.findFirst({
      where: { userId, periodStart, periodEnd },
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
    });
    if (!payroll) return null;
    return transformPayroll(payroll);
  }
}

export class PrismaCreatePayrollRepository implements CreatePayrollRepository {
  async create(input: PayrollInput): Promise<PayrollResponse> {
    const user = await prisma.user.findUnique({ where: { id: input.userId } });
    if (!user) throw new Error("User not found");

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
    });

    return transformPayroll(payroll);
  }
}

export class PrismaUpdatePayrollRepository implements UpdatePayrollRepository {
  async update(
    id: string,
    input: PayrollUpdateInput,
  ): Promise<PayrollResponse> {
    const updateData: Prisma.PayrollUncheckedUpdateInput = {};

    if (input.userId !== undefined) updateData.userId = input.userId;
    if (input.periodStart !== undefined)
      updateData.periodStart = new Date(input.periodStart);
    if (input.periodEnd !== undefined)
      updateData.periodEnd = new Date(input.periodEnd);
    if (input.baseSalary !== undefined)
      updateData.baseSalary = input.baseSalary;
    if (input.hoursWorked !== undefined)
      updateData.hoursWorked = input.hoursWorked;
    if (input.hourlyRate !== undefined)
      updateData.hourlyRate = input.hourlyRate;
    if (input.overtimeHours !== undefined)
      updateData.overtimeHours = input.overtimeHours;
    if (input.overtimeRate !== undefined)
      updateData.overtimeRate = input.overtimeRate;
    if (input.salesCommissions !== undefined)
      updateData.salesCommissions = input.salesCommissions;
    if (input.installCommissions !== undefined)
      updateData.installCommissions = input.installCommissions;
    if (input.bonuses !== undefined) updateData.bonuses = input.bonuses;
    if (input.deductions !== undefined)
      updateData.deductions = input.deductions;
    if (input.grossPay !== undefined) updateData.grossPay = input.grossPay;
    if (input.netPay !== undefined) updateData.netPay = input.netPay;
    if (input.type !== undefined) updateData.type = input.type;
    if (input.status !== undefined) updateData.status = input.status;
    if (input.description !== undefined)
      updateData.description = input.description;
    if (input.notes !== undefined) updateData.notes = input.notes;
    if (input.paymentDate !== undefined) {
      updateData.paymentDate = input.paymentDate
        ? new Date(input.paymentDate)
        : null;
    }
    if (input.paymentMethod !== undefined)
      updateData.paymentMethod = input.paymentMethod;
    if (input.paymentBankName !== undefined)
      updateData.paymentBankName = input.paymentBankName;
    if (input.paymentAccountNumber !== undefined) {
      updateData.paymentAccountNumber = input.paymentAccountNumber;
    }
    if (input.paymentTransactionRef !== undefined) {
      updateData.paymentTransactionRef = input.paymentTransactionRef;
    }
    if (input.paymentCheckNumber !== undefined)
      updateData.paymentCheckNumber = input.paymentCheckNumber;
    if (input.paymentWalletName !== undefined)
      updateData.paymentWalletName = input.paymentWalletName;
    if (input.paymentWalletNumber !== undefined)
      updateData.paymentWalletNumber = input.paymentWalletNumber;
    if (input.paymentWalletReference !== undefined) {
      updateData.paymentWalletReference = input.paymentWalletReference;
    }
    if (input.paymentNotes !== undefined)
      updateData.paymentNotes = input.paymentNotes;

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
    });

    return transformPayroll(payroll);
  }
}

export class PrismaDeletePayrollRepository implements DeletePayrollRepository {
  async delete(id: string): Promise<void> {
    await prisma.payroll.delete({ where: { id } });
  }
}
