import assert from "node:assert/strict"
import { describe, it } from "node:test"
import {
  getRoleManagementAccess,
  ROLE_PERMISSION_GROUPS,
  ROLE_PERMISSION_OPTIONS,
} from "./role-permissions"

describe("role permissions", () => {
  it("includes the full permission matrix supported by the backend", () => {
    assert.equal(ROLE_PERMISSION_GROUPS.length, 24)
    assert.equal(ROLE_PERMISSION_OPTIONS.length, 128)
    assert.ok(ROLE_PERMISSION_OPTIONS.some(({ id }) => id === "branches:deactivate"))
    assert.ok(ROLE_PERMISSION_OPTIONS.some(({ id }) => id === "permissions:edit"))
    assert.ok(ROLE_PERMISSION_OPTIONS.some(({ id }) => id === "withdrawals:delete"))
    assert.ok(ROLE_PERMISSION_OPTIONS.some(({ id }) => id === "reports:create"))
    assert.ok(ROLE_PERMISSION_OPTIONS.some(({ id }) => id === "reports:edit"))
    assert.ok(ROLE_PERMISSION_OPTIONS.some(({ id }) => id === "reports:delete"))
  })

  it("derives management actions from the signed-in user's backend role", () => {
    assert.deepEqual(
      getRoleManagementAccess([
        { name: "Gerente", permissions: ["roles:view", "roles:edit"] },
        { name: "Vendedor", permissions: ["sales:view"] },
      ], " gerente "),
      { view: true, create: false, edit: true, delete: false },
    )
  })

  it("grants the backend's administrator bypass and denies unknown roles", () => {
    assert.deepEqual(getRoleManagementAccess([], "administrador"), {
      view: true,
      create: true,
      edit: true,
      delete: true,
    })
    assert.deepEqual(getRoleManagementAccess([], "rol desconocido"), {
      view: false,
      create: false,
      edit: false,
      delete: false,
    })
  })
})