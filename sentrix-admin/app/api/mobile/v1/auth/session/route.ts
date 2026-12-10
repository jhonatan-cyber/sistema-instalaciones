import { type NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { logger } from "@/lib/server/logger"
import { logoutWithPrisma } from "@/modules/auth/interface/api/auth"

export async function GET(request: NextRequest) {
  const session = await auth(request)
  if (!session?.user) {
    return NextResponse.json({ error: "Sesion invalida o expirada" }, { status: 401 })
  }

  const user = session.user as {
    id: string
    email?: string
    firstName?: string
    lastName?: string
    role?: string | null
    branchId?: string | null
  }

  return NextResponse.json({
    user: {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      branchId: user.branchId,
    },
  })
}

export async function DELETE(request: NextRequest) {
  const session = await auth(request)
  const sessionId = request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1]

  if (!session?.user || !sessionId) {
    return NextResponse.json({ error: "Sesion invalida o expirada" }, { status: 401 })
  }

  try {
    await logoutWithPrisma({ userId: session.user.id, sessionId })
    return NextResponse.json({ success: true })
  } catch (error) {
    logger.error("Mobile logout error:", error)
    return NextResponse.json({ error: "No se pudo cerrar la sesion" }, { status: 500 })
  }
}