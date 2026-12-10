import type { NextRequest } from "next/server"
import { checkPermission, isPermissionError, requirePermission } from "@/lib/api-permissions"
import { isAdministratorRoleName } from "@/modules/roles/domain/permissions"

export async function requireMobileProductPermission(
  request: NextRequest,
  action: "create" | "edit" | "delete",
) {
  const inventoryAccess = await requirePermission(request, "inventory", action)
  if (!isPermissionError(inventoryAccess)) return inventoryAccess
  if (inventoryAccess.status === 401) return inventoryAccess

  return requirePermission(request, "products", action)
}

export async function requireMobileProductWritePermission(request: NextRequest) {
  const createAccess = await requireMobileProductPermission(request, "create")
  if (!isPermissionError(createAccess) || createAccess.status === 401) return createAccess

  return requireMobileProductPermission(request, "edit")
}

export async function getMobileProductPermissions(userId: string, userRole?: string) {
  const [inventoryCreate, productsCreate, inventoryEdit, productsEdit, inventoryDelete, productsDelete, kardex] =
    await Promise.all([
      checkPermission(userId, "inventory", "create"),
      checkPermission(userId, "products", "create"),
      checkPermission(userId, "inventory", "edit"),
      checkPermission(userId, "products", "edit"),
      checkPermission(userId, "inventory", "delete"),
      checkPermission(userId, "products", "delete"),
      checkPermission(userId, "inventory", "view"),
    ])

  return {
    create: inventoryCreate || productsCreate,
    edit: inventoryEdit || productsEdit,
    delete: isAdministratorRoleName(userRole) && (inventoryDelete || productsDelete),
    kardex,
  }
}