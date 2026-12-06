import {
  assertValidCreateQuotationInput,
  assertValidQuotationStatus,
  CreateQuotationInput,
  isQuotationDomainError,
  QuotationDomainError,
  QuotationStatus,
  UpdateQuotationInput,
  assertQuotationCanBeDeleted,
  isQuotationConverted,
} from "../../domain/quotation"
import type {
  CreateQuotationRepository,
  QuotationQueryRepository,
  ListQuotationsFilters,
  QuotationResponse,
} from "../ports/quotation-repository"

export class CreateQuotationUseCase {
  constructor(private readonly repository: CreateQuotationRepository) {}

  async execute(input: unknown): Promise<QuotationResponse> {
    try {
      assertValidCreateQuotationInput(input)
    } catch (error) {
      if (isQuotationDomainError(error)) {
        throw error
      }
      throw new QuotationDomainError(
        "INVALID_INPUT",
        error instanceof Error ? error.message : "Datos inválidos",
      )
    }

    return this.repository.create(input as CreateQuotationInput)
  }
}

export class ListQuotationsUseCase {
  constructor(private readonly repository: QuotationQueryRepository) {}

  async execute(filters: ListQuotationsFilters): Promise<QuotationResponse[]> {
    return this.repository.list(filters)
  }
}

export class GetQuotationUseCase {
  constructor(private readonly repository: QuotationQueryRepository) {}

  async execute(id: string): Promise<QuotationResponse | null> {
    return this.repository.getById(id)
  }
}

export class UpdateQuotationUseCase {
  constructor(
    private readonly repository: {
      update: (id: string, input: UpdateQuotationInput) => Promise<QuotationResponse>
    },
  ) {}

  async execute(id: string, input: unknown): Promise<QuotationResponse> {
    try {
      assertValidCreateQuotationInput(input)
    } catch (error) {
      if (isQuotationDomainError(error)) {
        throw error
      }
      throw new QuotationDomainError(
        "INVALID_INPUT",
        error instanceof Error ? error.message : "Datos inválidos",
      )
    }

    return this.repository.update(id, input as UpdateQuotationInput)
  }
}

export class DeleteQuotationUseCase {
  constructor(
    private readonly repository: {
      delete: (id: string) => Promise<{ success: boolean }>
      getById?: (id: string) => Promise<{ convertedToSaleId: string | null } | null>
    },
  ) {}

  async execute(id: string): Promise<{ success: boolean }> {
    if (this.repository.getById) {
      const quotation = await this.repository.getById(id)
      if (quotation && isQuotationConverted(quotation)) {
        throw new QuotationDomainError(
          "ALREADY_CONVERTED",
          "No se puede eliminar una cotización que ya fue convertida a venta",
        )
      }
    }

    return this.repository.delete(id)
  }
}

export class UpdateQuotationStatusUseCase {
  constructor(
    private readonly repository: {
      updateStatus: (id: string, status: QuotationStatus) => Promise<QuotationResponse>
    },
  ) {}

  async execute(id: string, status: string): Promise<QuotationResponse> {
    if (!assertValidQuotationStatus(status)) {
      throw new QuotationDomainError(
        "INVALID_STATUS",
        "El status debe ser uno de: activa, vencida, convertida",
      )
    }

    return this.repository.updateStatus(id, status)
  }
}
