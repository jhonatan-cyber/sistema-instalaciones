import { logger } from "@/lib/server/logger";
import { NextResponse, type NextRequest } from "next/server"
import {
  AVAILABLE_ACTIONS,
  AVAILABLE_MODULES,
  MODULE_ACTIONS,
  DEFAULT_PERMISSIONS,
} from "../route"
import { isAdministratorRoleName, RolePermissionError } from "@/modules/roles/domain/permissions"
import { requirePermission, isPermissionError } from "@/lib/api-permissions"
import {
  getRolePermissionsByName,
  updateRolePermissionsByName,
} from "@/modules/roles/interface/api/roles"
import {
  RoleNotFoundError,
  RoleValidationError,
} from "@/modules/roles/domain/role"
export async function GET(
  request: Request,
  { params }: { params: Promise<{ roleName: string }> },
) {
  try {
    const permissionCheck = await requirePermission(request as unknown as NextRequest, "permissions", "view")
    if (isPermissionError(permissionCheck)) {
      return permissionCheck
    }

    const { roleName: rawRoleName } = await params
    const roleName = decodeURIComponent(rawRoleName)
    const role = await getRolePermissionsByName(roleName)

    return NextResponse.json({
      roleName: role.name,
      permissions: isAdministratorRoleName(role.name) ? DEFAULT_PERMISSIONS.admin : role.permissions,
      availableModules: AVAILABLE_MODULES,
      availableActions: AVAILABLE_ACTIONS,
      moduleActions: MODULE_ACTIONS,
    })
  } catch (error) {
    if (error instanceof RoleNotFoundError) {
      return NextResponse.json({ error: "Rol no encontrado" }, { status: 404 })
    }
    if (error instanceof RoleValidationError || error instanceof RolePermissionError) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }

    logger.error("Error fetching role permissions:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ roleName: string }> },
) {
  try {
    const permissionCheck = await requirePermission(request as unknown as NextRequest, "permissions", "edit")
    if (isPermissionError(permissionCheck)) {
      return permissionCheck
    }

    const { roleName: rawRoleName } = await params
    const roleName = decodeURIComponent(rawRoleName)
    if (isAdministratorRoleName(roleName)) {
      return NextResponse.json(
        { error: "El rol Administrador tiene acceso completo y sus permisos no se pueden modificar." },
        { status: 403 },
      )
    }

    const body = await request.json()
    const result = await updateRolePermissionsByName(roleName, body.permissions)

    return NextResponse.json({
      message: "Permisos actualizados exitosamente",
      roleName: result.role.name,
      permissions: result.role.permissions,
      synchronizedPermissions: result.synchronizedPermissions,
    })
  } catch (error) {
    if (error instanceof RoleNotFoundError) {
      return NextResponse.json({ error: "Rol no encontrado" }, { status: 404 })
    }
    if (error instanceof RolePermissionError) {
      return NextResponse.json({ error: error.message }, { status: error.code === "PROTECTED_ROLE" ? 403 : 400 })
    }
    if (error instanceof RoleValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }

    logger.error("Error updating role permissions:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
