import { logger } from "@/lib/server/logger";
import { NextRequest, NextResponse } from "next/server"
import { requirePermission, isPermissionError } from "@/lib/api-permissions"
import {
  listUsersWithPrisma,
  createUserWithPrisma,
} from "@/modules/users/interface/api/users"
import { isUserDomainError, isUserNotFoundError, isUserAlreadyExistsError, UserValidationError } from "@/modules/users/domain/user"
export async function GET(request: NextRequest) {
  try {
    // Verificar permiso de lectura
    const permissionCheck = await requirePermission(request, "users", "view")
    if (isPermissionError(permissionCheck)) {
      return permissionCheck
    }

    const search = request.nextUrl.searchParams.get("search") || undefined
    const users = await listUsersWithPrisma(search)

    return NextResponse.json(users)
  } catch (error) {
    logger.error("Error listing users:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    // Verificar permiso de crear
    const permissionCheck = await requirePermission(request, "users", "create")
    if (isPermissionError(permissionCheck)) {
      return permissionCheck
    }

    const body = await request.json()

    try {
      const newUser = await createUserWithPrisma(body)

      return NextResponse.json(newUser, { status: 201 })
    } catch (error) {
      if (isUserAlreadyExistsError(error)) {
        return NextResponse.json(
          { error: "Ya existe un usuario con ese CI o Email" },
          { status: 409 },
        )
      }
      if (isUserDomainError(error)) {
        return NextResponse.json(
          { error: error.message },
          { status: 400 },
        )
      }
      throw error
    }
  } catch (error) {
    logger.error("Error creating user:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}