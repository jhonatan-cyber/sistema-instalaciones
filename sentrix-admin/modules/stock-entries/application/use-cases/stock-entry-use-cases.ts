import {
  assertValidStockEntryInput,
  CreateStockEntryInput,
  isStockEntryDomainError,
  StockEntryDomainError,
} from "../../domain/stock-entry"
import type {
  StockEntryQueryRepository,
  StockEntryCreateRepository,
  StockEntryByIdRepository,
  StockEntryListResponse,
  StockEntryResponse,
} from "../ports/stock-entry-repository"

export class ListStockEntriesUseCase {
  constructor(private readonly repository: StockEntryQueryRepository) {}

  async execute(params: { page?: number; limit?: number }): Promise<StockEntryListResponse> {
    return this.repository.list(params)
  }
}

export class GetStockEntryByIdUseCase {
  constructor(private readonly repository: StockEntryByIdRepository) {}

  async execute(id: string): Promise<StockEntryResponse | null> {
    return this.repository.getById(id)
  }
}

export class CreateStockEntryUseCase {
  constructor(private readonly repository: StockEntryCreateRepository) {}

  async execute(input: unknown): Promise<StockEntryResponse> {
    try {
      assertValidStockEntryInput(input)
    } catch (error) {
      if (isStockEntryDomainError(error)) {
        throw error
      }
      throw new StockEntryDomainError(
        "INVALID_INPUT",
        error instanceof Error ? error.message : "Datos inválidos",
      )
    }

    return this.repository.create(input as CreateStockEntryInput)
  }
}