// Use cases for Role module

import {
  assertValidRoleInput,
  assertValidRoleId,
  assertValidRoleUpdateInput,
  RoleInput,
  RoleUpdateInput,
  RoleNotFoundError,
  RoleValidationError,
  RoleInUseError,
  RoleAlreadyExistsError,
  isRoleValidationError,
  isRoleNotFoundError,
  isRoleInUseError,
  isRoleAlreadyExistsError,
} from "../../domain/role"
import {
  isAdministratorRoleName,
  RolePermissionError,
  synchronizeInventoryProductsPermissions,
  validateRolePermissions,
} from "../../domain/permissions"
import type {
  ListRoleRepository,
  GetRoleRepository,
  CreateRoleRepository,
  UpdateRoleRepository,
  DeleteRoleRepository,
  ToggleRoleRepository,
  GetRolePermissionsRepository,
  UpdateRolePermissionsRepository,
  RoleResponse,
} from "../ports/role-repository"

export class ListRolesUseCase {
  constructor(private readonly repository: ListRoleRepository) {}

  async execute(params: { search?: string } = {}): Promise<{ data: RoleResponse[]; count: number }> {
    return this.repository.list(params)
  }
}

export class GetRoleUseCase {
  constructor(private readonly repository: GetRoleRepository) {}

  async execute(id: string): Promise<RoleResponse> {
    assertValidRoleId(id)
    const role = await this.repository.getById(id)
    if (!role) {
      throw new RoleNotFoundError(id)
    }
    return role
  }
}

export class CreateRoleUseCase {
  constructor(
    private readonly repository: CreateRoleRepository,
    private readonly getRepository: GetRoleRepository,
  ) {}

  async execute(input: unknown): Promise<RoleResponse> {
    try {
      assertValidRoleInput(input)
    } catch (error) {
      if (isRoleValidationError(error)) {
        throw error
      }
      throw new RoleValidationError(
        "VALIDATION_ERROR",
        error instanceof Error ? error.message : "Datos inválidos",
      )
    }

    // Check if role with same name exists
    const existingByName = await this.getRepository.getByName(input.name.toLowerCase())
    if (existingByName) {
      throw new RoleAlreadyExistsError(input.name)
    }

    return this.repository.create(input as RoleInput)
  }
}

export class UpdateRoleUseCase {
  constructor(
    private readonly repository: UpdateRoleRepository,
    private readonly getRepository: GetRoleRepository,
  ) {}

  async execute(id: string, input: unknown): Promise<RoleResponse> {
    assertValidRoleId(id)

    try {
      assertValidRoleUpdateInput(input)
    } catch (error) {
      if (isRoleValidationError(error)) {
        throw error
      }
      throw new RoleValidationError(
        "VALIDATION_ERROR",
        error instanceof Error ? error.message : "Datos inválidos",
      )
    }

    // Check that role exists first
    const existing = await this.repository.getById(id)
    if (!existing) {
      throw new RoleNotFoundError(id)
    }

    // Check name conflict if name is being changed
    const updateInput = input as RoleUpdateInput
    if (isAdministratorRoleName(existing.name)) {
      if (updateInput.permissions !== undefined) {
        throw new RoleValidationError("FORBIDDEN", "Los permisos del rol Administrador no se pueden modificar")
      }
      if (updateInput.name !== undefined && !isAdministratorRoleName(updateInput.name)) {
        throw new RoleValidationError("FORBIDDEN", "No se puede cambiar el nombre reservado del rol Administrador")
      }
    }
    if (updateInput.name) {
      const existingByName = await this.getRepository.getByName(updateInput.name.toLowerCase())
      if (existingByName && existingByName.id !== id) {
        throw new RoleAlreadyExistsError(updateInput.name)
      }
    }

    return this.repository.update(id, updateInput)
  }
}

export class DeleteRoleUseCase {
  constructor(
    private readonly repository: DeleteRoleRepository,
    private readonly getRepository: GetRoleRepository,
  ) {}

  async execute(id: string): Promise<{ deleted: boolean; affectedUsers: number }> {
    assertValidRoleId(id)

    // Check that role exists
    const existing = await this.repository.getById(id)
    if (!existing) {
      throw new RoleNotFoundError(id)
    }

    // Prevent deletion of admin role
    if (isAdministratorRoleName(existing.name)) {
      throw new RoleValidationError("FORBIDDEN", "No se puede eliminar el rol Administrador")
    }

    // Check if role is in use
    const userCount = await this.repository.countUsersByRoleId(id)
    if (userCount > 0) {
      throw new RoleInUseError(existing.name, userCount)
    }

    return this.repository.delete(id)
  }
}

export class ToggleRoleStatusUseCase {
  constructor(
    private readonly repository: ToggleRoleRepository,
    private readonly getRepository: GetRoleRepository,
  ) {}

  async execute(id: string): Promise<RoleResponse> {
    assertValidRoleId(id)

    // Check that role exists
    const existing = await this.repository.getById(id)
    if (!existing) {
      throw new RoleNotFoundError(id)
    }

    if (isAdministratorRoleName(existing.name)) {
      throw new RoleValidationError("FORBIDDEN", "El rol Administrador no se puede desactivar")
    }

    const newStatus = existing.status === "active" ? "inactive" : "active"
    return this.repository.toggleStatus(id, newStatus)
  }
}

export class GetRolePermissionsUseCase {
  constructor(private readonly repository: GetRolePermissionsRepository) {}

  async execute(name: string): Promise<RoleResponse> {
    if (!name || typeof name !== "string") {
      throw new RoleValidationError("INVALID_NAME", "Nombre del rol es requerido")
    }

    const role = await this.repository.getByName(name.toLowerCase())
    if (!role) {
      throw new RoleNotFoundError(name)
    }

    return role
  }
}

export class UpdateRolePermissionsUseCase {
  constructor(private readonly repository: UpdateRolePermissionsRepository) {}

  async execute(name: string, permissions: unknown): Promise<{
    role: RoleResponse
    synchronizedPermissions: string[]
  }> {
    if (!name || typeof name !== "string") {
      throw new RoleValidationError("INVALID_NAME", "Nombre del rol es requerido")
    }

    if (isAdministratorRoleName(name)) {
      throw new RolePermissionError("PROTECTED_ROLE", "Los permisos del rol Administrador no se pueden modificar")
    }

    if (!Array.isArray(permissions)) {
      throw new RoleValidationError("INVALID_PERMISSIONS", "permissions debe ser un array")
    }

    const normalizedPermissions = permissions.map((permission) => {
      if (typeof permission !== "string") {
        throw new RoleValidationError(
          "INVALID_PERMISSION_ITEM",
          "Cada permiso debe ser texto",
        )
      }
      return permission
    })

    const synchronized = synchronizeInventoryProductsPermissions(normalizedPermissions)
    validateRolePermissions(synchronized)

    const role = await this.repository.updatePermissionsByName(name.toLowerCase(), synchronized)
    if (!role) {
      throw new RoleNotFoundError(name)
    }

    return {
      role,
      synchronizedPermissions: synchronized.filter(
        (permission) => !normalizedPermissions.includes(permission),
      ),
    }
  }
}
