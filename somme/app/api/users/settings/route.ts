import { NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { auth } from "@/lib/auth"
import {
  getUserSettingsWithPrisma,
  updateUserSettingsWithPrisma,
  resetUserSettingsWithPrisma,
  type UserSettingsUpdate,
} from "@/modules/users/interface/api/users"

// Schema para validación de configuraciones
const settingsSchema = z.object({
  // Apariencia
  appearance: z.object({
    theme: z.enum(["light", "dark", "system"]).optional(),
    fontSize: z.enum(["small", "medium", "large", "extra-large"]).optional(),
    sidebarCollapsed: z.boolean().optional(),
    compactMode: z.boolean().optional(),
    animationsEnabled: z.boolean().optional(),
    highContrast: z.boolean().optional(),
    layoutDensity: z.enum(["compact", "comfortable", "spacious"]).optional(),
  }).optional(),

  // Notificaciones
  notifications: z.object({
    desktopEnabled: z.boolean().optional(),
    desktopSound: z.boolean().optional(),
    desktopPosition: z.enum(["top-right", "top-left", "bottom-right", "bottom-left"]).optional(),
    desktopDuration: z.number().min(1).max(10).optional(),
    emailEnabled: z.boolean().optional(),
    emailDigest: z.enum(["realtime", "daily", "weekly", "never"]).optional(),
    pushEnabled: z.boolean().optional(),
    pushQuietHours: z.boolean().optional(),
    pushQuietStart: z.string().optional(),
    pushQuietEnd: z.string().optional(),
    types: z.object({
      sales: z.boolean().optional(),
      purchases: z.boolean().optional(),
      inventory: z.boolean().optional(),
      clients: z.boolean().optional(),
      reports: z.boolean().optional(),
      system: z.boolean().optional(),
      security: z.boolean().optional(),
    }).optional(),
  }).optional(),

  // Idioma y Región
  languageRegion: z.object({
    language: z.string().optional(),
    dateFormat: z.string().optional(),
    timeFormat: z.enum(["24h", "12h"]).optional(),
    firstDayOfWeek: z.string().optional(),
    timezone: z.string().optional(),
    currency: z.string().optional(),
    numberFormat: z.string().optional(),
    autoDetectLanguage: z.boolean().optional(),
    translateContent: z.boolean().optional(),
    showFlags: z.boolean().optional(),
  }).optional(),

  // Privacidad y Seguridad
  privacy: z.object({
    twoFactorEnabled: z.boolean().optional(),
    sessionTimeout: z.number().min(5).max(480).optional(),
    requirePasswordChange: z.boolean().optional(),
    passwordChangeDays: z.number().min(30).max(365).optional(),
    profileVisibility: z.enum(["public", "private", "team"]).optional(),
    showEmail: z.boolean().optional(),
    showPhone: z.boolean().optional(),
    dataSharing: z.boolean().optional(),
    loginNotifications: z.boolean().optional(),
    suspiciousActivityAlert: z.boolean().optional(),
    sessionManagement: z.boolean().optional(),
    dataExport: z.boolean().optional(),
    accountDeletion: z.boolean().optional(),
    dataRetention: z.number().min(30).max(730).optional(),
  }).optional(),
})

// GET - Obtener configuraciones del usuario
export async function GET(request: NextRequest) {
  try {
    const session = await auth(request)
    const userId = session?.user?.id
    if (!userId) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 })
    }

    const settings = await getUserSettingsWithPrisma(userId)

    return NextResponse.json({
      success: true,
      data: settings,
    })
  } catch (error) {
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    )
  }
}

// PATCH - Actualizar configuraciones del usuario
export async function PATCH(request: NextRequest) {
  try {
    const session = await auth(request)
    const userId = session?.user?.id
    if (!userId) {
      return NextResponse.json(
        { error: "No autorizado" },
        { status: 401 }
      )
    }

    const body = await request.json()

    // Validar datos de entrada
    const validatedData = settingsSchema.parse(body)

    const settings = await updateUserSettingsWithPrisma(userId, validatedData as UserSettingsUpdate)

    return NextResponse.json({
      success: true,
      message: "Configuraciones actualizadas exitosamente",
      data: settings,
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        {
          error: "Datos inválidos",
          details: error.errors,
        },
        { status: 400 }
      )
    }

    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    )
  }
}

// DELETE - Restablecer configuraciones a valores por defecto
export async function DELETE(request: NextRequest) {
  try {
    const session = await auth(request)
    const userId = session?.user?.id
    if (!userId) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 })
    }

    await resetUserSettingsWithPrisma(userId)

    return NextResponse.json({
      success: true,
      message: "Configuraciones restablecidas exitosamente",
    })
  } catch (error) {
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    )
  }
}
