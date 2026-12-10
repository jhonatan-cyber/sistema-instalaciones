import {
  assertValidProductVehicleInput,
  assertValidProductVehicleUpdateInput,
  ProductVehicleInput,
  ProductVehicleUpdateInput,
  isProductVehicleDomainError,
  ProductVehicleDomainError,
} from "../../domain/product-vehicle"
import type {
  ListProductVehicleRepository,
  GetProductVehicleRepository,
  CreateProductVehicleRepository,
  UpdateProductVehicleRepository,
  DeleteProductVehicleRepository,
  ProductVehicleResponse,
  ProductVehicleListResponse,
} from "../ports/product-vehicle-repository"

export class ListProductVehiclesUseCase {
  constructor(private readonly repository: ListProductVehicleRepository) {}

  async execute(params: {
    vehicleId?: string
    page?: number
    limit?: number
  }): Promise<ProductVehicleListResponse> {
    return this.repository.list(params)
  }
}

export class GetProductVehicleUseCase {
  constructor(private readonly repository: GetProductVehicleRepository) {}

  async execute(id: string): Promise<ProductVehicleResponse | null> {
    return this.repository.getById(id)
  }
}

export class CreateProductVehicleUseCase {
  constructor(private readonly repository: CreateProductVehicleRepository) {}

  async execute(input: unknown): Promise<ProductVehicleResponse> {
    try {
      assertValidProductVehicleInput(input)
    } catch (error) {
      if (isProductVehicleDomainError(error)) {
        throw error
      }
      throw new ProductVehicleDomainError(
        "INVALID_INPUT",
        error instanceof Error ? error.message : "Datos inválidos",
      )
    }

    return this.repository.create(input as ProductVehicleInput)
  }
}

export class UpdateProductVehicleUseCase {
  constructor(private readonly repository: UpdateProductVehicleRepository) {}

  async execute(
    id: string,
    input: unknown,
  ): Promise<ProductVehicleResponse> {
    try {
      assertValidProductVehicleUpdateInput(input)
    } catch (error) {
      if (isProductVehicleDomainError(error)) {
        throw error
      }
      throw new ProductVehicleDomainError(
        "INVALID_INPUT",
        error instanceof Error ? error.message : "Datos inválidos",
      )
    }

    return this.repository.update(id, input as ProductVehicleUpdateInput)
  }
}

export class DeleteProductVehicleUseCase {
  constructor(private readonly repository: DeleteProductVehicleRepository) {}

  async execute(id: string): Promise<{ ok: boolean }> {
    return this.repository.delete(id)
  }
}

export interface WithdrawProductVehicleInput {
  vehicleId: string
  productId: string
  quantity: number
  reason?: string
  installationId?: string
  userId: string
}

export class WithdrawProductVehicleUseCase {
  constructor(
    private readonly withdrawRepository: WithdrawProductVehicleRepository,
  ) {}

  async execute(input: WithdrawProductVehicleInput): Promise<ProductVehicleResponse> {
    if (!input.quantity || input.quantity <= 0) {
      throw new ProductVehicleDomainError(
        "INVALID_QUANTITY",
        "La cantidad a retirar debe ser mayor a 0",
      )
    }

    return this.withdrawRepository.withdraw(input)
  }
}

export type WithdrawProductVehicleRepository = {
  withdraw(input: WithdrawProductVehicleInput): Promise<ProductVehicleResponse>
}