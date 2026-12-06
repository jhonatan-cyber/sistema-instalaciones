import type { SystemOpsRepository } from "../ports/system-ops-repository"
import type { RequestAuditContext } from "../../domain/system-ops"

export class CreateDatabaseBackupUseCase {
  constructor(private readonly repository: SystemOpsRepository) {}
  async execute(input: { userId: string; context: RequestAuditContext }) {
    const backup = await this.repository.createDatabaseBackup()
    await this.repository.recordDatabaseBackupActivity(input.userId, input.context, {
      fileName: backup.fileName,
      size: backup.size,
      tool: "pg_dump",
      format: "custom",
      filePath: backup.filePath,
    })
    return backup
  }
}

export class RestoreDatabaseUseCase {
  constructor(private readonly repository: SystemOpsRepository) {}
  async execute(input: {
    userId: string
    context: RequestAuditContext
    file: File
    confirmationText: string
  }) {
    const result = await this.repository.restoreDatabaseFromBackup({
      file: input.file,
      confirmationText: input.confirmationText,
    })
    await this.repository.recordDatabaseRestoreActivity(input.userId, input.context, {
      fileName: result.fileName,
      size: result.size,
      tool: "pg_restore",
      restoredAt: result.restoredAt,
    })
    return result
  }
}

export class CheckDatabaseHealthUseCase {
  constructor(private readonly repository: SystemOpsRepository) {}
  async execute() {
    return this.repository.checkDatabaseHealth()
  }
}

export class GetCashCloseDebugInfoUseCase {
  constructor(private readonly repository: SystemOpsRepository) {}
  async execute(cashRecordId?: string) {
    return this.repository.getCashCloseDebugInfo(cashRecordId)
  }
}

export class GetProdHealthUseCase {
  constructor(private readonly repository: SystemOpsRepository) {}
  async execute() {
    return this.repository.getProdHealth()
  }
}
