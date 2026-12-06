import { NextRequest, NextResponse } from "next/server"

import { prisma } from "@/lib/prisma"
import { requirePermission, isPermissionError } from "@/lib/api-permissions"
import { sendStatusChangeEmail, sendQuotationGeneratedEmail, logNotificationEvent } from "@/modules/notifications/infrastructure/services/QuoteRequestNotificationService"

export const dynamic = "force-dynamic"

const ALLOWED_STATUS = new Set(["new", "in_progress", "closed"])

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const permissionCheck = await requirePermission(request, "quotations", "view")
  if (isPermissionError(permissionCheck)) {
    return permissionCheck
  }

  try {
    const { id } = await context.params
    const quoteRequest = await prisma.storeQuotationRequest.findUnique({
      where: { id },
      include: {
        items: true,
        processedBy: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    })

    if (!quoteRequest) {
      return NextResponse.json({ error: "Solicitud no encontrada." }, { status: 404 })
    }

    return NextResponse.json({ data: quoteRequest })
  } catch (error) {
    const timestamp = new Date().toISOString()
    const errorId = Math.random().toString(36).slice(2, 9)
    const { id } = await context.params
    
    // Log error without console.error for production
    const errorDetails = {
      error: error instanceof Error ? {
        name: error.name,
        message: error.message,
        stack: error.stack
      } : error,
      requestId: id,
      userAgent: request.headers.get('user-agent'),
      ip: request.headers.get('x-forwarded-for') || 'unknown'
    }
    
 

    if (error instanceof Error) {
      if (error.message.includes('not found')) {
        return NextResponse.json(
          { 
            error: "Solicitud no encontrada. Verifique el ID e intente nuevamente.",
            errorId,
            retryable: false
          },
          { status: 404 }
        )
      }
      
      if (error.message.includes('database')) {
        return NextResponse.json(
          { 
            error: "Error en la base de datos. Por favor, intente nuevamente.",
            errorId,
            retryable: true
          },
          { status: 503 }
        )
      }
    }

    return NextResponse.json(
      { 
        error: "No se pudo cargar la solicitud. Por favor, contacte al soporte.",
        errorId,
        retryable: false
      },
      { status: 500 }
    )
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const permissionCheck = await requirePermission(request, "quotations", "edit")
  if (isPermissionError(permissionCheck)) {
    return permissionCheck
  }

  try {
    const { id } = await context.params
    const body = (await request.json()) as {
      status?: string
      statusNotes?: string | null
      quotationId?: string | null
    }

    const status = body.status?.trim()
    if (!status || !ALLOWED_STATUS.has(status)) {
      return NextResponse.json(
        { 
          error: `Estado inválido. Estados permitidos: ${Array.from(ALLOWED_STATUS).join(', ')}.`,
          field: "status",
          allowedValues: Array.from(ALLOWED_STATUS)
        },
        { status: 400 }
      )
    }

    // Validación mejorada de datos
    const statusNotes = body.statusNotes?.trim()
    if (statusNotes && statusNotes.length > 1000) {
      return NextResponse.json(
        { 
          error: "Las notas de estado no pueden exceder 1000 caracteres.",
          field: "statusNotes"
        },
        { status: 400 }
      )
    }

    const quotationId = body.quotationId?.trim()
    if (quotationId && quotationId.length > 50) {
      return NextResponse.json(
        { 
          error: "El ID de cotización no es válido.",
          field: "quotationId"
        },
        { status: 400 }
      )
    }

    // Obtener el estado anterior antes de actualizar
    const oldRequest = await prisma.storeQuotationRequest.findUnique({
      where: { id },
      select: { status: true, quotationId: true }
    })

    const updated = await prisma.storeQuotationRequest.update({
      where: { id },
      data: {
        status,
        statusNotes: body.statusNotes?.trim() || null,
        quotationId: body.quotationId?.trim() || null,
        processedByUserId: permissionCheck.userId,
        processedAt: new Date(),
      },
      include: {
        items: true,
        processedBy: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    })

    // Enviar notificaciones si el estado cambió
    if (oldRequest && oldRequest.status !== status) {
      try {
        await sendStatusChangeEmail({
          requestId: updated.id,
          requestCode: updated.code,
          customerEmail: updated.customerEmail,
          customerName: updated.customerName,
          oldStatus: oldRequest.status,
          newStatus: status,
          statusNotes: body.statusNotes?.trim() || undefined,
          processedBy: updated.processedBy ? {
            firstName: updated.processedBy.firstName,
            lastName: updated.processedBy.lastName
          } : undefined,
          quotationId: body.quotationId?.trim() || undefined
        })

        await logNotificationEvent({
          type: 'email_sent',
          requestId: updated.id,
          details: {
            oldStatus: oldRequest.status,
            newStatus: status,
            customerEmail: updated.customerEmail
          }
        })
      } catch (notificationError) {
        // Log notification error without console.error
       
        await logNotificationEvent({
          type: 'email_failed',
          requestId: updated.id,
          details: {
            error: notificationError instanceof Error ? notificationError.message : 'Unknown error',
            oldStatus: oldRequest.status,
            newStatus: status
          }
        })
      }
    }

    // Si se generó una cotización y no existía antes
    if (body.quotationId && !oldRequest?.quotationId) {
      try {
        await sendQuotationGeneratedEmail({
          requestId: updated.id,
          requestCode: updated.code,
          customerEmail: updated.customerEmail,
          customerName: updated.customerName,
          newStatus: status,
          quotationId: body.quotationId.trim()
        })
      } catch (notificationError) {
        // Log email error without console.error
      
      }
    }

    return NextResponse.json({ data: updated })
  } catch (error) {
    const timestamp = new Date().toISOString()
    const errorId = Math.random().toString(36).slice(2, 9)
    const { id } = await context.params

    // Log error without console.error for production
    const errorDetails = {
      error: error instanceof Error ? {
        name: error.name,
        message: error.message,
        stack: error.stack
      } : error,
      requestId: id,
      userAgent: request.headers.get('user-agent'),
      ip: request.headers.get('x-forwarded-for') || 'unknown'
    }
    
    // Use a proper logging service in production
  

    if (error instanceof Error) {
      if (error.message.includes('not found')) {
        return NextResponse.json(
          { 
            error: "Solicitud no encontrada. Verifique el ID e intente nuevamente.",
            errorId,
            retryable: false
          },
          { status: 404 }
        )
      }
      
      if (error.message.includes('constraint')) {
        return NextResponse.json(
          { 
            error: "Error de integridad de datos. Verifique los valores proporcionados.",
            errorId,
            retryable: false
          },
          { status: 400 }
        )
      }
      
      if (error.message.includes('database')) {
        return NextResponse.json(
          { 
            error: "Error en la base de datos. Por favor, intente nuevamente.",
            errorId,
            retryable: true
          },
          { status: 503 }
        )
      }
    }

    return NextResponse.json(
      { 
        error: "No se pudo actualizar la solicitud. Por favor, contacte al soporte.",
        errorId,
        retryable: false
      },
      { status: 500 }
    )
  }
}
