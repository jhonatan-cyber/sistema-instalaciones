import {
  BrandInput,
  assertValidBrandInput,
  isBrandDomainError,
  BrandValidationError,
  BrandNotFoundError,
  BrandDuplicateError,
} from "../../domain/brand"
import type {
  ListBrandRepository,
  GetBrandRepository,
  CreateBrandRepository,
  UpdateBrandRepository,
  DeleteBrandRepository,
  ToggleBrandRepository,
  BrandResponse,
} from "../ports/brand-repository"

function transformBrand(brand: {
  id: string
  name: string
  logo: string | null
  active: boolean
  createdAt: Date
  updatedAt: Date
  _count: { products: number }
}): BrandResponse {
  return {
    ...brand,
    createdAt: brand.createdAt.toISOString(),
    updatedAt: brand.updatedAt?.toISOString(),
  }
}

export class ListBrandsUseCase {
  constructor(private readonly repository: ListBrandRepository) {}

  async execute(active?: boolean, search?: string): Promise<BrandResponse[]> {
    return this.repository.list(active, search)
  }
}

export class GetBrandUseCase {
  constructor(private readonly repository: GetBrandRepository) {}

  async execute(id: string): Promise<BrandResponse> {
    const brand = await this.repository.getById(id)
    if (!brand) {
      throw new BrandNotFoundError()
    }
    return brand
  }
}

export class CreateBrandUseCase {
  constructor(private readonly repository: CreateBrandRepository) {}

  async execute(input: unknown): Promise<BrandResponse> {
    try {
      assertValidBrandInput(input)
    } catch (error) {
      if (isBrandDomainError(error)) {
        throw error
      }
      throw new BrandValidationError(
        "INVALID_INPUT",
        error instanceof Error ? error.message : "Datos inválidos",
      )
    }

    const brand = await this.repository.create(input as BrandInput)
    return brand
  }
}

export class UpdateBrandUseCase {
  constructor(private readonly repository: UpdateBrandRepository) {}

  async execute(id: string, input: unknown): Promise<BrandResponse> {
    try {
      if (!id) {
        throw new BrandValidationError("INVALID_ID", "ID requerido")
      }
      return this.repository.update(id, input as Partial<BrandInput>)
    } catch (error) {
      if (isBrandDomainError(error)) {
        throw error
      }
      throw new BrandValidationError(
        "UPDATE_ERROR",
        error instanceof Error ? error.message : "Error al actualizar marca",
      )
    }
  }
}

export class DeleteBrandUseCase {
  constructor(private readonly repository: DeleteBrandRepository) {}

  async execute(id: string): Promise<void> {
    if (!id) {
      throw new BrandValidationError("INVALID_ID", "ID requerido")
    }
    return this.repository.delete(id)
  }
}

export class ToggleBrandUseCase {
  constructor(private readonly repository: ToggleBrandRepository) {}

  async execute(id: string, active: boolean): Promise<BrandResponse> {
    if (!id) {
      throw new BrandValidationError("INVALID_ID", "ID requerido")
    }
    return this.repository.toggle(id, active)
  }
}