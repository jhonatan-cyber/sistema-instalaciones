import { createDatabaseBackup, restoreDatabaseFromBackup } from "@/modules/system-ops/infrastructure/services/DatabaseAdminService"
import { prisma } from "@/lib/prisma"
import type { Prisma } from "@prisma/client"
import type { SystemOpsRepository } from "../../application/ports/system-ops-repository"
import type {
  CashCloseDebugResult,
  DatabaseBackupResult,
  DatabaseHealthResult,
  DatabaseRestoreResult,
  HealthProdResult,
  RequestAuditContext,
} from "../../domain/system-ops"

export class PrismaSystemOpsRepository implements SystemOpsRepository {
  async createDatabaseBackup(): Promise<DatabaseBackupResult> {
    return createDatabaseBackup()
  }

  async recordDatabaseBackupActivity(
    userId: string,
    context: RequestAuditContext,
    metadata: Record<string, unknown>,
  ): Promise<void> {
    await prisma.activityLog.create({
      data: {
        userId,
        action: "DATABASE_BACKUP_CREATED",
        description: "Backup completo de PostgreSQL generado",
        metadata: metadata as unknown as Prisma.InputJsonValue,
        ipAddress: context.ipAddress,
        userAgent: context.userAgent,
      },
    })
  }

  async restoreDatabaseFromBackup(input: {
    file: File
    confirmationText: string
  }): Promise<DatabaseRestoreResult> {
    return restoreDatabaseFromBackup(input)
  }

  async recordDatabaseRestoreActivity(
    userId: string,
    context: RequestAuditContext,
    metadata: Record<string, unknown>,
  ): Promise<void> {
    await prisma.activityLog.create({
      data: {
        userId,
        action: "DATABASE_RESTORE_COMPLETED",
        description: "Restore completo de PostgreSQL ejecutado",
        metadata: metadata as unknown as Prisma.InputJsonValue,
        ipAddress: context.ipAddress,
        userAgent: context.userAgent,
      },
    })
  }

  async checkDatabaseHealth(): Promise<DatabaseHealthResult> {
    const tables = await prisma.$queryRaw<Array<{ tablename: string }>>`
      SELECT tablename
      FROM pg_tables
      WHERE schemaname = 'public'
    `

    const tableNames = tables.map((t) => t.tablename)
    const requiredTables = [
      "users",
      "roles",
      "user_sessions",
      "activity_logs",
      "attendances",
      "payrolls",
    ]
    const missingTables = requiredTables.filter((table) => !tableNames.includes(table))

    if (missingTables.length > 0) {
      return {
        success: false,
        tables: tableNames.length,
        users: 0,
        missingTables,
        message: "Ejecuta 'pnpm prisma migrate deploy' en el servidor de produccion",
      }
    }

    const userCount = await prisma.user.count()
    return {
      success: true,
      tables: tableNames.length,
      users: userCount,
      message:
        userCount === 0
          ? "Base de datos lista. Crea usuarios manualmente desde el panel o API."
          : "Base de datos configurada correctamente",
    }
  }

  async getCashCloseDebugInfo(cashRecordId?: string): Promise<CashCloseDebugResult> {
    if (!cashRecordId) {
      const openCashRecords = await prisma.cashRecord.findMany({
        where: { status: "open" },
        take: 1,
      })
      const userCount = await prisma.user.count()
      return {
        success: true,
        debug: {
          userCount,
          openCashRecords: openCashRecords.length,
          environment: process.env.NODE_ENV,
          timestamp: new Date().toISOString(),
        },
      }
    }

    const cashRecord = await prisma.cashRecord.findUnique({
      where: { id: cashRecordId },
      include: {
        user: true,
        branch: true,
      },
    })

    if (!cashRecord) {
      throw new Error("Cash record not found")
    }

    const today = new Date(cashRecord.date).toISOString().split("T")[0]
    const sales = await prisma.sale.findMany({
      where: {
        date: {
          gte: new Date(`${today}T00:00:00.000Z`),
          lt: new Date(`${today}T23:59:59.999Z`),
        },
        branchId: cashRecord.branchId,
        status: "completed",
      },
    })

    return {
      success: true,
      cashRecord: {
        id: cashRecord.id,
        status: cashRecord.status,
        openingBalance: cashRecord.openingBalance,
        date: cashRecord.date,
      },
      sales: sales.length,
      debug: {
        today,
        branchId: cashRecord.branchId,
        environment: process.env.NODE_ENV,
      },
    }
  }

  async getProdHealth(): Promise<HealthProdResult> {
    const required = [
      "PUSHER_APP_ID",
      "PUSHER_SECRET",
      "NEXT_PUBLIC_PUSHER_KEY",
      "NEXT_PUBLIC_PUSHER_CLUSTER",
      "NEXT_PUBLIC_VAPID_PUBLIC_KEY",
      "VAPID_PRIVATE_KEY",
      "VAPID_SUBJECT",
    ]
    const missing = required.filter((k) => !process.env[k])
    return { ok: missing.length === 0, missing }
  }
}
