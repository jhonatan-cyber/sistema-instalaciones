import { NextRequest, NextResponse } from "next/server"
import { isPermissionError } from "@/lib/api-permissions"
import { logger } from "@/lib/server/logger"
import { saveProductPhotoWithStorage } from "@/modules/uploads/interface/api/uploads"
import { requireMobileProductWritePermission } from "../../_lib/product-permissions"

export const dynamic = "force-dynamic"

export async function POST(request: NextRequest) {
  try {
    const access = await requireMobileProductWritePermission(request)
    if (isPermissionError(access)) return access

    const formData = await request.formData()
    const file = formData.get("file")
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Selecciona una imagen válida" }, { status: 400 })
    }

    const saved = await saveProductPhotoWithStorage(file)
    return NextResponse.json({ path: saved.publicPath, filename: saved.filename }, { status: 201 })
  } catch (error) {
    logger.error("Failed to upload mobile product photo:", error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "No se pudo subir la imagen" },
      { status: 500 },
    )
  }
}