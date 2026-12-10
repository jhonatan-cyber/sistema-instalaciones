import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { getNextCashDateRangeSelection } from "./cash-date-range"

describe("getNextCashDateRangeSelection", () => {
  it("starts a new range when selecting the first date", () => {
    assert.deepEqual(getNextCashDateRangeSelection(null, null, "2026-11-03"), {
      startDate: "2026-11-03",
      endDate: null,
    })
  })

  it("sets the end date after the start date", () => {
    assert.deepEqual(getNextCashDateRangeSelection("2026-11-03", null, "2026-11-30"), {
      startDate: "2026-11-03",
      endDate: "2026-11-30",
    })
  })

  it("restarts the range when selecting an earlier date", () => {
    assert.deepEqual(getNextCashDateRangeSelection("2026-11-03", null, "2026-11-01"), {
      startDate: "2026-11-01",
      endDate: null,
    })
  })

  it("starts over when selecting a date after a completed range", () => {
    assert.deepEqual(getNextCashDateRangeSelection("2026-11-03", "2026-11-30", "2026-12-01"), {
      startDate: "2026-12-01",
      endDate: null,
    })
  })
})