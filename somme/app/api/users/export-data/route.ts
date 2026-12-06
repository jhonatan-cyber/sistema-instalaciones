import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { exportUserDataWithPrisma } from "@/modules/users/interface/api/users"

// GET - Exportar datos del usuario
export async function GET(request: NextRequest) {
  try {
    const session = await auth(request)
    const userId = session?.user?.id

    if (!userId) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 })
    }

    const exportData = await exportUserDataWithPrisma(userId)

    return NextResponse.json(exportData)
  } catch (error) {
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    )
  }
}