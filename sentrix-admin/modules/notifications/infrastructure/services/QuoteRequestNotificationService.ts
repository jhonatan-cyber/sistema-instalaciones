import { logger } from "@/lib/server/logger";
/**
 * QuoteRequestNotificationService - Email and notification logic for quote requests
 * Migrated from lib/notifications/quote-request-notifications.ts
 */
import { prisma } from "@/lib/prisma"
import type { Prisma } from "@prisma/client"
export interface NotificationData {
  requestId: string
  requestCode: string
  customerEmail: string
  customerName: string
  oldStatus?: string
  newStatus: string
  statusNotes?: string
  processedBy?: {
    firstName: string
    lastName: string
  }
  quotationId?: string
}

export async function sendStatusChangeEmail(data: NotificationData) {
  try {
    const request = await prisma.storeQuotationRequest.findUnique({
      where: { id: data.requestId },
      include: {
        items: true,
        processedBy: true,
      }
    })

    if (!request) {
      throw new Error("Request not found")
    }

    const emailContent = generateEmailContent(request, data.newStatus, data.statusNotes)

    logger.info(`[EMAIL_NOTIFICATION] Status change email prepared:`, {
      to: data.customerEmail,
      subject: emailContent.subject,
      template: 'quote-request-status-change',
      data: {
        requestCode: data.requestCode,
        customerName: data.customerName,
        newStatus: data.newStatus,
        statusNotes: data.statusNotes,
        processedBy: data.processedBy,
        hasQuotation: !!data.quotationId
      }
    })

    return { success: true, messageId: `mock_${Date.now()}` }
  } catch (error) {
    logger.error("Error sending status change email:", error)
    throw error
  }
}

type EmailRequestShape = {
  code: string
  customerName: string
  processedBy?: { firstName: string; lastName: string } | null
  quotationId?: string | null
  createdAt: Date
  items: Array<{ subtotal: number | Prisma.Decimal }>
}

function generateEmailContent(request: EmailRequestShape, newStatus: string, statusNotes?: string) {
  const statusMessages: Record<string, { subject: string; title: string; message: string; nextSteps: string }> = {
    new: {
      subject: `Hemos recibido tu solicitud ${request.code}`,
      title: "Solicitud Recibida",
      message: "Gracias por tu interés. Hemos recibido tu solicitud y nuestro equipo la está revisando.",
      nextSteps: "Te contactaremos pronto con más detalles sobre tu cotización."
    },
    in_progress: {
      subject: `Actualización sobre tu solicitud ${request.code}`,
      title: "Solicitud en Proceso",
      message: "Tu solicitud está siendo gestionada por nuestro equipo comercial.",
      nextSteps: "Te enviaremos una cotización formal pronto con los detalles de los productos y precios."
    },
    closed: {
      subject: `Tu solicitud ${request.code} ha sido completada`,
      title: "Solicitud Completada",
      message: "Tu solicitud ha sido procesada y completada.",
      nextSteps: "Gracias por tu interés en nuestros productos. Esperamos poder atenderte pronto."
    }
  }

  const statusInfo = statusMessages[newStatus] || statusMessages.new

  return {
    subject: statusInfo.subject,
    templateData: {
      customerName: request.customerName,
      requestCode: request.code,
      statusTitle: statusInfo.title,
      statusMessage: statusInfo.message,
      nextSteps: statusInfo.nextSteps,
      statusNotes: statusNotes,
      processedBy: request.processedBy,
      hasQuotation: !!request.quotationId,
      items: request.items,
      total: request.items.reduce((sum: number, item: { subtotal: number | Prisma.Decimal }) => sum + Number(item.subtotal), 0),
      createdAt: request.createdAt
    }
  }
}

export async function sendQuotationGeneratedEmail(data: NotificationData) {
  try {
    const [request, quotation] = await prisma.$transaction([
      prisma.storeQuotationRequest.findUnique({
        where: { id: data.requestId },
        include: { items: true }
      }),
      prisma.quotation.findUnique({
        where: { id: data.quotationId }
      }),
    ])

    if (!request || !data.quotationId) {
      throw new Error("Quotation not found")
    }

    if (!quotation) {
      throw new Error("Quotation not found")
    }

    logger.info(`[EMAIL_NOTIFICATION] Quotation generated email prepared:`, {
      to: data.customerEmail,
      subject: `¡Tu cotización ${quotation.id} está lista!`,
      template: 'quotation-generated',
      data: {
        requestCode: data.requestCode,
        quotationId: quotation.id,
        customerName: data.customerName,
        total: quotation.total,
        validUntil: quotation.validUntil,
        items: request.items
      }
    })

    return { success: true, messageId: `mock_quotation_${Date.now()}` }
  } catch (error) {
    logger.error("Error sending quotation generated email:", error)
    throw error
  }
}

export async function logNotificationEvent(data: {
  type: 'email_sent' | 'email_failed' | 'status_changed'
  requestId: string
  details: unknown
}) {
  try {
    logger.info(`[NOTIFICATION_LOG] ${data.type}:`, {
      requestId: data.requestId,
      timestamp: new Date().toISOString(),
      details: data.details
    })
  } catch (error) {
    logger.error("Error logging notification event:", error)
  }
}
