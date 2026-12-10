import { requirePermission, isPermissionError } from "@/lib/api-permissions";
import { type NextRequest, NextResponse } from "next/server"
import { toggleRoleStatus } from "@/modules/roles/interface/api/roles"
import { isRoleNotFoundError, isRoleValidationError } from "@/modules/roles/domain/role"

export async function PATCH(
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

    if (!id || id === "undefined") {
      return NextResponse.json({ error: "ID de rol requerido" }, { status: 400 })
    }

    const role = await toggleRoleStatus(id)

    return NextResponse.json({
      message: `Rol ${role.status === "active" ? "activado" : "desactivado"} exitosamente`,
      role: role,
    })
  } catch (error) {
    if (isRoleNotFoundError(error)) {
      return NextResponse.json({ error: error.message }, { status: 404 })
    }
    if (isRoleValidationError(error) && error.code === "FORBIDDEN") {
      return NextResponse.json({ error: error.message }, { status: 403 })
    }

    const errorMessage = error instanceof Error ? error.message : "Error desconocido"
    const errorCode =
      error instanceof Error && "code" in error
        ? (error as Error & { code?: string }).code
        : "UNKNOWN_ERROR";

    // If the error is because the field doesn't exist
    if (errorCode === "P2009" || errorMessage.includes("Unknown field")) {
      return NextResponse.json(
        {
          error: "El campo 'status' no existe en la base de datos. Por favor, ejecuta las migraciones.",
          code: errorCode,
        },
        { status: 500 }
      )
    }

    return NextResponse.json(
      {
        error: "Internal server error",
        message: errorMessage,
        code: errorCode,
      },
      { status: 500 }
    )
  }
}
