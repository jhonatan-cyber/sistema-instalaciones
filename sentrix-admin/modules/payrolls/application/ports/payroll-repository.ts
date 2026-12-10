import type {
  PayrollInput,
  PayrollPaymentInput,
  PayrollUpdateInput,
} from "../../domain/payroll"

export interface PayrollUserResponse {
  id: string
  firstName: string
  lastName: string
  email: string | null
  ci: string | null
}

export interface PayrollResponse {
  id: string
  userId: string
  user?: PayrollUserResponse
  userName?: string
  userCi?: string | null
  periodStart: string
  periodEnd: string
  baseSalary: number
  hoursWorked: number
  hourlyRate: number
  overtimeHours: number
  overtimeRate: number
  salesCommissions: number
  installCommissions: number
  bonuses: number
  deductions: number
  grossPay: number
  netPay: number
  type: string
  status: string
  description: string | null
  notes: string | null
  paymentDate: string | null
  paymentMethod: string | null
  paymentBankName: string | null
  paymentAccountNumber: string | null
  paymentTransactionRef: string | null
  paymentCheckNumber: string | null
  paymentWalletName: string | null
  paymentWalletNumber: string | null
  paymentWalletReference: string | null
  paymentNotes: string | null
  createdAt: string
  updatedAt: string
}

export interface PayrollListFilters {
  search?: string
  status?: string
  userId?: string
  startDate?: string
  endDate?: string
}

export interface ListPayrollRepository {
  list(filters?: PayrollListFilters): Promise<PayrollResponse[]>
}

export interface GetPayrollRepository {
  getById(id: string): Promise<PayrollResponse | null>
  getByUserAndPeriod(
    userId: string,
    periodStart: Date,
    periodEnd: Date,
  ): Promise<PayrollResponse | null>
}

export interface CreatePayrollRepository {
  create(input: PayrollInput): Promise<PayrollResponse>
}

export interface UpdatePayrollRepository {
  update(id: string, input: PayrollUpdateInput): Promise<PayrollResponse>
}

export interface DeletePayrollRepository {
  delete(id: string): Promise<void>
}

export interface PayrollPaymentInfoResponse {
  id: string
  status: string
  netPay: number
  paymentDate: string | null
  paymentMethod: string | null
  paymentBankName: string | null
  paymentAccountNumber: string | null
  paymentTransactionRef: string | null
  paymentCheckNumber: string | null
  paymentWalletName: string | null
  paymentWalletNumber: string | null
  paymentWalletReference: string | null
  paymentNotes: string | null
  user?: PayrollUserResponse
}

export interface PayrollExportFilters {
  startDate: string
  endDate: string
}

export interface PayrollReportFilters {
  startDate?: string | null
  endDate?: string | null
  status?: string | null
}

export interface PayrollReportByUserItem {
  userId: string
  userName: string
  userCi: string | null
  count: number
  totalGrossPay: number
  totalNetPay: number
  payrolls: Array<{
    id: string
    periodStart: string
    periodEnd: string
    grossPay: number
    netPay: number
    status: string
  }>
}

export interface PayrollReportResponse {
  period: {
    startDate: string | null
    endDate: string | null
  }
  summary: {
    totalPayrolls: number
    totalGrossPay: number
    totalNetPay: number
    totalDeductions: number
    totalCommissions: number
    byStatus: {
      pending: number
      approved: number
      paid: number
    }
  }
  byUser: PayrollReportByUserItem[]
}

export interface GetPayrollPaymentRepository {
  getPaymentById(id: string): Promise<PayrollPaymentInfoResponse | null>
}

export interface MarkPayrollAsPaidRepository {
  markAsPaid(id: string, input: PayrollPaymentInput): Promise<PayrollResponse | null>
}

export interface ExportPayrollsRepository {
  export(filters: PayrollExportFilters): Promise<PayrollResponse[]>
}

export interface ReportPayrollsRepository {
  report(filters: PayrollReportFilters): Promise<PayrollReportResponse>
}
