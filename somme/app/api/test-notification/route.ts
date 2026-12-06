import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { sendTestNotificationWithPrisma } from "@/modules/notifications/interface/api/notifications"

export async function POST(req: NextRequest) {
  try {
    const session = await auth(req)
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const result = await sendTestNotificationWithPrisma(session.user.id)
    return NextResponse.json(result)
  } catch (error) {
    if (error instanceof Error && error.message === "Usuario no encontrado") {
      return NextResponse.json({ error: error.message }, { status: 404 })
    }

    return NextResponse.json(
      {
        error: "Error enviando notificacion",
        details: process.env.NODE_ENV === "development"
          ? error instanceof Error
            ? error.message
            : String(error)
          : undefined,
      },
      { status: 500 },
    )
  }
}
