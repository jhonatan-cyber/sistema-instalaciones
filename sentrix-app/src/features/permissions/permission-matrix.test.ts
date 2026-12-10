import assert from "node:assert/strict"
import { describe, it } from "node:test"
import {
  arePermissionsEqual,
  canEditRolePermissions,
  getAllPermissionIds,
  getPermissionManagementAccess,
  toggleAllPermissions,
  toggleModulePermissions,
  togglePermission,
} from "./permission-matrix"

describe("permission matrix", () => {
  it("uses the backend module/action matrix for select-all and group selection", () => {
    const moduleIds = ["dashboard", "products"]
    const moduleActions = { dashboard: ["view"], products: ["view", "edit"] }
    const available = getAllPermissionIds(moduleIds, moduleActions)

    assert.deepEqual(available, ["dashboard:view", "products:view", "products:edit"])
    assert.deepEqual(toggleAllPermissions([], available), available)
    assert.deepEqual(toggleAllPermissions(available, available), [])
    assert.deepEqual(toggleModulePermissions(["dashboard:view"], "products", moduleActions.products), [
      "dashboard:view",
      "products:view",
      "products:edit",
    ])
  })

  it("toggles individual actions and compares permission sets without depending on order", () => {
    assert.deepEqual(togglePermission(["sales:view"], "sales:edit"), ["sales:view", "sales:edit"])
    assert.deepEqual(togglePermission(["sales:view", "sales:edit"], "sales:view"), ["sales:edit"])
    assert.equal(arePermissionsEqual(["sales:view", "sales:edit"], ["sales:edit", "sales:view"]), true)
    assert.equal(arePermissionsEqual(["sales:view"], ["sales:edit"]), false)
  })

  it("derives editing access from the signed-in role while preserving admin bypass", () => {
    assert.deepEqual(getPermissionManagementAccess([
      { name: "Gerente", permissions: ["permissions:view", "permissions:edit"] },
      { name: "Vendedor", permissions: ["sales:view"] },
    ], " gerente "), { view: true, edit: true })
    assert.deepEqual(getPermissionManagementAccess([], "administrador"), { view: true, edit: true })
    assert.deepEqual(getPermissionManagementAccess([], "Vendedor"), { view: false, edit: false })
  })

  it("keeps administrator permissions read-only while allowing admins to manage other roles", () => {
    const adminAccess = getPermissionManagementAccess([], " administrador ")
    const managerAccess = getPermissionManagementAccess([
      { name: "Gerente", permissions: ["permissions:view", "permissions:edit"] },
    ], "Gerente")

    assert.equal(canEditRolePermissions(adminAccess, "admin"), false)
    assert.equal(canEditRolePermissions(adminAccess, "Administrador"), false)
    assert.equal(canEditRolePermissions(adminAccess, "Gerente"), true)
    assert.equal(canEditRolePermissions(managerAccess, "admin"), false)
  })
})