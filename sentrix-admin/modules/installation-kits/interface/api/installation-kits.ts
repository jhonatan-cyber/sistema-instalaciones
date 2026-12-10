import type {
  InstallationKitResponse,
  InstallationKitListResponse,
  InstallationKitListParams,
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


const listRepository = new PrismaListInstallationKitRepository()
const getRepository = new PrismaGetInstallationKitRepository()
const createRepository = new PrismaCreateInstallationKitRepository()
const updateRepository = new PrismaUpdateInstallationKitRepository()
const deleteRepository = new PrismaDeleteInstallationKitRepository()
const toggleRepository = new PrismaToggleInstallationKitStatusRepository()
const countUsageRepository = new PrismaCountInstallationKitUsageRepository()


const listUseCase = new ListInstallationKitsUseCase(listRepository)
const getUseCase = new GetInstallationKitUseCase(getRepository)
const createUseCase = new CreateInstallationKitUseCase(createRepository)
const updateUseCase = new UpdateInstallationKitUseCase(updateRepository)
const deleteUseCase = new DeleteInstallationKitUseCase(deleteRepository)
const toggleUseCase = new ToggleInstallationKitStatusUseCase(getRepository, toggleRepository)
const canDeleteUseCase = new CanDeleteInstallationKitUseCase(countUsageRepository)






export async function listInstallationKitsWithPrisma(
  params: InstallationKitListParams
): Promise<InstallationKitListResponse> {
  return listUseCase.execute(params)
}




export async function getInstallationKitWithPrisma(
  id: string
): Promise<InstallationKitResponse | null> {
  return getUseCase.execute(id)
}




export async function createInstallationKitWithPrisma(
  input: unknown
): Promise<InstallationKitResponse> {
  return createUseCase.execute(input)
}




export async function updateInstallationKitWithPrisma(
  id: string,
  input: unknown
): Promise<InstallationKitResponse> {
  return updateUseCase.execute(id, input)
}




export async function deleteInstallationKitWithPrisma(id: string): Promise<void> {

  const { canDelete } = await canDeleteUseCase.execute(id)
  if (!canDelete) {
    const error = new Error(
      "No se puede eliminar el kit porque tiene instalaciones asociadas"
    )
    throw error
  }
  return deleteUseCase.execute(id)
}




export async function toggleInstallationKitStatusWithPrisma(
  id: string
): Promise<InstallationKitResponse> {
  return toggleUseCase.execute(id)
}




export async function canDeleteInstallationKitWithPrisma(
  id: string
): Promise<{ canDelete: boolean; usageCount: number }> {
  return canDeleteUseCase.execute(id)
}