import { NextResponse } from "next/server"
import { requirePermission, isPermissionError } from "@/lib/api-permissions";
import { updateRolePermissionsByName } from "@/modules/roles/interface/api/roles";
import {
  RoleValidationError,
  RoleNotFoundError,
} from "@/modules/roles/domain/role";
import {
  AVAILABLE_MODULES,
  AVAILABLE_ACTIONS,
  MODULE_ACTIONS,
  DEFAULT_PERMISSIONS,
  createPermission,
  isAdministratorRoleName,
  parsePermission,
  RolePermissionError,
} from "@/modules/roles/domain/permissions"

export {
  AVAILABLE_MODULES,
  AVAILABLE_ACTIONS,
  MODULE_ACTIONS,
  DEFAULT_PERMISSIONS,
  createPermission,
  parsePermission,
}

export async function GET(request: Request) {
  const access = await requirePermission(request, "permissions", "view");
  if (isPermissionError(access)) return access;
  try {
    return NextResponse.json({
      modules: AVAILABLE_MODULES,
      actions: AVAILABLE_ACTIONS,
      moduleActions: MODULE_ACTIONS,
      defaultPermissions: DEFAULT_PERMISSIONS,
    })
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(request: Request) {
  const access = await requirePermission(request, "permissions", "edit");
  if (isPermissionError(access)) return access;
  try {
    const body = await request.json()
    const { roleName, permissions } = body

    if (
      typeof roleName !== "string" ||
      !roleName.trim() ||
      !Array.isArray(permissions)
    ) {
      return NextResponse.json(
        { error: "roleName y permissions son requeridos" },
        { status: 400 },
      )
    }

    if (isAdministratorRoleName(roleName)) {
      return NextResponse.json(
        { error: "El rol Administrador tiene acceso completo y sus permisos no se pueden modificar." },
        { status: 403 },
      )
    }

    const result = await updateRolePermissionsByName(roleName, permissions);
    return NextResponse.json({
      message: "Permisos actualizados exitosamente",
      roleName,
      ...result,
    });
  } catch (error) {
    if (error instanceof RoleValidationError)
      return NextResponse.json({ error: error.message }, { status: 400 });
    if (error instanceof RolePermissionError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.code === "PROTECTED_ROLE" ? 403 : 400 },
      )
    }
    if (error instanceof RoleNotFoundError)
      return NextResponse.json({ error: error.message }, { status: 404 });
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
