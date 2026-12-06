import { NextResponse, type NextRequest } from "next/server"
import { requirePermission, isPermissionError } from "@/lib/api-permissions"
import { saveBrandLogoWithStorage } from "@/modules/uploads/interface/api/uploads"

export async function POST(req: Request) {
  try {
    const permissionCheck = await requirePermission(req as unknown as NextRequest, "brands", "edit")
    if (isPermissionError(permissionCheck)) {
      return permissionCheck
    }

    const form = await req.formData()
    const file = form.get("file") as File | null
    const saved = await saveBrandLogoWithStorage(file as File)
    return NextResponse.json({ path: saved.publicPath })
  } catch (error) {
    return NextResponse.json(
      { message: "Upload failed: " + (error as Error).message },
      { status: 500 },
    )
  }
}
