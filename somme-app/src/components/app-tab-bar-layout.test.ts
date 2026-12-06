import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { getActiveAppTab, getAppFabBottomOffset, getAppTabBarContentPadding } from "./app-tab-bar-layout"

describe("getAppTabBarContentPadding", () => {
  it("reserves the tab bar and a gap when there is no bottom inset", () => {
    assert.equal(getAppTabBarContentPadding(0), 96)
  })

  it("does not add the safe-area inset twice", () => {
    assert.equal(getAppTabBarContentPadding(24), 84)
  })
})

describe("getAppFabBottomOffset", () => {
  it("keeps the FAB above the tab bar across bottom insets", () => {
    assert.equal(getAppFabBottomOffset(0), 96)
    assert.equal(getAppFabBottomOffset(24), 108)
    assert.equal(getAppFabBottomOffset(44), 128)
  })
})

describe("getActiveAppTab", () => {
  it("keeps the parent tab selected in a nested module route", () => {
    assert.equal(getActiveAppTab("/sales/new"), "/sales")
  })

  it("does not map removed product routes to inventory", () => {
    assert.equal(getActiveAppTab("/products/123"), null)
  })

  it("maps the cash module to the cash tab", () => {
    assert.equal(getActiveAppTab("/cash"), "/cash")
  })

  it("does not select a tab for independent modules", () => {
    assert.equal(getActiveAppTab("/clients"), null)
    assert.equal(getActiveAppTab("/team"), null)
  })
})