import { type NextRequest, NextResponse } from "next/server"
import { requirePermission, isPermissionError } from "@/lib/api-permissions"
import {
  listRoles,
  createRole,
} from "@/modules/roles/interface/api/roles"
import {
  isRoleValidationError,
  isRoleNotFoundError,
  isRoleAlreadyExistsError,
} from "@/modules/roles/domain/role"

export async function GET(request: NextRequest) {
  try {
    // Verificar permiso de lectura
    const permissionCheck = await requirePermission(request, "roles", "view")
    if (isPermissionError(permissionCheck)) {
      return permissionCheck
    }

    // Parse search query if present
    const searchParams = request.nextUrl.searchParams
    const search = searchParams.get("search") || undefined

    const result = await listRoles({ search })

    return NextResponse.json({
      data: result.data,
      pagination: {
        page: 1,
        limit: 10,
        total: result.count,
        totalPages: Math.ceil(result.count / 10),
      },
    })
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Error desconocido"
    const errorStack = error instanceof Error ? error.stack : undefined

    return NextResponse.json(
      {
        error: "Internal server error",
        message: errorMessage,
        ...(process.env.NODE_ENV === "development" && { stack: errorStack }),
      },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    // Verificar permiso de creación
    const permissionCheck = await requirePermission(request, "roles", "create")
    if (isPermissionError(permissionCheck)) {
      return permissionCheck
    }

    const body = await request.json()

    const role = await createRole(body)

    return NextResponse.json(role, { status: 201 })
  } catch (error) {
    if (isRoleValidationError(error) || isRoleAlreadyExistsError(error)) {
      return NextResponse.json(
        { error: error.message },
        { status: 400 }
      )
    }

    const errorMessage = error instanceof Error ? error.message : "Error desconocido"
    const errorStack = error instanceof Error ? error.stack : undefined

    return NextResponse.json(
      {
        error: "Internal server error",
        message: errorMessage,
        ...(process.env.NODE_ENV === "development" && { stack: errorStack }),
      },
      { status: 500 }
    )
  }
}