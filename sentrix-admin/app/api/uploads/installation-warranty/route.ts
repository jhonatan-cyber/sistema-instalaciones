import { NextRequest, NextResponse } from "next/server"
import { requirePermission, isPermissionError } from "@/lib/api-permissions"
import { saveInstallationWarrantyWithStorage } from "@/modules/uploads/interface/api/uploads"

export async function POST(request: NextRequest) {
  try {
    const permissionCheck = await requirePermission(request, "installations", "edit")
    if (isPermissionError(permissionCheck)) {
      return permissionCheck
    }

    const formData = await request.formData()
    const file = formData.get("file") as File
    const type = formData.get("type") as string
    const clientName = formData.get("clientName") as string
    const installationId = formData.get("installationId") as string

    const saved = await saveInstallationWarrantyWithStorage({
      file,
      type,
      clientName,
      installationId,
    })

    return NextResponse.json({
      success: true,
      url: saved.publicPath,
      filename: saved.filename,
      size: file.size,
      type: file.type,
    })
  } catch (error) {
    return NextResponse.json(
      { error: `Error al subir la foto: ${error instanceof Error ? error.message : "Unknown error"}` },
      { status: 500 },
    )
  }
}
