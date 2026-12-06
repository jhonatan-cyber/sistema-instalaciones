import {
  assertValidPayrollInput,
  assertValidPayrollPaymentInput,
  assertValidPayrollUpdateInput,
  PayrollInput,
  PayrollPaymentInput,
  PayrollUpdateInput,
  calculatePayrollTotals,
  isPayrollDomainError,
  PayrollValidationError,
  PayrollNotFoundError,
} from "../../domain/payroll"
import type {
  ListPayrollRepository,
  GetPayrollRepository,
  CreatePayrollRepository,
  UpdatePayrollRepository,
  DeletePayrollRepository,
  PayrollListFilters,
  PayrollResponse,
  GetPayrollPaymentRepository,
  MarkPayrollAsPaidRepository,
  PayrollPaymentInfoResponse,
  PayrollExportFilters,
  PayrollReportFilters,
  PayrollReportResponse,
  ExportPayrollsRepository,
  ReportPayrollsRepository,
} from "../ports/payroll-repository"
import type {
  PayrollCalculationInput,
  PayrollGenerateInput,
  PayrollCalculation,
  PayrollGenerateResult,
} from "../../domain/calculation"

export interface PayrollCalculatorService {
  calculate(input: PayrollCalculationInput): Promise<PayrollCalculation>
}

export interface PayrollAttendanceCalculatorService {
  calculate(input: PayrollCalculationInput): Promise<PayrollCalculation>
}

export interface PayrollGeneratorService {
  generate(input: PayrollGenerateInput): Promise<PayrollGenerateResult[]>
}

export class ListPayrollsUseCase {
  constructor(private readonly repository: ListPayrollRepository) {}
  async execute(filters?: PayrollListFilters): Promise<PayrollResponse[]> {
    return this.repository.list(filters)
  }
}

export class GetPayrollUseCase {
  constructor(private readonly repository: GetPayrollRepository) {}
  async execute(id: string): Promise<PayrollResponse> {
    const payroll = await this.repository.getById(id)
    if (!payroll) throw new PayrollNotFoundError()
    return payroll
  }
}

export class CreatePayrollUseCase {
  constructor(
    private readonly repository: CreatePayrollRepository,
    private readonly getById: GetPayrollRepository,
  ) {}
  async execute(input: unknown): Promise<PayrollResponse> {
    try {
      assertValidPayrollInput(input)
    } catch (error) {
      if (isPayrollDomainError(error)) throw error
      throw new PayrollValidationError("INVALID_INPUT", "Datos invalidos")
    }
    const data = input as PayrollInput

    const totals = calculatePayrollTotals(data)
    const finalInput: PayrollInput = {
      ...data,
      grossPay: data.grossPay ?? totals.grossPay,
      netPay: data.netPay ?? totals.netPay,
      baseSalary: data.baseSalary ?? 0,
      hoursWorked: data.hoursWorked ?? 0,
      hourlyRate: data.hourlyRate ?? 0,
      overtimeHours: data.overtimeHours ?? 0,
      overtimeRate: data.overtimeRate ?? 0,
      salesCommissions: data.salesCommissions ?? 0,
      installCommissions: data.installCommissions ?? 0,
      bonuses: data.bonuses ?? 0,
      deductions: data.deductions ?? 0,
      type: data.type ?? "monthly",
      status: data.status ?? "pending",
    }

    return this.repository.create(finalInput)
  }
}

export class UpdatePayrollUseCase {
  constructor(
    private readonly repository: UpdatePayrollRepository,
    private readonly getById: GetPayrollRepository,
  ) {}
  async execute(id: string, input: unknown): Promise<PayrollResponse> {
    try {
      if (!id) throw new PayrollValidationError("INVALID_ID", "ID requerido")
      assertValidPayrollUpdateInput(input)
    } catch (error) {
      if (isPayrollDomainError(error)) throw error
      throw new PayrollValidationError("UPDATE_ERROR", "Error al actualizar planilla")
    }

    const existing = await this.getById.getById(id)
    if (!existing) throw new PayrollNotFoundError()

    const data = input as PayrollUpdateInput
    const combined: PayrollInput = {
      ...existing,
      ...data,
    }
    const totals = calculatePayrollTotals(combined)

    const finalInput: PayrollUpdateInput = {
      ...data,
      grossPay: data.grossPay ?? totals.grossPay,
      netPay: data.netPay ?? totals.netPay,
    }

    return this.repository.update(id, finalInput)
  }
}

export class DeletePayrollUseCase {
  constructor(
    private readonly repository: DeletePayrollRepository,
    private readonly getById: GetPayrollRepository,
  ) {}
  async execute(id: string): Promise<void> {
    if (!id) throw new PayrollValidationError("INVALID_ID", "ID requerido")
    const existing = await this.getById.getById(id)
    if (!existing) throw new PayrollNotFoundError()
    return this.repository.delete(id)
  }
}

export class CalculatePayrollUseCase {
  constructor(private readonly service: PayrollCalculatorService) {}
  async execute(input: PayrollCalculationInput): Promise<PayrollCalculation> {
    return this.service.calculate(input)
  }
}

export class CalculatePayrollFromAttendanceUseCase {
  constructor(private readonly service: PayrollAttendanceCalculatorService) {}
  async execute(input: PayrollCalculationInput): Promise<PayrollCalculation> {
    return this.service.calculate(input)
  }
}

export class GeneratePayrollsUseCase {
  constructor(private readonly service: PayrollGeneratorService) {}
  async execute(input: PayrollGenerateInput): Promise<PayrollGenerateResult[]> {
    return this.service.generate(input)
  }
}

export class GetPayrollPaymentUseCase {
  constructor(private readonly repository: GetPayrollPaymentRepository) {}

  async execute(id: string): Promise<PayrollPaymentInfoResponse> {
    if (!id) throw new PayrollValidationError("INVALID_ID", "ID requerido")
    const payroll = await this.repository.getPaymentById(id)
    if (!payroll) throw new PayrollNotFoundError()
    return payroll
  }
}

export class MarkPayrollAsPaidUseCase {
  constructor(private readonly repository: MarkPayrollAsPaidRepository) {}

  async execute(id: string, input: unknown): Promise<PayrollResponse> {
    if (!id) throw new PayrollValidationError("INVALID_ID", "ID requerido")

    try {
      assertValidPayrollPaymentInput(input)
    } catch (error) {
      if (isPayrollDomainError(error)) throw error
      throw new PayrollValidationError("INVALID_INPUT", "Datos invalidos")
    }

    const payroll = await this.repository.markAsPaid(id, input as PayrollPaymentInput)
    if (!payroll) throw new PayrollNotFoundError()
    return payroll
  }
}

export class ExportPayrollsUseCase {
  constructor(private readonly repository: ExportPayrollsRepository) {}

  async execute(filters: PayrollExportFilters): Promise<PayrollResponse[]> {
    if (!filters.startDate || !filters.endDate) {
      throw new PayrollValidationError("INVALID_RANGE", "Fechas requeridas")
    }
    return this.repository.export(filters)
  }
}

export class ReportPayrollsUseCase {
  constructor(private readonly repository: ReportPayrollsRepository) {}

  async execute(filters: PayrollReportFilters): Promise<PayrollReportResponse> {
    return this.repository.report(filters)
  }
}
