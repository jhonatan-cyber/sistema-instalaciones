import {
  ListInstallationsUseCase,
  GetInstallationUseCase,
  GetInstallationVehicleProductsUseCase,
  UpdateInstallationUseCase,
  DeleteInstallationUseCase,
  CreateInstallationUseCase,
} from "../../application/use-cases/installation-use-cases"
import {
  PrismaInstallationQueryRepository,
  PrismaInstallationVehicleProductsRepository,
  PrismaGetInstallationRepository,
  PrismaUpdateInstallationRepository,
  PrismaDeleteInstallationRepository,
  PrismaCreateInstallationRepository,
} from "../../infrastructure/prisma/prisma-installation-repository"
import type {
  CreateInstallationInput,
  InstallationAccessContext,
  ListInstallationsFilters,
  UpdateInstallationInput,
} from "../../domain/installation"
import {
  assertValidCreateInstallationInput,
  parseListInstallationStatus,
  parseUpdateInstallationInput,
} from "../../domain/installation"

const queryRepository = new PrismaInstallationQueryRepository()
const vehicleProductsRepository = new PrismaInstallationVehicleProductsRepository()
const getRepository = new PrismaGetInstallationRepository()
const updateRepository = new PrismaUpdateInstallationRepository()
const deleteRepository = new PrismaDeleteInstallationRepository()
const createRepository = new PrismaCreateInstallationRepository()

const listInstallationsUseCase = new ListInstallationsUseCase(queryRepository)
const getInstallationVehicleProductsUseCase = new GetInstallationVehicleProductsUseCase(
  vehicleProductsRepository,
)
const getInstallationUseCase = new GetInstallationUseCase(getRepository)
const updateInstallationUseCase = new UpdateInstallationUseCase(updateRepository)
const deleteInstallationUseCase = new DeleteInstallationUseCase(deleteRepository)
const createInstallationUseCase = new CreateInstallationUseCase(createRepository)

export async function listInstallationsWithPrisma(filters: ListInstallationsFilters) {
  return listInstallationsUseCase.execute(filters)
}

export async function getInstallationWithPrisma(
  id: string,
  filters: { userId: string; isAdmin: boolean },
) {
  return getInstallationUseCase.execute(id, filters)
}

export async function updateInstallationWithPrisma(
  id: string,
  input: UpdateInstallationInput,
  userId: string,
) {
  return updateInstallationUseCase.execute(id, input, userId)
}

export async function deleteInstallationWithPrisma(id: string) {
  return deleteInstallationUseCase.execute(id)
}

export async function createInstallationWithPrisma(input: CreateInstallationInput, userId: string) {
  return createInstallationUseCase.execute(input, userId)
}

export function buildInstallationListFilters(
  input: {
    status?: string | null
    installerId?: string | null
  },
  context: InstallationAccessContext,
): ListInstallationsFilters {
  return {
    status: parseListInstallationStatus(input.status),
    installerId: input.installerId || undefined,
    ...context,
  }
}

export async function createInstallationFromUnknownWithPrisma(input: unknown, userId: string) {
  assertValidCreateInstallationInput(input)
  return createInstallationUseCase.execute(input, userId)
}

export async function updateInstallationFromUnknownWithPrisma(
  id: string,
  input: unknown,
  userId: string,
) {
  const parsedInput = parseUpdateInstallationInput(input)
  return updateInstallationUseCase.execute(id, parsedInput, userId)
}

export async function listInstallationVehicleProductsWithPrisma(
  id: string,
  context: InstallationAccessContext,
) {
  return getInstallationVehicleProductsUseCase.execute(id, context)
}
