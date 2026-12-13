import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type {
  ExportPayrollsRepository,
  PayrollExportFilters,
  PayrollReportFilters,
  PayrollReportResponse,
  PayrollResponse,
  ReportPayrollsRepository,
} from "../../application/ports/payroll-repository";
import { transformPayroll } from "./payroll-repository-mappers";

type UserReportTotals = {
  userId: string;
  userName: string;
  userCi: string | null;
  count: number;
  totalGrossPay: number;
  totalNetPay: number;
  payrolls: Array<{
    id: string;
    periodStart: string;
    periodEnd: string;
    grossPay: number;
    netPay: number;
    status: string;
  }>;
};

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
      orderBy: { periodStart: "desc" },
    });

    return payrolls.map(transformPayroll);
  }
}

export class PrismaReportPayrollsRepository implements ReportPayrollsRepository {
  async report(filters: PayrollReportFilters): Promise<PayrollReportResponse> {
    const where: Prisma.PayrollWhereInput = {};

    if (filters.startDate && filters.endDate) {
      where.periodStart = {
        gte: new Date(filters.startDate),
        lte: new Date(filters.endDate),
      };
    }
    if (filters.status && filters.status !== "all") {
      where.status = filters.status;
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

    const totalPayrolls = payrolls.length;
    const totalGrossPay = payrolls.reduce(
      (sum, payroll) => sum + Number(payroll.grossPay),
      0,
    );
    const totalNetPay = payrolls.reduce(
      (sum, payroll) => sum + Number(payroll.netPay),
      0,
    );
    const totalDeductions = payrolls.reduce(
      (sum, payroll) => sum + Number(payroll.deductions),
      0,
    );
    const totalCommissions = payrolls.reduce(
      (sum, payroll) =>
        sum +
        Number(payroll.salesCommissions) +
        Number(payroll.installCommissions),
      0,
    );

    const byStatus = {
      pending: payrolls.filter((payroll) => payroll.status === "pending")
        .length,
      approved: payrolls.filter((payroll) => payroll.status === "approved")
        .length,
      paid: payrolls.filter((payroll) => payroll.status === "paid").length,
    };

    const byUserMap = payrolls.reduce(
      (acc, payroll) => {
        const userId = payroll.userId;
        if (!acc[userId]) {
          acc[userId] = {
            userId,
            userName: `${payroll.user.firstName} ${payroll.user.lastName}`,
            userCi: payroll.user.ci,
            count: 0,
            totalGrossPay: 0,
            totalNetPay: 0,
            payrolls: [],
          };
        }

        acc[userId].count++;
        acc[userId].totalGrossPay += Number(payroll.grossPay);
        acc[userId].totalNetPay += Number(payroll.netPay);
        acc[userId].payrolls.push({
          id: payroll.id,
          periodStart: payroll.periodStart.toISOString().split("T")[0],
          periodEnd: payroll.periodEnd.toISOString().split("T")[0],
          grossPay: Number(payroll.grossPay),
          netPay: Number(payroll.netPay),
          status: payroll.status,
        });
        return acc;
      },
      {} as Record<string, UserReportTotals>,
    );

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
    };
  }
}
