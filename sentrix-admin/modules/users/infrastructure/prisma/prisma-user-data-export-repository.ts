import { formatCurrency, formatDate, formatDateTime } from "@/lib/format-utils";
import { prisma } from "@/lib/prisma";
import type { ExportUserDataRepository } from "../../application/ports/user-repository";
import { UserNotFoundError, type UserDataExport } from "../../domain/user";

export class PrismaExportUserDataRepository implements ExportUserDataRepository {
  async exportUserData(userId: string): Promise<UserDataExport> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        role: {
          select: {
            name: true,
            permissions: true,
          },
        },
        branch: {
          select: {
            name: true,
            address: true,
            phone: true,
          },
        },
        sessions: {
          where: {
            isActive: true,
            expiresAt: { gt: new Date() },
          },
          select: {
            id: true,
            sessionId: true,
            deviceInfo: true,
            ipAddress: true,
            createdAt: true,
            lastSeenAt: true,
            expiresAt: true,
          },
        },
        activityLogs: {
          orderBy: { timestamp: "desc" },
          take: 100,
          select: {
            id: true,
            action: true,
            description: true,
            timestamp: true,
            ipAddress: true,
          },
        },
      },
    });

    if (!user) {
      throw new UserNotFoundError();
    }

    const [cashRecords, commissions, expenses, purchases, sales] =
      await Promise.all([
        prisma.cashRecord.findMany({
          where: { userId },
          select: {
            id: true,
            date: true,
            openingBalance: true,
            cashIncome: true,
            cashExpenses: true,
            closingBalance: true,
            notes: true,
            closedAt: true,
            closedByUserId: true,
            metadata: true,
            branchId: true,
          },
          take: 100,
        }),
        prisma.commission.findMany({
          where: { userId },
          select: {
            id: true,
            amount: true,
            percentage: true,
            saleId: true,
            type: true,
            date: true,
            status: true,
          },
          take: 100,
        }),
        prisma.expense.findMany({
          where: { responsibleUserId: userId },
          select: {
            id: true,
            amount: true,
            description: true,
            category: true,
            date: true,
            notes: true,
            createdAt: true,
          },
          take: 100,
        }),
        prisma.purchase.findMany({
          where: { buyerUserId: userId },
          select: {
            id: true,
            total: true,
            subtotal: true,
            tax: true,
            date: true,
            status: true,
            createdAt: true,
          },
          take: 100,
        }),
        prisma.sale.findMany({
          where: { sellerUserId: userId },
          select: {
            id: true,
            total: true,
            subtotal: true,
            tax: true,
            date: true,
            status: true,
            createdAt: true,
          },
          take: 100,
        }),
      ]);

    const exportData: UserDataExport = {
      profile: {
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        ci: user.ci,
        address: user.address,
        phone: user.phone,
        image: user.image,
        status: user.status,
        createdAt: formatDateTime(user.createdAt),
        role: user.role,
        branch: user.branch,
      },
      security: {
        sessions: user.sessions.map((session) => ({
          ...session,
          createdAt: formatDateTime(session.createdAt),
          lastSeenAt: formatDateTime(session.lastSeenAt),
          expiresAt: formatDateTime(session.expiresAt),
        })),
        recentActivity: user.activityLogs.map((log) => ({
          ...log,
          timestamp: formatDateTime(log.timestamp),
        })),
      },
      data: {
        cashRecords: cashRecords.map((record) => ({
          ...record,
          openingBalance: formatCurrency(Number(record.openingBalance)),
          cashIncome: formatCurrency(Number(record.cashIncome)),
          cashExpenses: formatCurrency(Number(record.cashExpenses)),
          closingBalance: formatCurrency(Number(record.closingBalance)),
          date: formatDate(record.date),
          closedAt: record.closedAt ? formatDateTime(record.closedAt) : null,
          metadata: record.metadata,
        })),
        commissions: commissions.map((commission) => ({
          ...commission,
          amount: formatCurrency(Number(commission.amount)),
          date: formatDate(commission.date),
        })),
        expenses: expenses.map((expense) => ({
          ...expense,
          amount: formatCurrency(Number(expense.amount)),
          date: formatDate(expense.date),
          createdAt: formatDateTime(expense.createdAt),
        })),
        purchases: purchases.map((purchase) => ({
          ...purchase,
          total: formatCurrency(Number(purchase.total)),
          subtotal: formatCurrency(Number(purchase.subtotal)),
          tax: formatCurrency(Number(purchase.tax)),
          date: formatDate(purchase.date),
          createdAt: formatDateTime(purchase.createdAt),
        })),
        sales: sales.map((sale) => ({
          ...sale,
          total: formatCurrency(Number(sale.total)),
          subtotal: formatCurrency(Number(sale.subtotal)),
          tax: formatCurrency(Number(sale.tax)),
          date: formatDate(sale.date),
          createdAt: formatDateTime(sale.createdAt),
        })),
      },
      exportInfo: {
        exportDate: formatDateTime(new Date()),
        version: "1.0",
        totalRecords: {
          cashRecords: cashRecords.length,
          commissions: commissions.length,
          expenses: expenses.length,
          purchases: purchases.length,
          sales: sales.length,
          sessions: user.sessions.length,
          activities: user.activityLogs.length,
        },
      },
    };

    await prisma.activityLog.create({
      data: {
        userId,
        action: "DATA_EXPORT",
        description: "Usuario exporto sus datos personales",
        metadata: JSON.stringify({
          exportSize: JSON.stringify(exportData).length,
          recordCount: exportData.exportInfo.totalRecords,
        }),
      },
    });

    return exportData;
  }
}
