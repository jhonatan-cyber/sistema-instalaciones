import {
  CheckDatabaseHealthUseCase,
  CreateDatabaseBackupUseCase,
  GetCashCloseDebugInfoUseCase,
  GetProdHealthUseCase,
  RestoreDatabaseUseCase,
} from "../../application/use-cases/system-ops-use-cases"
import { PrismaSystemOpsRepository } from "../../infrastructure/prisma/prisma-system-ops-repository"
import { buildRequestAuditContext } from "../../domain/system-ops"

const repository = new PrismaSystemOpsRepository()

export async function createDatabaseBackupWithPrisma(input: {
  userId: string
  headers: { forwardedFor?: string | null; realIp?: string | null; userAgent?: string | null }
}) {
  const useCase = new CreateDatabaseBackupUseCase(repository)
  return useCase.execute({
    userId: input.userId,
    context: buildRequestAuditContext(input.headers),
  })
}

export async function restoreDatabaseWithPrisma(input: {
  userId: string
  file: File
  confirmationText: string
  headers: { forwardedFor?: string | null; realIp?: string | null; userAgent?: string | null }
}) {
  const useCase = new RestoreDatabaseUseCase(repository)
  return useCase.execute({
    userId: input.userId,
    file: input.file,
    confirmationText: input.confirmationText,
    context: buildRequestAuditContext(input.headers),
  })
}

export async function checkDatabaseHealthWithPrisma() {
  return new CheckDatabaseHealthUseCase(repository).execute()
}

export async function getCashCloseDebugInfoWithPrisma(cashRecordId?: string) {
  return new GetCashCloseDebugInfoUseCase(repository).execute(cashRecordId)
}

export async function getProdHealthWithPrisma() {
  return new GetProdHealthUseCase(repository).execute()
}
