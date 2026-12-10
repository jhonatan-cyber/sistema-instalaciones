import { describe, expect, it } from "vitest"
import {
  isCashRecordClosed,
  isCashRecordOpen,
  resolveCashRecordLifecycleStatus,
} from "./cash-record-state"

describe("cash record state domain", () => {
  it("treats records with closed status as closed", () => {
    expect(resolveCashRecordLifecycleStatus({ status: "closed" })).toBe("closed")
    expect(isCashRecordClosed({ status: "closed" })).toBe(true)
  })

  it("treats records with closedAt as closed even without explicit status", () => {
    expect(
      resolveCashRecordLifecycleStatus({
        status: "open",
        closedAt: "2026-04-24T10:00:00.000Z",
      }),
    ).toBe("closed")
  })

  it("treats records without closed markers as open", () => {
    expect(resolveCashRecordLifecycleStatus({ status: "open" })).toBe("open")
    expect(isCashRecordOpen({ status: "open" })).toBe(true)
  })
})
