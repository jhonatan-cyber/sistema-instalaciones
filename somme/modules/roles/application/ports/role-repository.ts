// Repository interfaces for Role module

import type { RoleInput, RoleUpdateInput } from "../../domain/role"

export interface RoleResponse {
  id: string
  name: string
  description: string | null
  status: string
  permissions: string[]
  createdAt: string
  userCount?: number
}

export interface ListRoleRepository {
  list(params: { search?: string }): Promise<{ data: RoleResponse[]; count: number }>
}

export interface GetRoleRepository {
  getById(id: string): Promise<RoleResponse | null>
  getByName(name: string): Promise<RoleResponse | null>
}

export interface CreateRoleRepository {
  create(input: RoleInput): Promise<RoleResponse>
}

export interface UpdateRoleRepository {
  update(id: string, input: RoleUpdateInput): Promise<RoleResponse>
  getById(id: string): Promise<RoleResponse | null>
}

export interface DeleteRoleRepository {
  delete(id: string): Promise<{ deleted: boolean; affectedUsers: number }>
  getById(id: string): Promise<RoleResponse | null>
  countUsersByRoleId(id: string): Promise<number>
}

export interface ToggleRoleRepository {
  toggleStatus(id: string, status: string): Promise<RoleResponse>
  getById(id: string): Promise<RoleResponse | null>
}

export interface GetRolePermissionsRepository {
  getByName(name: string): Promise<RoleResponse | null>
}

export interface UpdateRolePermissionsRepository {
  updatePermissionsByName(name: string, permissions: string[]): Promise<RoleResponse | null>
}
