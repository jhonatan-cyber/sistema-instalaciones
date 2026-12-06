import {
  assertValidClientInput,
  ClientInput,
  isClientDomainError,
  ClientValidationError,
  ClientNotFoundError,
  ClientHasAssociationsError,
} from "../../domain/client"
import { ClientSchema } from "../validations/client"
import type {
  ListClientRepository,
  GetClientRepository,
  CreateClientRepository,
  UpdateClientRepository,
  ToggleClientRepository,
  DeleteClientRepository,
  GetClientWithRelationsRepository,
  ClientResponse,
} from "../ports/client-repository"

export class ListClientsUseCase {
  constructor(private readonly repository: ListClientRepository) {}
  async execute(search?: string): Promise<ClientResponse[]> {
    return this.repository.list(search)
  }
}

export class GetClientUseCase {
  constructor(private readonly repository: GetClientRepository) {}
  async execute(id: string): Promise<ClientResponse> {
    const client = await this.repository.getById(id)
    if (!client) throw new ClientNotFoundError()
    return client
  }
}

export class CreateClientUseCase {
  constructor(private readonly repository: CreateClientRepository) {}
  async execute(input: unknown): Promise<ClientResponse> {
    try {
      assertValidClientInput(input)
    } catch (error) {
      if (isClientDomainError(error)) throw error
      throw new ClientValidationError("INVALID_INPUT", "Datos inválidos")
    }
    return this.repository.create(input as ClientInput)
  }
}

export class UpdateClientUseCase {
  constructor(private readonly repository: UpdateClientRepository) {}
  async execute(id: string, input: unknown): Promise<ClientResponse> {
    try {
      if (!id) throw new ClientValidationError("INVALID_ID", "ID requerido")
      const validatedInput = ClientSchema.partial().parse(input)
      return this.repository.update(id, validatedInput as Partial<ClientInput>)
    } catch (error) {
      if (isClientDomainError(error)) throw error
      throw new ClientValidationError("UPDATE_ERROR", "Error al actualizar cliente")
    }
  }
}

export class ToggleClientUseCase {
  constructor(private readonly repository: ToggleClientRepository) {}
  async execute(id: string, active: boolean): Promise<ClientResponse> {
    if (!id) throw new ClientValidationError("INVALID_ID", "ID requerido")
    return this.repository.toggle(id, active)
  }
}

export class DeleteClientUseCase {
  constructor(
    private readonly repository: DeleteClientRepository,
    private readonly getWithRelations: GetClientWithRelationsRepository,
  ) {}
  async execute(id: string): Promise<void> {
    if (!id) throw new ClientValidationError("INVALID_ID", "ID requerido")
    const client = await this.getWithRelations.getByIdWithRelations(id)
    if (!client) throw new ClientNotFoundError()
    if (client.sales.length > 0 || client.quotations.length > 0) {
      throw new ClientHasAssociationsError()
    }
    return this.repository.delete(id)
  }
}