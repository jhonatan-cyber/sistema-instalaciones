import { summarizeCashRecordReport } from "../../domain/cash-record-report"
import type { CashRecordReportQueryRepository } from "../ports/cash-record-report-query-repository"

export class GetCashRecordReportUseCase {
  constructor(private readonly repository: CashRecordReportQueryRepository) {}

  async execute(cashRecordId: string) {
    const reportData = await this.repository.getReportData(cashRecordId)

    return {
      ...reportData,
      summary: summarizeCashRecordReport(reportData.cashRecord, reportData.sales),
    }
  }
}
