import { afterEach, describe, expect, it, vi } from "vitest"
import { previousMonthBoliviaRange } from "./date-utils"

describe("previousMonthBoliviaRange", () => {
  afterEach(() => vi.useRealTimers())

  it("devuelve el mes calendario anterior completo en Bolivia", () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date("2026-09-02T17:00:00.000Z"))

    expect(previousMonthBoliviaRange()).toEqual({
      gte: new Date("2026-08-01T04:00:00.000Z"),
      lte: new Date("2026-09-01T03:59:59.999Z"),
    })
  })

  it("cruza correctamente al diciembre del año anterior", () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date("2026-01-15T17:00:00.000Z"))

    expect(previousMonthBoliviaRange()).toEqual({
      gte: new Date("2025-12-01T04:00:00.000Z"),
      lte: new Date("2026-01-01T03:59:59.999Z"),
    })
  })
})
