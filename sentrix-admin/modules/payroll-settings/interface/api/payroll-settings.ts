import type {
  PayrollSettingsResponse,
} from "../../application/ports/payroll-settings-repository"
import {
  GetPayrollSettingsUseCase,
  CreatePayrollSettingsUseCase,
  UpdatePayrollSettingsUseCase,
} from "../../application/use-cases/payroll-settings-use-cases"
import {
  PrismaGetPayrollSettingsRepository,
  PrismaCreatePayrollSettingsRepository,
  PrismaUpdatePayrollSettingsRepository,
} from "../../infrastructure/prisma/prisma-payroll-settings-repository"

// Repositories with Prisma
const getPayrollSettingsRepository = new PrismaGetPayrollSettingsRepository()
const createPayrollSettingsRepository =
  new PrismaCreatePayrollSettingsRepository()
const updatePayrollSettingsRepository =
  new PrismaUpdatePayrollSettingsRepository()

// Use cases
const getPayrollSettingsUseCase = new GetPayrollSettingsUseCase(
  getPayrollSettingsRepository,
)
const createPayrollSettingsUseCase = new CreatePayrollSettingsUseCase(
  createPayrollSettingsRepository,
  getPayrollSettingsRepository,
)
const updatePayrollSettingsUseCase = new UpdatePayrollSettingsUseCase(
  updatePayrollSettingsRepository,
  getPayrollSettingsRepository,
)

// Public API functions for route handlers

/**
 * Get payroll settings by userId
 */
export async function getPayrollSettingsWithPrisma(
  userId: string,
): Promise<PayrollSettingsResponse> {
  return getPayrollSettingsUseCase.execute(userId)
}

/**
 * Create payroll settings for a user
 */
export async function createPayrollSettingsWithPrisma(
  input: unknown,
): Promise<PayrollSettingsResponse> {
  return createPayrollSettingsUseCase.execute(input)
}

/**
 * Update payroll settings by userId
 */
export async function updatePayrollSettingsWithPrisma(
  userId: string,
  input: unknown,
): Promise<PayrollSettingsResponse> {
  return updatePayrollSettingsUseCase.execute(userId, input)
}