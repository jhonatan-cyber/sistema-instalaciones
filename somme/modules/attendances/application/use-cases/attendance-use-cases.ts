import {
  assertValidAttendanceInput,
  assertValidAttendanceListParams,
  assertValidAttendanceUpdateInput,
  isAttendanceDomainError,
  AttendanceValidationError,
  AttendanceNotFoundError,
  AttendanceAlreadyExistsError,
  AttendanceInput,
  AttendanceListParams,
  AttendanceUpdateInput,
} from "../../domain/attendance"
import type {
  ListAttendanceRepository,
  GetAttendanceRepository,
  CreateAttendanceRepository,
  UpdateAttendanceRepository,
  DeleteAttendanceRepository,
  CheckExistingAttendanceRepository,
  AttendanceResponse,
  CheckInRepository,
  CheckOutRepository,
  AttendanceSummaryInput,
  AttendanceSummaryResponse,
  GetAttendanceSummaryRepository,
} from "../ports/attendance-repository"

function isValidAttendanceDate(value: string) {
  const parsed = new Date(`${value}T00:00:00.000Z`)
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value
}

export class ListAttendancesUseCase {
  constructor(private readonly repository: ListAttendanceRepository) {}
  async execute(
    params: AttendanceListParams,
    currentUserId: string,
    isAdmin: boolean
  ): Promise<AttendanceResponse[]> {
    return this.repository.list(params, currentUserId, isAdmin)
  }
}

export class GetAttendanceUseCase {
  constructor(private readonly repository: GetAttendanceRepository) {}
  async execute(id: string): Promise<AttendanceResponse> {
    const attendance = await this.repository.getById(id)
    if (!attendance) throw new AttendanceNotFoundError()
    return attendance
  }
}

export class CreateAttendanceUseCase {
  constructor(
    private readonly createRepository: CreateAttendanceRepository,
    private readonly checkExistingRepository: CheckExistingAttendanceRepository
  ) {}
  async execute(input: unknown): Promise<AttendanceResponse> {
    try {
      assertValidAttendanceInput(input)
    } catch (error) {
      if (isAttendanceDomainError(error)) throw error
      throw new AttendanceValidationError("INVALID_INPUT", "Datos inválidos")
    }

    const validatedInput = input as AttendanceInput

    // Check if attendance already exists for this user and date
    const date = validatedInput.date || new Date().toISOString().split("T")[0]
    const exists = await this.checkExistingRepository.checkExisting(validatedInput.userId, date)
    if (exists) {
      throw new AttendanceAlreadyExistsError()
    }

    return this.createRepository.create(validatedInput)
  }
}

export class UpdateAttendanceUseCase {
  constructor(private readonly repository: UpdateAttendanceRepository) {}
  async execute(id: string, input: unknown): Promise<AttendanceResponse> {
    try {
      assertValidAttendanceUpdateInput(input)
    } catch (error) {
      if (isAttendanceDomainError(error)) throw error
      throw new AttendanceValidationError("INVALID_INPUT", "Datos inválidos")
    }

    return this.repository.update(id, input as AttendanceUpdateInput)
  }
}

export class DeleteAttendanceUseCase {
  constructor(private readonly repository: DeleteAttendanceRepository) {}
  async execute(id: string): Promise<void> {
    return this.repository.delete(id)
  }
}

export class CheckInAttendanceUseCase {
  constructor(private readonly repository: CheckInRepository) {}

  async execute(input: unknown): Promise<AttendanceResponse> {
    if (!input || typeof input !== "object") {
      throw new AttendanceValidationError("INVALID_INPUT", "Datos inválidos")
    }

    const data = input as {
      userId?: unknown
      location?: unknown
      date?: unknown
      occurredAt?: unknown
    }
    if (!data.userId || typeof data.userId !== "string") {
      throw new AttendanceValidationError("INVALID_USER_ID", "userId is required")
    }
    if (data.date !== undefined && (typeof data.date !== "string" || !isValidAttendanceDate(data.date))) {
      throw new AttendanceValidationError("INVALID_DATE", "date must use YYYY-MM-DD format")
    }
    if (
      data.occurredAt !== undefined &&
      (typeof data.occurredAt !== "string" || Number.isNaN(Date.parse(data.occurredAt)))
    ) {
      throw new AttendanceValidationError("INVALID_OCCURRED_AT", "occurredAt must be a valid datetime")
    }

    return this.repository.checkIn({
      userId: data.userId,
      location: typeof data.location === "string" ? data.location : null,
      date: data.date as string | undefined,
      occurredAt: data.occurredAt as string | undefined,
    })
  }
}

export class CheckOutAttendanceUseCase {
  constructor(private readonly repository: CheckOutRepository) {}

  async execute(input: unknown): Promise<AttendanceResponse> {
    if (!input || typeof input !== "object") {
      throw new AttendanceValidationError("INVALID_INPUT", "Datos inválidos")
    }

    const data = input as { userId?: unknown; date?: unknown; occurredAt?: unknown }
    if (!data.userId || typeof data.userId !== "string") {
      throw new AttendanceValidationError("INVALID_USER_ID", "userId is required")
    }
    if (data.date !== undefined && (typeof data.date !== "string" || !isValidAttendanceDate(data.date))) {
      throw new AttendanceValidationError("INVALID_DATE", "date must use YYYY-MM-DD format")
    }
    if (
      data.occurredAt !== undefined &&
      (typeof data.occurredAt !== "string" || Number.isNaN(Date.parse(data.occurredAt)))
    ) {
      throw new AttendanceValidationError("INVALID_OCCURRED_AT", "occurredAt must be a valid datetime")
    }

    return this.repository.checkOut({
      userId: data.userId,
      date: data.date as string | undefined,
      occurredAt: data.occurredAt as string | undefined,
    })
  }
}

export class GetAttendanceSummaryUseCase {
  constructor(private readonly repository: GetAttendanceSummaryRepository) {}

  async execute(input: AttendanceSummaryInput): Promise<AttendanceSummaryResponse> {
    return this.repository.getSummary(input)
  }
}
