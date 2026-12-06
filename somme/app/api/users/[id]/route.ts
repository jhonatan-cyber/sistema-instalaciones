import { type NextRequest, NextResponse } from "next/server"
import { requirePermission, isPermissionError } from "@/lib/api-permissions"
import {
  deleteManagedUserWithPrisma,
  getUserWithPrisma,
  updateManagedUserWithPrisma,
} from "@/modules/users/interface/api/users"
import {
  isUserAlreadyExistsError,
  isUserDomainError,
  isUserNotFoundError,
} from "@/modules/users/domain/user"

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> | { id: string } },
) {
  try {
    const permissionCheck = await requirePermission(request, "users", "view")
    if (isPermissionError(permissionCheck)) return permissionCheck

    const resolvedParams = params instanceof Promise ? await params : params
    const user = await getUserWithPrisma(resolvedParams.id)
    return NextResponse.json(user)
  } catch (error) {
    if (isUserNotFoundError(error)) {
      return NextResponse.json({ error: "Usuario no encontrado" }, { status: 404 })
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> | { id: string } },
) {
  try {
    const permissionCheck = await requirePermission(request, "users", "edit")
    if (isPermissionError(permissionCheck)) return permissionCheck

    const resolvedParams = params instanceof Promise ? await params : params
    const body = await request.json()

    const updatedUser = await updateManagedUserWithPrisma(resolvedParams.id, body)
    return NextResponse.json(updatedUser)
  } catch (error) {
    if (isUserAlreadyExistsError(error)) {
      return NextResponse.json({ error: "Ya existe otro usuario con ese CI o Email" }, { status: 409 })
    }
    if (isUserDomainError(error)) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }
    if (isUserNotFoundError(error)) {
      return NextResponse.json({ error: "Usuario no encontrado" }, { status: 404 })
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> | { id: string } },
) {
  try {
    const permissionCheck = await requirePermission(request, "users", "delete")
    if (isPermissionError(permissionCheck)) return permissionCheck

    const resolvedParams = params instanceof Promise ? await params : params
    await deleteManagedUserWithPrisma(resolvedParams.id)

    return NextResponse.json({
      message: "Usuario eliminado exitosamente junto con todos sus datos asociados",
    })
  } catch (error) {
    if (isUserNotFoundError(error)) {
      return NextResponse.json({ error: "Usuario no encontrado" }, { status: 404 })
    }
    return NextResponse.json({ error: "Error al eliminar usuario" }, { status: 500 })
  }
}
