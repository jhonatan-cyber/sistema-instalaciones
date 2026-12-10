import { describe, expect, it } from "vitest"
import { parseSerialNumbers, serializeSerialNumbers } from "./ItemsSection"

describe("serial number inputs", () => {
  it("normalizes legacy comma and newline values", () => {
    expect(parseSerialNumbers(" sn-1, sn-2\nSN-3 ")).toEqual(["SN-1", "SN-2", "SN-3"])
  })

  it("preserves empty positions between individual inputs", () => {
    const serialized = serializeSerialNumbers(["SN-1", "", "sn-3"])
    expect(serialized).toBe("SN-1, , SN-3")
    expect(parseSerialNumbers(serialized)).toEqual(["SN-1", "", "SN-3"])
  })
})
