import assert from "node:assert/strict"
import { describe, it } from "node:test"
import {
  clampAppFabPosition,
  getAppFabPositionFromNormalized,
  getDefaultAppFabPosition,
  normalizeAppFabPosition,
} from "./app-fab-layout"

describe("AppFab position", () => {
  it("keeps the default position above the tab bar", () => {
    assert.deepEqual(getDefaultAppFabPosition(360, 720, 96), { x: 282, y: 566 })
  })

  it("clamps dragged coordinates to the available screen area", () => {
    assert.deepEqual(clampAppFabPosition({ x: 400, y: -10 }, 360, 720, 96), { x: 290, y: 12 })
  })

  it("restores a normalized position at different screen dimensions", () => {
    const savedPosition = normalizeAppFabPosition({ x: 151, y: 289 }, 360, 720, 96)
    const restoredPosition = getAppFabPositionFromNormalized(savedPosition, 400, 800, 96)

    assert.deepEqual(restoredPosition, { x: 171, y: 329 })
  })

  it("keeps the FAB in bounds when the available area is smaller than the button", () => {
    assert.deepEqual(clampAppFabPosition({ x: 0, y: 0 }, 80, 100, 160), { x: 12, y: 12 })
  })
})