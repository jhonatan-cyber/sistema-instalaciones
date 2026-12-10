import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import {
  getCurrentUserProfileWithPrisma,
  updateCurrentUserProfileWithPrisma,
} from "@/modules/users/interface/api/users"
import {
  isUserAlreadyExistsError,
  isUserDomainError,
  isUserNotFoundError,
} from "@/modules/users/domain/user"

export async function PATCH(request: NextRequest) {
  try {
    const session = await auth(request)
    if (!session?.user?.id) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 })
    }

    const body = await request.json()
    const updatedUser = await updateCurrentUserProfileWithPrisma(session.user.id, body)

    return NextResponse.json(updatedUser)
  } catch (error) {
    if (isUserAlreadyExistsError(error)) {
      return NextResponse.json({ error: "Ya existe un usuario con ese CI o Email" }, { status: 400 })
    }
    if (isUserDomainError(error)) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }
    if (isUserNotFoundError(error)) {
      return NextResponse.json({ error: "Usuario no encontrado" }, { status: 404 })
    }

    return NextResponse.json({ error: "Error al actualizar el perfil" }, { status: 500 })
  }
}

export async function GET(request: NextRequest) {
  try {
    const session = await auth(request)
    if (!session?.user?.id) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 })
    }

    const user = await getCurrentUserProfileWithPrisma(session.user.id)
    return NextResponse.json(user)
  } catch (error) {
    if (isUserNotFoundError(error)) {
      return NextResponse.json({ error: "Usuario no encontrado" }, { status: 404 })
    }

    return NextResponse.json({ error: "Error al obtener el perfil" }, { status: 500 })
  }
}
