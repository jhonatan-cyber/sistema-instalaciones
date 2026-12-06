import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { isNotificationDomainError } from "@/modules/notifications/domain/notification"
import { sendDirectPushWithPrisma } from "@/modules/notifications/interface/api/notifications"

export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    const session = await auth(req)
    if (!session?.user?.id) {
      return NextResponse.json(
        {
          success: false,
          message: "Unauthorized",
          error: "Sesion no valida o usuario no autenticado",
        },
        { status: 401 },
      )
    }

    const body = await req.json()
    const result = await sendDirectPushWithPrisma(body)

    if (!result.success) {
      return NextResponse.json(
        {
          success: false,
          message: "Notification Send Failed",
          error: `Solo ${result.sent} de las suscripciones recibieron la notificacion. Razon: ${result.reason || "Error desconocido"}`,
        },
        { status: 500 },
      )
    }

    return NextResponse.json(
      {
        success: true,
        message: `Notificacion enviada exitosamente a ${result.sent} dispositivo(s)`,
        notificationId: result.notificationId,
      },
      { status: 200 },
    )
  } catch (error) {
    if (error instanceof SyntaxError) {
      return NextResponse.json(
        {
          success: false,
          message: "Bad Request",
          error: "JSON invalido en el body",
        },
        { status: 400 },
      )
    }

    if (isNotificationDomainError(error)) {
      return NextResponse.json(
        {
          success: false,
          message: "Validation Error",
          error: error.message,
        },
        { status: 400 },
      )
    }

    const message = error instanceof Error ? error.message : "Error procesando la solicitud"
    return NextResponse.json(
      {
        success: false,
        message: "Internal Server Error",
        error: process.env.NODE_ENV === "development" ? message : "Error procesando la solicitud",
      },
      { status: 500 },
    )
  }
}
