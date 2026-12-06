import { describe, expect, it, vi } from "vitest"
import {
  ToggleRoleStatusUseCase,
  UpdateRolePermissionsUseCase,
  UpdateRoleUseCase,
} from "./role-use-cases"
import type { RoleResponse } from "../ports/role-repository"

const administrator: RoleResponse = {
  id: "admin-role",
  name: "Administrador",
  description: "Acceso completo",
  status: "active",
  permissions: ["dashboard:view"],
  createdAt: "2026-12-04T00:00:00.000Z",
}

describe("administrator role protection", () => {
  it("rejects permission matrix updates before reaching the repository", async () => {
    const repository = { updatePermissionsByName: vi.fn(async () => administrator) }
    const useCase = new UpdateRolePermissionsUseCase(repository)

    await expect(useCase.execute(" admin ", ["sales:view"])).rejects.toMatchObject({ code: "PROTECTED_ROLE" })
    expect(repository.updatePermissionsByName).not.toHaveBeenCalled()
  })

  it("rejects permission changes and renaming that would remove administrator access", async () => {
    const roleRepository = {
      getById: vi.fn(async () => administrator),
      update: vi.fn(async () => administrator),
    }
    const getRoleRepository = {
      getById: vi.fn(async () => administrator),
      getByName: vi.fn(async () => null),
    }
    const useCase = new UpdateRoleUseCase(roleRepository, getRoleRepository)

    await expect(useCase.execute(administrator.id, { permissions: ["sales:view"] }))
      .rejects.toMatchObject({ code: "FORBIDDEN" })
    await expect(useCase.execute(administrator.id, { name: "Vendedor" }))
      .rejects.toMatchObject({ code: "FORBIDDEN" })
    expect(roleRepository.update).not.toHaveBeenCalled()
  })

  it("does not allow the administrator role to be deactivated", async () => {
    const repository = {
      getById: vi.fn(async () => administrator),
      toggleStatus: vi.fn(async () => administrator),
    }
    const useCase = new ToggleRoleStatusUseCase(repository, {
      getById: vi.fn(async () => administrator),
      getByName: vi.fn(async () => administrator),
    })

    await expect(useCase.execute(administrator.id)).rejects.toMatchObject({ code: "FORBIDDEN" })
    expect(repository.toggleStatus).not.toHaveBeenCalled()
  })
})