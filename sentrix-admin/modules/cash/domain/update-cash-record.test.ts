import { describe, expect, it } from "vitest"
import {
  assertValidUpdateCashRecordInput,
  formatCashRecordDate,
  parseUpdateCashRecordDate,
} from "./update-cash-record"

describe("update cash record domain", () => {
  it("accepts a valid update", () => {
    expect(() =>
      assertValidUpdateCashRecordInput({
        id: "cash-1",
        date: "2026-04-24",
        openingBalance: "100",
      }),
    ).not.toThrow()
  })

  it("requires a cash record id", () => {
    expect(() =>
      assertValidUpdateCashRecordInput({
        openingBalance: 100,
      }),
    ).toThrow("Missing cash record id")
  })

  it("requires at least one editable field", () => {
    expect(() =>
      assertValidUpdateCashRecordInput({
        id: "cash-1",
      }),
    ).toThrow("No fields to update")
  })

  it("rejects invalid opening balance", () => {
    expect(() =>
      assertValidUpdateCashRecordInput({
        id: "cash-1",
        openingBalance: "abc",
      }),
    ).toThrow("Invalid opening balance")
  })

  it("parses and formats dates in UTC day boundaries", () => {
    const date = parseUpdateCashRecordDate("2026-04-24")

    expect(date.toISOString()).toBe("2026-04-24T12:00:00.000Z")
    expect(formatCashRecordDate(date)).toBe("2026-04-24")
  })
})
