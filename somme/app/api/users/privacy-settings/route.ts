import { NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { auth } from "@/lib/auth"
import {
  getUserPrivacySettingsWithPrisma,
  updateUserPrivacySettingsWithPrisma,
  type UserSettings,
} from "@/modules/users/interface/api/users"

// Schema para validación de configuraciones de privacidad
const privacySettingsSchema = z.object({
  twoFactorEnabled: z.boolean().default(false),
  sessionTimeout: z.number().min(15).max(480).default(30),
  requirePasswordChange: z.boolean().default(false),
  passwordChangeDays: z.number().min(30).max(365).default(90),
  profileVisibility: z.enum(["public", "private", "team"]).default("team"),
  showEmail: z.boolean().default(false),
  showPhone: z.boolean().default(false),
  dataSharing: z.boolean().default(false),
  loginNotifications: z.boolean().default(true),
  suspiciousActivityAlert: z.boolean().default(true),
  sessionManagement: z.boolean().default(true),
  dataExport: z.boolean().default(true),
  accountDeletion: z.boolean().default(false),
  dataRetention: z.number().min(30).max(2555).default(365),
})

// GET - Obtener configuraciones de privacidad del usuario
export async function GET(request: NextRequest) {
  try {
    const session = await auth(request)
    const userId = session?.user?.id

    if (!userId) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 })
    }

    const settings = await getUserPrivacySettingsWithPrisma(userId)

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

// PATCH - Actualizar configuraciones de privacidad del usuario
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

    // Validar las configuraciones
    const validatedSettings = privacySettingsSchema.parse(body)

    const settings = await updateUserPrivacySettingsWithPrisma(
      userId,
      validatedSettings as Partial<UserSettings["privacy"]>,
    )

    return NextResponse.json({
      success: true,
      message: "Configuraciones guardadas exitosamente",
      data: settings,
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        {
          error: "Error de validación",
          details: error.errors.map((err) => ({
            field: err.path.join("."),
            message: err.message,
          })),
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