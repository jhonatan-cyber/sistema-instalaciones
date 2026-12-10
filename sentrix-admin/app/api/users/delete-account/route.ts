import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { deleteOwnAccountWithPrisma } from "@/modules/users/interface/api/users"
import {
  isUserDomainError,
  isUserInvalidPasswordError,
  isUserNotFoundError,
} from "@/modules/users/domain/user"

export async function DELETE(request: NextRequest) {
  try {
    const session = await auth(request)
    const userId = session?.user?.id
    const { password, confirmation } = await request.json()

    if (!userId) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 })
    }

    if (confirmation !== "DELETE_MY_ACCOUNT") {
      return NextResponse.json(
        { error: "Se requiere contrasena y confirmacion correcta" },
        { status: 400 },
      )
    }

    await deleteOwnAccountWithPrisma(userId, password)

    return NextResponse.json({
      success: true,
      message: "Cuenta eliminada exitosamente",
    })
  } catch (error) {
    if (isUserNotFoundError(error)) {
      return NextResponse.json({ error: "Usuario no encontrado" }, { status: 404 })
    }
    if (isUserInvalidPasswordError(error)) {
      return NextResponse.json({ error: "Contrasena incorrecta" }, { status: 401 })
    }
    if (isUserDomainError(error)) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }
    if (error instanceof Error && error.message === "No puedes eliminar el ultimo administrador del sistema") {
      return NextResponse.json({ error: error.message }, { status: 403 })
    }

    const message = error instanceof Error ? error.message : "Error interno del servidor"
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
