import { logger } from "@/lib/server/logger";
/**
 * InstallationReminderService - Recordatorios para instalaciones programadas
 * Migrated from lib/installation-reminders.ts
 *
 * Estrategia dual:
 * 1. setTimeout (inmediato) → funciona con PM2, proceso persistente
 * 2. Cron endpoint   (respaldo) → para cubrir reinicios del servidor
 */
import { prisma } from "@/lib/prisma"
import {
  createNotificationWithPrisma,
} from "@/modules/notifications/interface/api/notifications"

const DEFAULT_MINUTES_BEFORE = 30
const REMINDER_CHECK_INTERVAL_MINUTES = 5

/**
 * Programa un recordatorio vía setTimeout para una instalación.
 * Se llama después de crear la instalación.
 */
export function scheduleInstallationReminder(
  installationId: string,
  scheduledAt: Date,
  minutesBefore: number = DEFAULT_MINUTES_BEFORE,
): void {
  const reminderTime = new Date(scheduledAt.getTime() - minutesBefore * 60 * 1000)
  const now = Date.now()
  const delay = reminderTime.getTime() - now

  // Si el recordatorio ya pasó (instalación en menos de X min), no programar
  if (delay <= 0) {
    logger.info(
      `[Reminders] Instalación ${installationId} está a menos de ${minutesBefore} min, omitiendo setTimeout`,
    )
    return
  }

  const delayMinutes = Math.round(delay / 60000)
  logger.info(
    `[Reminders] Recordatorio para instalación ${installationId} en ${delayMinutes} min (${reminderTime.toISOString()})`,
  )

  setTimeout(() => {
    sendSingleReminder(installationId).catch((err) => {
      logger.error(`[Reminders] Error enviando recordatorio para ${installationId}:`, err)
    })
  }, delay)
}

/**
 * Envía un recordatorio para una instalación específica.
 */
async function sendSingleReminder(installationId: string): Promise<void> {
  const installation = await prisma.installation.findUnique({
    where: { id: installationId },
    select: {
      id: true,
      clientName: true,
      clientAddress: true,
      scheduledAt: true,
      timeStart: true,
      timeEnd: true,
      serviceType: true,
      status: true,
      vehicleId: true,
      vehicle: {
        select: {
          placa: true,
          operators: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
            },
          },
        },
      },
      installers: {
        include: {
          installer: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
            },
          },
        },
      },
    },
  })

  if (!installation || !installation.vehicleId || !installation.vehicle) {
    return
  }

  // No enviar recordatorio si la instalación ya no está pendiente
  if (installation.status !== "pendiente" && installation.status !== "en-progreso") {
    return
  }

  const operadores = installation.vehicle.operators

  if (!operadores.length) return

  const fecha = installation.scheduledAt.toLocaleDateString("es-BO", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })

  const horario =
    installation.timeStart && installation.timeEnd
      ? `${installation.timeStart} - ${installation.timeEnd}`
      : "Horario no especificado"

  const tipoServicio = installation.serviceType === "maintenance" ? "Mantenimiento" : "Instalación"

  const payload = {
    title: `⏰ Recordatorio: ${tipoServicio} en ${DEFAULT_MINUTES_BEFORE} min`,
    body: [
      `👤 Cliente: ${installation.clientName}`,
      `📅 Fecha: ${fecha}`,
      `⏰ Horario: ${horario}`,
      installation.clientAddress ? `📍 Dirección: ${installation.clientAddress}` : null,
    ]
      .filter(Boolean)
      .join("\n"),
    type: "installation_reminder" as const,
    link: `/installations/${installation.id}`,
    data: {
      installationId: installation.id,
      vehicleId: installation.vehicleId,
      clientName: installation.clientName,
    },
  }

  await Promise.allSettled(
    operadores.map((op) =>
      createNotificationWithPrisma({
        ...payload,
        userId: op.id,
      }),
    ),
  )

  logger.info(
    `[Reminders] Recordatorio enviado para instalación ${installationId} a ${operadores.length} operadores`,
  )
}

/**
 * Busca instalaciones que empiezan en los próximos minutos y envía recordatorios.
 * Para ser llamado desde un cron job como respaldo.
 */
export async function sendUpcomingReminders(): Promise<{
  processed: number
  remindersSent: number
}> {
  const now = new Date()
  const windowStart = new Date(now.getTime() + REMINDER_CHECK_INTERVAL_MINUTES * 60 * 1000)
  const windowEnd = new Date(windowStart.getTime() + REMINDER_CHECK_INTERVAL_MINUTES * 60 * 1000)

  const upcomingInstallations = await prisma.installation.findMany({
    where: {
      status: { in: ["pendiente", "en-progreso"] },
      vehicleId: { not: null },
      scheduledAt: {
        gte: windowStart,
        lte: windowEnd,
      },
    },
    select: { id: true },
  })

  logger.info(
    `[Reminders] Cron: ${upcomingInstallations.length} instalaciones en ventana ${windowStart.toISOString()} - ${windowEnd.toISOString()}`,
  )

  let remindersSent = 0
  for (const inst of upcomingInstallations) {
    try {
      await sendSingleReminder(inst.id)
      remindersSent++
    } catch (err) {
      logger.error(`[Reminders] Error en recordatorio cron para ${inst.id}:`, err)
    }
  }

  return { processed: upcomingInstallations.length, remindersSent }
}
