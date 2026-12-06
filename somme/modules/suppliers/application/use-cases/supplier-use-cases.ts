// Use cases for Supplier module

import {
  assertValidSupplierInput,
  assertValidSupplierId,
  SupplierInput,
  SupplierNotFoundError,
  isSupplierValidationError,
  SupplierValidationError,
  isSupplierNotFoundError,
} from "../../domain/supplier"
import type {
  ListSupplierRepository,
  GetSupplierRepository,
  CreateSupplierRepository,
  UpdateSupplierRepository,
  ToggleSupplierRepository,
  DeleteSupplierRepository,
  SupplierResponse,
} from "../ports/supplier-repository"

export class ListSuppliersUseCase {
  constructor(private readonly repository: ListSupplierRepository) {}

  async execute(params: { search?: string }): Promise<SupplierResponse[]> {
    return this.repository.list(params)
  }
}

export class GetSupplierUseCase {
  constructor(private readonly repository: GetSupplierRepository) {}

  async execute(id: string): Promise<SupplierResponse> {
    assertValidSupplierId(id)
    const supplier = await this.repository.getById(id)
    if (!supplier) {
      throw new SupplierNotFoundError(id)
    }
    return supplier
  }
}

export class CreateSupplierUseCase {
  constructor(private readonly repository: CreateSupplierRepository) {}

  async execute(input: unknown): Promise<SupplierResponse> {
    try {
      assertValidSupplierInput(input)
    } catch (error) {
      if (isSupplierValidationError(error)) {
        throw error
      }
      throw new SupplierValidationError(
        "VALIDATION_ERROR",
        error instanceof Error ? error.message : "Datos inválidos",
      )
    }

    return this.repository.create(input as SupplierInput)
  }
}

export class UpdateSupplierUseCase {
  constructor(private readonly repository: UpdateSupplierRepository) {}

  async execute(id: string, input: unknown): Promise<SupplierResponse> {
    assertValidSupplierId(id)

    try {
      assertValidSupplierInput(input)
    } catch (error) {
      if (isSupplierValidationError(error)) {
        throw error
      }
      throw new SupplierValidationError(
        "VALIDATION_ERROR",
        error instanceof Error ? error.message : "Datos inválidos",
      )
    }

    // Check that supplier exists
    const existingSupplier = await this.repository.update(id, {})
    if (!existingSupplier) {
      throw new SupplierNotFoundError(id)
    }

    return this.repository.update(id, input as Partial<SupplierInput>)
  }
}

export class ToggleSupplierActiveUseCase {
  constructor(private readonly repository: ToggleSupplierRepository) {}

  async execute(id: string, active: boolean): Promise<SupplierResponse> {
    assertValidSupplierId(id)
    return this.repository.toggleActive(id, active)
  }
}

export class DeleteSupplierUseCase {
  constructor(private readonly repository: DeleteSupplierRepository) {}

  async execute(id: string): Promise<void> {
    assertValidSupplierId(id)

    // Check dependencies first
    const deps = await this.repository.checkDependencies(id)

    if (deps.hasProducts || deps.hasPurchases) {
      throw new SupplierValidationError(
        "HAS_DEPENDENCIES",
        "No se puede eliminar el proveedor porque tiene productos o compras asociadas",
      )
    }

    return this.repository.delete(id)
  }
}