import { logger } from "@/lib/server/logger";
import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { isNotificationNotFoundError } from "@/modules/notifications/domain/notification"
import {
  markReadNotificationWithPrisma,
  deleteNotificationWithPrisma,
} from "@/modules/notifications/interface/api/notifications"
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth(req)
    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params

    await markReadNotificationWithPrisma(id, session.user.id)

    return NextResponse.json({ success: true })
  } catch (error) {
    if (isNotificationNotFoundError(error)) {
      return NextResponse.json({ error: "NotificaciÃ³n no encontrada" }, { status: 404 })
    }
    if (error instanceof Error && error.message === "No autorizado") {
      return NextResponse.json({ error: "No autorizado" }, { status: 403 })
    }
    logger.error("Error marking notification as read:", error)
    return NextResponse.json(
      { error: "Error al marcar notificaciÃ³n como leÃ­da" },
      { status: 500 }
    )
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth(req)
    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params

    await deleteNotificationWithPrisma(id, session.user.id)

    return NextResponse.json({ success: true })
  } catch (error) {
    if (isNotificationNotFoundError(error)) {
      return NextResponse.json({ error: "NotificaciÃ³n no encontrada" }, { status: 404 })
    }
    if (error instanceof Error && error.message === "No autorizado") {
      return NextResponse.json({ error: "No autorizado" }, { status: 403 })
    }
    logger.error("Error deleting notification:", error)
    return NextResponse.json(
      { error: "Error al eliminar notificaciÃ³n" },
      { status: 500 }
    )
  }
}