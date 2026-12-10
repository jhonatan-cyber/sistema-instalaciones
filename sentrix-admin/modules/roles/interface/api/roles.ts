// API interface adapter for Role module
// This module provides thin adapter functions that connect the API layer to the Clean Architecture use cases

import {
  ListRolesUseCase,
  GetRoleUseCase,
  CreateRoleUseCase,
  UpdateRoleUseCase,
  DeleteRoleUseCase,
  ToggleRoleStatusUseCase,
  GetRolePermissionsUseCase,
  UpdateRolePermissionsUseCase,
} from "../../application/use-cases/role-use-cases"
import {
  PrismaListRoleRepository,
  PrismaGetRoleRepository,
  PrismaCreateRoleRepository,
  PrismaUpdateRoleRepository,
  PrismaDeleteRoleRepository,
  PrismaToggleRoleRepository,
  PrismaGetRolePermissionsRepository,
  PrismaUpdateRolePermissionsRepository,
} from "../../infrastructure/prisma/prisma-role-repository"
import type { RoleResponse } from "../../application/ports/role-repository"

// Initialize repositories
const listRepository = new PrismaListRoleRepository()
const getRepository = new PrismaGetRoleRepository()
const createRepository = new PrismaCreateRoleRepository()
const updateRepository = new PrismaUpdateRoleRepository()
const deleteRepository = new PrismaDeleteRoleRepository()
const toggleRepository = new PrismaToggleRoleRepository()
const getPermissionsRepository = new PrismaGetRolePermissionsRepository()
const updatePermissionsRepository = new PrismaUpdateRolePermissionsRepository()

// Initialize use cases
const listRolesUseCase = new ListRolesUseCase(listRepository)
const getRoleUseCase = new GetRoleUseCase(getRepository)
const createRoleUseCase = new CreateRoleUseCase(createRepository, getRepository)
const updateRoleUseCase = new UpdateRoleUseCase(updateRepository, getRepository)
const deleteRoleUseCase = new DeleteRoleUseCase(deleteRepository, getRepository)
const toggleRoleStatusUseCase = new ToggleRoleStatusUseCase(toggleRepository, getRepository)
const getRolePermissionsUseCase = new GetRolePermissionsUseCase(getPermissionsRepository)
const updateRolePermissionsUseCase = new UpdateRolePermissionsUseCase(updatePermissionsRepository)

// Exported adapter functions

export async function listRoles(params: { search?: string } = {}): Promise<{ data: RoleResponse[]; count: number }> {
  return listRolesUseCase.execute(params)
}

export async function getRole(id: string): Promise<RoleResponse> {
  return getRoleUseCase.execute(id)
}

export async function createRole(input: unknown): Promise<RoleResponse> {
  return createRoleUseCase.execute(input)
}

export async function updateRole(id: string, input: unknown): Promise<RoleResponse> {
  return updateRoleUseCase.execute(id, input)
}

export async function deleteRole(id: string): Promise<{ deleted: boolean; affectedUsers: number }> {
  return deleteRoleUseCase.execute(id)
}

export async function toggleRoleStatus(id: string): Promise<RoleResponse> {
  return toggleRoleStatusUseCase.execute(id)
}

export async function getRolePermissionsByName(name: string): Promise<RoleResponse> {
  return getRolePermissionsUseCase.execute(name)
}

export async function updateRolePermissionsByName(name: string, permissions: unknown) {
  return updateRolePermissionsUseCase.execute(name, permissions)
}

// Re-export types for convenience
export type { RoleResponse } from "../../application/ports/role-repository"
