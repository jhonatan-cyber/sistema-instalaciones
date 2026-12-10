import { logger } from "@/lib/server/logger";
import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"import { markAllNotificationsAsReadWithPrisma } from "@/modules/notifications/interface/api/notifications"export async function POST(req: NextRequest) {
  try {
    const session = await auth(req)
    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    await markAllNotificationsAsReadWithPrisma(session.user.id)

    return NextResponse.json({ success: true })
  } catch (error) {
    logger.error("Error marking all notifications as read:", error)
    return NextResponse.json(
      { error: "Error al marcar notificaciones como leÃ­das" },
      { status: 500 },
    )
  }
}
