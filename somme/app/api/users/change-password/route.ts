import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { changeUserPasswordWithPrisma } from "@/modules/users/interface/api/users"
import { logger } from "@/lib/server/logger"

export async function POST(request: NextRequest) {
  try {
    const session = await auth(request)
    if (!session?.user?.id) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 })
    }

    const body = await request.json()
    const { currentPassword, newPassword } = body

    if (!currentPassword || !newPassword) {
      return NextResponse.json(
        { error: "La contrasena actual y la nueva son requeridas" },
        { status: 400 },
      )
    }

    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[a-zA-Z\d@$!%*?&]{8,}$/
    if (!passwordRegex.test(newPassword)) {
      return NextResponse.json(
        {
          error:
            "La nueva contrasena debe tener al menos 8 caracteres, una mayuscula, una minuscula y un numero",
        },
        { status: 400 },
      )
    }

    await changeUserPasswordWithPrisma(
      session.user.id,
      currentPassword,
      newPassword,
    )

    const response = NextResponse.json({
      message: "Contrasena cambiada exitosamente. Vuelve a iniciar sesion.",
      requiresReauth: true,
    })

    response.cookies.set("sessionId", "", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      expires: new Date(0),
      path: "/",
    })

    logger.info("security.auth.password_changed", { userId: session.user.id })
    return response
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Error al cambiar la contrasena"
    const status = message.includes("incorrecta") ? 400 : 500
    logger.error("security.auth.password_change_failed", { status, message })
    return NextResponse.json({ error: message }, { status })
  }
}
