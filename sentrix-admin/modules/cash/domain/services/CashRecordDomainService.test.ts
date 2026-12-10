import { describe, expect, it } from "vitest"
import {
  resolveCashRecordStatus,
  canCloseCashRecord,
  calculateCashRecordBalance,
  getIncomeBucketField,
  hasOpenRecordConflict,
} from "./CashRecordDomainService"

describe("CashRecordDomainService", () => {
  describe("resolveCashRecordStatus", () => {
    it("returns closed when closedAt is set", () => {
      expect(resolveCashRecordStatus(new Date(), null)).toBe("closed")
    })

    it("returns closed when statusOverride is closed", () => {
      expect(resolveCashRecordStatus(null, "closed")).toBe("closed")
    })

    it("returns open when no indicators", () => {
      expect(resolveCashRecordStatus(null, null)).toBe("open")
    })
  })

  describe("canCloseCashRecord", () => {
    it("allows closing with matching amounts", () => {
      const result = canCloseCashRecord({
        totalIncome: 1000,
        totalExpenses: 200,
        closingAmount: 800,
      })
      expect(result.canClose).toBe(true)
    })

    it("allows closing within 1% tolerance", () => {
      const result = canCloseCashRecord({
        totalIncome: 1000,
        totalExpenses: 200,
        closingAmount: 808, // 1% tolerance = 8
      })
      expect(result.canClose).toBe(true)
    })

    it("rejects when amount differs significantly", () => {
      const result = canCloseCashRecord({
        totalIncome: 1000,
        totalExpenses: 200,
        closingAmount: 900,
      })
      expect(result.canClose).toBe(false)
      expect(result.reason).toBeDefined()
    })
  })

  describe("calculateCashRecordBalance", () => {
    it("calculates balance", () => {
      expect(calculateCashRecordBalance(1000, 300)).toBe(700)
    })

    it("returns negative when expenses > income", () => {
      expect(calculateCashRecordBalance(200, 500)).toBe(-300)
    })
  })

  describe("getIncomeBucketField", () => {
    it("resolves cash payment", () => {
      expect(getIncomeBucketField("efectivo")).toBe("cashIncome")
    })

    it("resolves QR payment", () => {
      expect(getIncomeBucketField("qr")).toBe("qrIncome")
    })

    it("resolves card payment", () => {
      expect(getIncomeBucketField("tarjeta")).toBe("cardIncome")
    })

    it("resolves transfer payment", () => {
      expect(getIncomeBucketField("transferencia")).toBe("transferIncome")
    })

    it("defaults to cash for unknown methods", () => {
      expect(getIncomeBucketField("cheque")).toBe("cashIncome")
    })
  })

  describe("hasOpenRecordConflict", () => {
    it("detects when branch has open record", () => {
      const records = [
        { branchId: "branch-a", status: "open", closedAt: null },
        { branchId: "branch-b", status: "closed", closedAt: new Date() },
      ]
      expect(hasOpenRecordConflict(records, "branch-a")).toBe(true)
    })

    it("returns false when branch has no open record", () => {
      const records = [{ branchId: "branch-a", status: "closed", closedAt: new Date() }]
      expect(hasOpenRecordConflict(records, "branch-a")).toBe(false)
    })
  })
})
