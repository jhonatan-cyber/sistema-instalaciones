import { describe, expect, it } from "vitest"
import {
  assertValidCreateCashRecordInput,
  buildCashCode,
  hasUsableBranchId,
  parseCashRecordDate,
} from "./create-cash-record"

const userId = "12345678-1234-1234-1234-123456789012"
const branchId = "abcdefab-1234-1234-1234-123456789012"

describe("create cash record domain", () => {
  it("accepts valid input", () => {
    expect(() => assertValidCreateCashRecordInput({
      date: "2026-04-24",
      openingBalance: 100,
      userId,
      branchId,
    })).not.toThrow()
  })

  it("requires basic fields", () => {
    expect(() => assertValidCreateCashRecordInput({
      date: null,
      openingBalance: 100,
      userId,
    })).toThrow("Missing required fields")
  })

  it("validates uuid-like user and branch ids", () => {
    expect(() => assertValidCreateCashRecordInput({
      date: "2026-04-24",
      openingBalance: 100,
      userId: "bad",
    })).toThrow("Invalid userId format")

    expect(() => assertValidCreateCashRecordInput({
      date: "2026-04-24",
      openingBalance: 100,
      userId,
      branchId: "bad",
    })).toThrow("Invalid branchId format")
  })

  it("detects usable branch ids", () => {
    expect(hasUsableBranchId(branchId)).toBe(true)
    expect(hasUsableBranchId("none")).toBe(false)
    expect(hasUsableBranchId("null")).toBe(false)
    expect(hasUsableBranchId(null)).toBe(false)
  })

  it("builds cash code from branch and timestamp", () => {
    expect(buildCashCode(branchId, 123456)).toBe("ABC-3456")
    expect(buildCashCode(null, 123456)).toBe("CAJA-3456")
  })

  it("parses date at midday local time", () => {
    const date = parseCashRecordDate("2026-04-24")
    expect(date.getFullYear()).toBe(2026)
    expect(date.getMonth()).toBe(3)
    expect(date.getDate()).toBe(24)
    expect(date.getHours()).toBe(12)
  })
})
