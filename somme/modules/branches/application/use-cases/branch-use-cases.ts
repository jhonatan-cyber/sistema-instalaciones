// Use cases for Branch module

import {
  assertValidBranchInput,
  assertValidBranchId,
  BranchInput,
  BranchNotFoundError,
  isBranchValidationError,
  BranchValidationError,
  isBranchNotFoundError,
} from "../../domain/branch"
import type {
  ListBranchRepository,
  GetBranchRepository,
  CreateBranchRepository,
  UpdateBranchRepository,
  ToggleBranchRepository,
  DeleteBranchRepository,
  BranchResponse,
} from "../ports/branch-repository"

export class ListBranchesUseCase {
  constructor(private readonly repository: ListBranchRepository) {}

  async execute(params: { search?: string; type?: string }): Promise<{ data: BranchResponse[]; count: number }> {
    return this.repository.list(params)
  }
}

export class GetBranchUseCase {
  constructor(private readonly repository: GetBranchRepository) {}

  async execute(id: string): Promise<BranchResponse> {
    assertValidBranchId(id)
    const branch = await this.repository.getById(id)
    if (!branch) {
      throw new BranchNotFoundError(id)
    }
    return branch
  }
}

export class CreateBranchUseCase {
  constructor(private readonly repository: CreateBranchRepository) {}

  async execute(input: unknown): Promise<BranchResponse> {
    try {
      assertValidBranchInput(input)
    } catch (error) {
      if (isBranchValidationError(error)) {
        throw error
      }
      throw new BranchValidationError(
        "VALIDATION_ERROR",
        error instanceof Error ? error.message : "Datos inválidos",
      )
    }

    return this.repository.create(input as BranchInput)
  }
}

export class UpdateBranchUseCase {
  constructor(private readonly repository: UpdateBranchRepository) {}

  async execute(id: string, input: unknown): Promise<BranchResponse> {
    assertValidBranchId(id)

    try {
      assertValidBranchInput(input)
    } catch (error) {
      if (isBranchValidationError(error)) {
        throw error
      }
      throw new BranchValidationError(
        "VALIDATION_ERROR",
        error instanceof Error ? error.message : "Datos inválidos",
      )
    }

    // Check that branch exists first
    const existing = await this.repository.getById(id)
    if (!existing) {
      throw new BranchNotFoundError(id)
    }

    return this.repository.update(id, input as Partial<BranchInput>)
  }
}

export class ToggleBranchActiveUseCase {
  constructor(private readonly repository: ToggleBranchRepository) {}

  async execute(id: string, active: boolean): Promise<BranchResponse> {
    assertValidBranchId(id)

    // Check that branch exists
    const existing = await this.repository.getById(id)
    if (!existing) {
      throw new BranchNotFoundError(id)
    }

    return this.repository.toggleActive(id, active)
  }
}

export class DeleteBranchUseCase {
  constructor(private readonly repository: DeleteBranchRepository) {}

  async execute(id: string): Promise<void> {
    assertValidBranchId(id)

    // Check that branch exists
    const existing = await this.repository.getById(id)
    if (!existing) {
      throw new BranchNotFoundError(id)
    }

    return this.repository.delete(id)
  }
}