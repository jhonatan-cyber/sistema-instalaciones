import type {
  PayrollExportFilters,
  PayrollPaymentInfoResponse,
  PayrollReportFilters,
  PayrollReportResponse,
  PayrollResponse,
  PayrollListFilters,
} from "../../application/ports/payroll-repository"
import {
  ListPayrollsUseCase,
  GetPayrollUseCase,
  CreatePayrollUseCase,
  UpdatePayrollUseCase,
  DeletePayrollUseCase,
  CalculatePayrollUseCase,
  CalculatePayrollFromAttendanceUseCase,
  GeneratePayrollsUseCase,
  GetPayrollPaymentUseCase,
  MarkPayrollAsPaidUseCase,
  ExportPayrollsUseCase,
  ReportPayrollsUseCase,
} from "../../application/use-cases/payroll-use-cases"
import {
  PrismaListPayrollRepository,
  PrismaGetPayrollRepository,
  PrismaCreatePayrollRepository,
  PrismaUpdatePayrollRepository,
  PrismaDeletePayrollRepository,
  PrismaGetPayrollPaymentRepository,
  PrismaMarkPayrollAsPaidRepository,
  PrismaExportPayrollsRepository,
  PrismaReportPayrollsRepository,
} from "../../infrastructure/prisma/prisma-payroll-repository"
import {
  PrismaPayrollCalculator,
  PrismaPayrollAttendanceCalculator,
  PrismaPayrollGenerator,
} from "../../infrastructure/prisma/payroll-calculation"
import type {
  PayrollCalculationInput,
  PayrollGenerateInput,
  PayrollCalculation,
  PayrollGenerateResult,
} from "../../domain/calculation"
import type { PayrollPaymentInput } from "../../domain/payroll"

const listPayrollsUseCase = new ListPayrollsUseCase(new PrismaListPayrollRepository())
const getPayrollUseCase = new GetPayrollUseCase(new PrismaGetPayrollRepository())
const createPayrollUseCase = new CreatePayrollUseCase(
  new PrismaCreatePayrollRepository(),
  new PrismaGetPayrollRepository(),
)
const updatePayrollUseCase = new UpdatePayrollUseCase(
  new PrismaUpdatePayrollRepository(),
  new PrismaGetPayrollRepository(),
)
const deletePayrollUseCase = new DeletePayrollUseCase(
  new PrismaDeletePayrollRepository(),
  new PrismaGetPayrollRepository(),
)
const calculatePayrollUseCase = new CalculatePayrollUseCase(
  new PrismaPayrollCalculator(),
)
const calculatePayrollFromAttendanceUseCase =
  new CalculatePayrollFromAttendanceUseCase(new PrismaPayrollAttendanceCalculator())
const generatePayrollsUseCase = new GeneratePayrollsUseCase(
  new PrismaPayrollGenerator(),
)
const getPayrollPaymentUseCase = new GetPayrollPaymentUseCase(
  new PrismaGetPayrollPaymentRepository(),
)
const markPayrollAsPaidUseCase = new MarkPayrollAsPaidUseCase(
  new PrismaMarkPayrollAsPaidRepository(),
)
const exportPayrollsUseCase = new ExportPayrollsUseCase(
  new PrismaExportPayrollsRepository(),
)
const reportPayrollsUseCase = new ReportPayrollsUseCase(
  new PrismaReportPayrollsRepository(),
)

export async function listPayrollsWithPrisma(
  filters?: PayrollListFilters,
): Promise<PayrollResponse[]> {
  return listPayrollsUseCase.execute(filters)
}

export async function getPayrollWithPrisma(
  id: string,
): Promise<PayrollResponse | null> {
  return getPayrollUseCase.execute(id)
}

export async function createPayrollWithPrisma(
  input: unknown,
): Promise<PayrollResponse> {
  return createPayrollUseCase.execute(input)
}

export async function updatePayrollWithPrisma(
  id: string,
  input: unknown,
): Promise<PayrollResponse> {
  return updatePayrollUseCase.execute(id, input)
}

export async function deletePayrollWithPrisma(id: string): Promise<void> {
  return deletePayrollUseCase.execute(id)
}

export async function calculatePayrollWithPrisma(
  input: PayrollCalculationInput,
): Promise<PayrollCalculation> {
  return calculatePayrollUseCase.execute(input)
}

export async function calculatePayrollFromAttendanceWithPrisma(
  input: PayrollCalculationInput,
): Promise<PayrollCalculation> {
  return calculatePayrollFromAttendanceUseCase.execute(input)
}

export async function generatePayrollsWithPrisma(
  input: PayrollGenerateInput,
): Promise<PayrollGenerateResult[]> {
  return generatePayrollsUseCase.execute(input)
}

export async function getPayrollPaymentWithPrisma(
  id: string,
): Promise<PayrollPaymentInfoResponse> {
  return getPayrollPaymentUseCase.execute(id)
}

export async function markPayrollAsPaidWithPrisma(
  id: string,
  input: PayrollPaymentInput,
): Promise<PayrollResponse> {
  return markPayrollAsPaidUseCase.execute(id, input)
}

export async function exportPayrollsWithPrisma(
  filters: PayrollExportFilters,
): Promise<PayrollResponse[]> {
  return exportPayrollsUseCase.execute(filters)
}

export async function reportPayrollsWithPrisma(
  filters: PayrollReportFilters,
): Promise<PayrollReportResponse> {
  return reportPayrollsUseCase.execute(filters)
}
