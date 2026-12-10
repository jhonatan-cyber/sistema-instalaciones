// @ts-expect-error Bun provides the test module at runtime; app TypeScript omits Bun ambient types.
import { describe, expect, it } from "bun:test"
import { getMobileNotificationDestination } from "./notifications-view-model"

describe("mobile notification destinations", () => {
  it("maps supported internal links to app screens", () => {
    expect(getMobileNotificationDestination("/sales")).toBe("/(app)/(tabs)/sales")
    expect(getMobileNotificationDestination("/quotations?status=active")).toBe("/(app)/(tabs)/quotations")
    expect(getMobileNotificationDestination("/sales/sale-1")).toEqual({
      pathname: "/sales/[id]",
      params: { id: "sale-1" },
    })
    expect(getMobileNotificationDestination("/installations/installation-1")).toEqual({
      pathname: "/modules/[module]",
      params: { module: "installations" },
    })
  })

  it("rejects external, protocol-relative, and unsupported links", () => {
    expect(getMobileNotificationDestination("https://evil.example/")).toBeNull()
    expect(getMobileNotificationDestination("//evil.example/")).toBeNull()
    expect(getMobileNotificationDestination("/settings/admin")).toBeNull()
    expect(getMobileNotificationDestination("/sales/%2F%2Fevil")).toBeNull()
    expect(getMobileNotificationDestination(null)).toBeNull()
  })
})