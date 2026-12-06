import { requirePermission, isPermissionError } from "@/lib/api-permissions";
import { type NextRequest, NextResponse } from "next/server"
import {
  getRole,
  updateRole,
  deleteRole,
} from "@/modules/roles/interface/api/roles"
import {
  isRoleValidationError,
  isRoleNotFoundError,
  isRoleInUseError,
  isRoleAlreadyExistsError,
} from "@/modules/roles/domain/role"

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> | { id: string } },
) {
  const access = await requirePermission(request, "roles", "view");
  if (isPermissionError(access)) return access;

  try {
    let id: string
    if (params instanceof Promise) {
      const resolvedParams = await params
      id = resolvedParams.id
    } else {
      id = params.id
    }

    if (!id) {
      return NextResponse.json({ error: "ID de rol requerido" }, { status: 400 })
    }

    const role = await getRole(id)

    return NextResponse.json(role)
  } catch (error) {
    if (isRoleNotFoundError(error)) {
      return NextResponse.json({ error: error.message }, { status: 404 })
    }

    const errorMessage = error instanceof Error ? error.message : "Error desconocido"

    return NextResponse.json(
      { error: "Internal server error", message: errorMessage },
      { status: 500 }
    )
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> | { id: string } },
) {
  const access = await requirePermission(request, "roles", "edit");
  if (isPermissionError(access)) return access;

  try {
    let id: string
    if (params instanceof Promise) {
      const resolvedParams = await params
      id = resolvedParams.id
    } else {
      id = params.id
    }

    if (!id) {
      return NextResponse.json({ error: "ID de rol requerido" }, { status: 400 })
    }

    const body = await request.json()

    const role = await updateRole(id, body)

    return NextResponse.json(role)
  } catch (error) {
    if (isRoleNotFoundError(error)) {
      return NextResponse.json({ error: error.message }, { status: 404 })
    }

    if (isRoleValidationError(error) || isRoleAlreadyExistsError(error)) {
      return NextResponse.json(
        { error: error.message },
        { status: isRoleValidationError(error) && error.code === "FORBIDDEN" ? 403 : 400 }
      )
    }

    const errorMessage = error instanceof Error ? error.message : "Error desconocido"

    return NextResponse.json(
      { error: "Internal server error", message: errorMessage },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> | { id: string } },
) {
  const access = await requirePermission(request, "roles", "delete");
  if (isPermissionError(access)) return access;

  try {
    let id: string
    if (params instanceof Promise) {
      const resolvedParams = await params
      id = resolvedParams.id
    } else {
      id = params.id
    }

    if (!id) {
      return NextResponse.json({ error: "ID de rol requerido" }, { status: 400 })
    }

    const result = await deleteRole(id)

    return NextResponse.json({
      message: "Rol eliminado exitosamente",
      affectedUsers: result.affectedUsers,
      usersUpdated: result.affectedUsers > 0,
      usersDeactivated: result.affectedUsers > 0,
    })
  } catch (error) {
    if (isRoleNotFoundError(error)) {
      return NextResponse.json({ error: error.message }, { status: 404 })
    }

    if (isRoleInUseError(error)) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: 409 }
      )
    }

    if (isRoleValidationError(error)) {
      return NextResponse.json(
        { error: error.message },
        { status: 403 }
      )
    }

    const errorMessage = error instanceof Error ? error.message : "Error desconocido"

    return NextResponse.json(
      { error: "Internal server error", message: errorMessage },
      { status: 500 }
    )
  }
}
