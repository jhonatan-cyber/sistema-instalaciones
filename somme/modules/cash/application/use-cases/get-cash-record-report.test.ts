import { describe, expect, it, vi } from "vitest"
import { GetCashRecordReportUseCase } from "./get-cash-record-report"
import type { CashRecordReportQueryRepository } from "../ports/cash-record-report-query-repository"

describe("GetCashRecordReportUseCase", () => {
  it("loads report data and appends reconciliation summary", async () => {
    const repository: CashRecordReportQueryRepository = {
      getReportData: vi.fn(async () => ({
        cashRecord: {
          date: new Date("2026-04-24T12:00:00.000Z"),
          openingBalance: 50,
          closingBalance: 175,
        },
        sales: [
          {
            date: new Date("2026-04-24T13:00:00.000Z"),
            paymentMethod: "efectivo",
            total: 100,
          },
          {
            date: new Date("2026-04-24T14:00:00.000Z"),
            paymentMethod: "qr",
            total: 25,
          },
        ],
        audits: [],
      })),
    }
    const useCase = new GetCashRecordReportUseCase(repository)

    await expect(useCase.execute("cash-1")).resolves.toMatchObject({
      summary: {
        totalSales: 125,
        expectedCash: 100,
        expectedTotal: 175,
        discrepancy: 0,
      },
    })
    expect(repository.getReportData).toHaveBeenCalledWith("cash-1")
  })
})
