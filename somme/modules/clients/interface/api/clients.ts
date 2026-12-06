import type { ClientResponse } from "../../application/ports/client-repository"
import {
  ListClientsUseCase,
  GetClientUseCase,
  CreateClientUseCase,
  UpdateClientUseCase,
  ToggleClientUseCase,
  DeleteClientUseCase,
} from "../../application/use-cases/client-use-cases"
import {
  PrismaListClientRepository,
  PrismaGetClientRepository,
  PrismaCreateClientRepository,
  PrismaUpdateClientRepository,
  PrismaToggleClientRepository,
  PrismaDeleteClientRepository,
  PrismaGetClientWithRelationsRepository,
} from "../../infrastructure/prisma/prisma-client-repository"

const listUseCase = new ListClientsUseCase(new PrismaListClientRepository())
const getUseCase = new GetClientUseCase(new PrismaGetClientRepository())
const createUseCase = new CreateClientUseCase(new PrismaCreateClientRepository())
const updateUseCase = new UpdateClientUseCase(new PrismaUpdateClientRepository())
const toggleUseCase = new ToggleClientUseCase(new PrismaToggleClientRepository())
const deleteUseCase = new DeleteClientUseCase(
  new PrismaDeleteClientRepository(),
  new PrismaGetClientWithRelationsRepository(),
)

export async function listClientsWithPrisma(search?: string): Promise<ClientResponse[]> {
  return listUseCase.execute(search)
}

export async function getClientWithPrisma(id: string): Promise<ClientResponse | null> {
  return getUseCase.execute(id)
}

export async function createClientWithPrisma(input: unknown): Promise<ClientResponse> {
  return createUseCase.execute(input)
}

export async function updateClientWithPrisma(id: string, input: unknown): Promise<ClientResponse> {
  return updateUseCase.execute(id, input)
}

export async function toggleClientWithPrisma(id: string, active: boolean): Promise<ClientResponse> {
  return toggleUseCase.execute(id, active)
}

export async function deleteClientWithPrisma(id: string): Promise<void> {
  return deleteUseCase.execute(id)
}