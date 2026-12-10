import type {
  CashCloseDebugResult,
  DatabaseBackupResult,
  DatabaseHealthResult,
  DatabaseRestoreResult,
  HealthProdResult,
  RequestAuditContext,
} from "../../domain/system-ops"

export interface SystemOpsRepository {
  createDatabaseBackup(): Promise<DatabaseBackupResult>
  recordDatabaseBackupActivity(
    userId: string,
    context: RequestAuditContext,
    metadata: Record<string, unknown>,
  ): Promise<void>
  restoreDatabaseFromBackup(input: {
    file: File
    confirmationText: string
  }): Promise<DatabaseRestoreResult>
  recordDatabaseRestoreActivity(
    userId: string,
    context: RequestAuditContext,
    metadata: Record<string, unknown>,
  ): Promise<void>
  checkDatabaseHealth(): Promise<DatabaseHealthResult>
  getCashCloseDebugInfo(cashRecordId?: string): Promise<CashCloseDebugResult>
  getProdHealth(): Promise<HealthProdResult>
}
