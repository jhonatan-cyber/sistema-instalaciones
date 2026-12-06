import { describe, expect, it } from "vitest"
import { DEFAULT_PERMISSIONS, parsePermission, validateRolePermissions } from "./permissions"

describe("audit permissions", () => {
  it("allows the audit view permission to be assigned and validated", () => {
    expect(parsePermission("audit:view")).toEqual({ module: "audit", action: "view" })
    expect(validateRolePermissions(["audit:view"])).toEqual(["audit:view"])
    expect(DEFAULT_PERMISSIONS.admin).toContain("audit:view")
  })
})