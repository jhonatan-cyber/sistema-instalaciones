import { NextRequest, NextResponse } from "next/server"
import { sendUpcomingReminders } from "@/modules/installations/infrastructure/services/InstallationReminderService"

/**
 * Cron endpoint para enviar recordatorios de instalaciones próximas.
 *
 * Llamar cada 5 minutos desde un cron externo (Vercel Cron, cron-job.org, etc.)
 * con el header `Authorization: Bearer <CRON_SECRET>`
 */
export async function GET(request: NextRequest) {
  // Protección con secreto compartido
  const authHeader = request.headers.get("authorization")
  const expectedSecret = process.env.CRON_SECRET

  if (!expectedSecret) {
    return NextResponse.json(
      { error: "CRON_SECRET no configurado en el servidor" },
      { status: 500 },
    )
  }

  if (!authHeader || authHeader !== `Bearer ${expectedSecret}`) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 })
  }

  try {
    const result = await sendUpcomingReminders()
    return NextResponse.json({
      success: true,
      ...result,
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : "Error desconocido"
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
