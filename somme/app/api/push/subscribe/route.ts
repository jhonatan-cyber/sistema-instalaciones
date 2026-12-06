import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { isNotificationDomainError } from "@/modules/notifications/domain/notification"
import { registerPushSubscriptionWithPrisma } from "@/modules/notifications/interface/api/notifications"

export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    const session = await auth(req)

    if (!session?.user?.id) {
      return NextResponse.json(
        {
          success: false,
          message: "Unauthorized",
          error: "No hay sesion activa. Por favor, inicia sesion nuevamente.",
        },
        { status: 401 },
      )
    }

    const body = await req.json()
    const result = await registerPushSubscriptionWithPrisma(body, session.user.id)

    return NextResponse.json(
      {
        success: true,
        message: "Suscripcion guardada exitosamente",
        subscriptionId: result.id,
      },
      { status: 200 },
    )
  } catch (error) {
    if (error instanceof SyntaxError) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid JSON",
          error: "El formato de los datos enviados es invalido",
        },
        { status: 400 },
      )
    }

    if (isNotificationDomainError(error)) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid subscription data",
          error: error.message,
        },
        { status: 400 },
      )
    }

    const errorMessage = error instanceof Error ? error.message : "Error procesando la solicitud"
    return NextResponse.json(
      {
        success: false,
        message: "Internal Server Error",
        error: process.env.NODE_ENV === "development" ? errorMessage : "Error procesando la solicitud",
      },
      { status: 500 },
    )
  }
}
