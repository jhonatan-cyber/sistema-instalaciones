import type {
  InstallationKitResponse,
  InstallationKitListResponse,
  InstallationKitListParams,
  InstallationKitInput,
} from "../../application/ports/installation-kit-repository"
import {
  ListInstallationKitsUseCase,
  GetInstallationKitUseCase,
  CreateInstallationKitUseCase,
  UpdateInstallationKitUseCase,
  DeleteInstallationKitUseCase,
  ToggleInstallationKitStatusUseCase,
  CanDeleteInstallationKitUseCase,
} from "../../application/use-cases/installation-kit-use-cases"
import {
  PrismaListInstallationKitRepository,
  PrismaGetInstallationKitRepository,
  PrismaCreateInstallationKitRepository,
  PrismaUpdateInstallationKitRepository,
  PrismaDeleteInstallationKitRepository,
  PrismaToggleInstallationKitStatusRepository,
  PrismaCountInstallationKitUsageRepository,
} from "../../infrastructure/prisma/prisma-installation-kit-repository"

// Instantiate repositories
const listRepository = new PrismaListInstallationKitRepository()
const getRepository = new PrismaGetInstallationKitRepository()
const createRepository = new PrismaCreateInstallationKitRepository()
const updateRepository = new PrismaUpdateInstallationKitRepository()
const deleteRepository = new PrismaDeleteInstallationKitRepository()
const toggleRepository = new PrismaToggleInstallationKitStatusRepository()
const countUsageRepository = new PrismaCountInstallationKitUsageRepository()

// Instantiate use cases
const listUseCase = new ListInstallationKitsUseCase(listRepository)
const getUseCase = new GetInstallationKitUseCase(getRepository)
const createUseCase = new CreateInstallationKitUseCase(createRepository)
const updateUseCase = new UpdateInstallationKitUseCase(updateRepository)
const deleteUseCase = new DeleteInstallationKitUseCase(deleteRepository)
const toggleUseCase = new ToggleInstallationKitStatusUseCase(getRepository, toggleRepository)
const canDeleteUseCase = new CanDeleteInstallationKitUseCase(countUsageRepository)

// Public API functions for route handlers

/**
 * List installation kits with pagination and filters
 */
export async function listInstallationKitsWithPrisma(
  params: InstallationKitListParams
): Promise<InstallationKitListResponse> {
  return listUseCase.execute(params)
}

/**
 * Get a single installation kit by ID
 */
export async function getInstallationKitWithPrisma(
  id: string
): Promise<InstallationKitResponse | null> {
  return getUseCase.execute(id)
}

/**
 * Create a new installation kit
 */
export async function createInstallationKitWithPrisma(
  input: unknown
): Promise<InstallationKitResponse> {
  return createUseCase.execute(input)
}

/**
 * Update an existing installation kit
 */
export async function updateInstallationKitWithPrisma(
  id: string,
  input: unknown
): Promise<InstallationKitResponse> {
  return updateUseCase.execute(id, input)
}

/**
 * Delete an installation kit
 */
export async function deleteInstallationKitWithPrisma(id: string): Promise<void> {
  // Check if kit has installations associated
  const { canDelete, usageCount } = await canDeleteUseCase.execute(id)
  if (!canDelete) {
    const error = new Error(
      "No se puede eliminar el kit porque tiene instalaciones asociadas"
    )
    throw error
  }
  return deleteUseCase.execute(id)
}

/**
 * Toggle installation kit status
 */
export async function toggleInstallationKitStatusWithPrisma(
  id: string
): Promise<InstallationKitResponse> {
  return toggleUseCase.execute(id)
}

/**
 * Check if an installation kit can be deleted
 */
export async function canDeleteInstallationKitWithPrisma(
  id: string
): Promise<{ canDelete: boolean; usageCount: number }> {
  return canDeleteUseCase.execute(id)
}