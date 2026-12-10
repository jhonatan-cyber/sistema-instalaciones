import { NextRequest, NextResponse } from "next/server"
import { ZodError } from "zod"
import { requirePermission, isPermissionError } from "@/lib/api-permissions"
import { suggestProductImagesWithAi } from "@/modules/ai/interface/api/ai"

export async function POST(request: NextRequest) {
  try {
    const permissionCheck = await requirePermission(request, "products", "view")
    if (isPermissionError(permissionCheck)) return permissionCheck

    const body = await request.json()
    const result = await suggestProductImagesWithAi(body)
    return NextResponse.json(result)
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json({ error: error.issues[0]?.message ?? "Datos invalidos" }, { status: 400 })
    }
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "No se pudieron sugerir imagenes" },
      { status: 500 },
    )
  }
}
