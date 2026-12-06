export type RequestAuditContext = {
  ipAddress: string | null
  userAgent: string | null
}

export type DatabaseBackupResult = {
  filePath: string
  fileName: string
  size: number
}

export type DatabaseRestoreResult = {
  restoredAt: string
  fileName: string
  size: number
}

export type DatabaseHealthResult = {
  success: boolean
  tables: number
  users: number
  message: string
  missingTables?: string[]
}

export type CashCloseDebugResult = {
  success: true
  debug?: Record<string, unknown>
  cashRecord?: Record<string, unknown>
  sales?: number
}

export type HealthProdResult = {
  ok: boolean
  missing: string[]
}

export class SystemOpsError extends Error {
  constructor(
    public code: string,
    message: string,
    public status = 500,
  ) {
    super(message)
    this.name = "SystemOpsError"
  }
}

export function buildRequestAuditContext(input: {
  forwardedFor?: string | null
  realIp?: string | null
  userAgent?: string | null
}): RequestAuditContext {
  return {
    ipAddress:
      input.forwardedFor?.split(",")[0]?.trim() || input.realIp || null,
    userAgent: input.userAgent || null,
  }
}
