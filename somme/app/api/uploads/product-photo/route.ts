import { NextRequest, NextResponse } from "next/server"
import { requirePermission, isPermissionError } from "@/lib/api-permissions"
import { saveProductPhotoWithStorage } from "@/modules/uploads/interface/api/uploads"

export async function POST(req: NextRequest) {
  try {
    const permissionCheck = await requirePermission(req, "inventory", "create")
    if (isPermissionError(permissionCheck)) return permissionCheck

    const form = await req.formData()
    const file = form.get("file") as unknown as File
    const saved = await saveProductPhotoWithStorage(file)
    return NextResponse.json({ path: saved.publicPath, filename: saved.filename })
  } catch (error) {
    return NextResponse.json(
      { message: `Upload failed: ${error instanceof Error ? error.message : "Unknown error"}` },
      { status: 500 },
    )
  }
}
