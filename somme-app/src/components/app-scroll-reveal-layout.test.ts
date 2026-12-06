import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { isScrollRevealVisible } from "./app-scroll-reveal-layout"

describe("isScrollRevealVisible", () => {
  it("includes items that intersect the viewport", () => {
    assert.equal(isScrollRevealVisible(95, 20, 0, 100), true)
    assert.equal(isScrollRevealVisible(5, 20, 10, 100), true)
  })

  it("excludes items that are entirely outside the viewport", () => {
    assert.equal(isScrollRevealVisible(101, 20, 0, 100), false)
    assert.equal(isScrollRevealVisible(0, 10, 10, 100), false)
  })

  it("does not reveal items when the item or viewport has no height", () => {
    assert.equal(isScrollRevealVisible(0, 0, 0, 100), false)
    assert.equal(isScrollRevealVisible(0, 20, 0, 0), false)
  })
})