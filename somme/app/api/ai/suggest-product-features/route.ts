import { NextRequest, NextResponse } from "next/server"
import { ZodError } from "zod"
import { requirePermission, isPermissionError } from "@/lib/api-permissions"
import { logger } from "@/lib/server/logger"
import { isAiDomainError } from "@/modules/ai/domain/ai"
import { suggestProductFeaturesWithAi } from "@/modules/ai/interface/api/ai"

export async function POST(request: NextRequest) {
  try {
    const permissionCheck = await requirePermission(request, "products", "view")
    if (isPermissionError(permissionCheck)) return permissionCheck

    const body = await request.json()
    const result = await suggestProductFeaturesWithAi(body)
    return NextResponse.json(result)
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json({ error: error.issues[0]?.message ?? "Datos invalidos" }, { status: 400 })
    }
    if (isAiDomainError(error)) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: 503 },
      )
    }
    logger.error("Failed to suggest product features:", error)
    return NextResponse.json(
      { error: "No se pudieron sugerir características. Intenta de nuevo más tarde." },
      { status: 500 },
    )
  }
}
