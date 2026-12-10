export type PermissionMatrix = Record<string, string[]>

export function getAllPermissionIds(moduleIds: string[], moduleActions: PermissionMatrix): string[] {
  return moduleIds.flatMap((moduleId) =>
    (moduleActions[moduleId] ?? []).map((action) => `${moduleId}:${action}`),
  )
}

export function togglePermission(permissions: string[], permission: string): string[] {
  return permissions.includes(permission)
    ? permissions.filter((item) => item !== permission)
    : [...permissions, permission]
}

export function toggleModulePermissions(
  permissions: string[],
  moduleId: string,
  actions: string[],
): string[] {
  const modulePermissions = actions.map((action) => `${moduleId}:${action}`)
  const allSelected = modulePermissions.length > 0 && modulePermissions.every((permission) => permissions.includes(permission))
  const remainingPermissions = permissions.filter((permission) => !permission.startsWith(`${moduleId}:`))

  return allSelected ? remainingPermissions : [...remainingPermissions, ...modulePermissions]
}

export function toggleAllPermissions(permissions: string[], availablePermissions: string[]): string[] {
  const allSelected = availablePermissions.length > 0 && availablePermissions.every((permission) => permissions.includes(permission))
  return allSelected ? [] : [...availablePermissions]
}

export function arePermissionsEqual(left: string[], right: string[]): boolean {
  if (left.length !== right.length) return false
  const rightPermissions = new Set(right)
  return new Set(left).size === rightPermissions.size && left.every((permission) => rightPermissions.has(permission))
}

export function isAdministratorRoleName(roleName: string | null | undefined): boolean {
  const normalizedRole = roleName?.trim().toLocaleLowerCase()
  return normalizedRole === "admin" || normalizedRole === "administrador"
}

export function canEditRolePermissions(access: { edit: boolean }, targetRoleName: string | null): boolean {
  return access.edit && !isAdministratorRoleName(targetRoleName)
}

export function getPermissionManagementAccess(
  roles: { name: string; permissions?: string[] | null }[],
  userRole: string | null,
) {
  const normalizedRole = userRole?.trim().toLocaleLowerCase()
  if (isAdministratorRoleName(normalizedRole)) {
    return { view: true, edit: true }
  }

  const role = roles.find(({ name }) => name.trim().toLocaleLowerCase() === normalizedRole)
  const permissions = new Set(role?.permissions ?? [])
  return {
    view: permissions.has("permissions:view"),
    edit: permissions.has("permissions:edit"),
  }
}