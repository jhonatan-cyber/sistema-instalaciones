import { logger } from "@/lib/server/logger";
import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import {
  listNotificationsWithPrisma,
  createNotificationWithPrisma,
} from "@/modules/notifications/interface/api/notifications"
export async function GET(req: NextRequest) {
  try {
    const session = await auth(req)
    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { searchParams } = new URL(req.url)
    const unreadOnly = searchParams.get("unreadOnly") === "true"
    const limit = parseInt(searchParams.get("limit") || "50")
    const offset = parseInt(searchParams.get("offset") || "0")

    const result = await listNotificationsWithPrisma({
      userId: session.user.id,
      limit,
      offset,
      unreadOnly,
    })

    return NextResponse.json(result)
  } catch (error) {
    logger.error("Error fetching notifications:", error)
    return NextResponse.json(
      { error: "Error al obtener notificaciones" },
      { status: 500 }
    )
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth(req)
    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await req.json()
    const { userId, title, body: notificationBody, type, link, data } = body

    if (!userId || !title || !notificationBody || !type) {
      return NextResponse.json(
        { error: "Faltan campos requeridos" },
        { status: 400 }
      )
    }

    const notification = await createNotificationWithPrisma({
      userId,
      title,
      body: notificationBody,
      type,
      link,
      data,
    })

    return NextResponse.json(notification, { status: 201 })
  } catch (error) {
    logger.error("Error creating notification:", error)
    return NextResponse.json(
      { error: "Error al crear notificaciÃ³n" },
      { status: 500 }
    )
  }
}