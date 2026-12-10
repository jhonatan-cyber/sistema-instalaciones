import { NextResponse, type NextRequest } from "next/server"
import { requirePermission, isPermissionError } from "@/lib/api-permissions"
import { listPublicAssetsWithStorage } from "@/modules/uploads/interface/api/uploads"

export async function GET(request: Request) {
  try {
    const permissionCheck = await requirePermission(request as unknown as NextRequest, "products", "view")
    if (isPermissionError(permissionCheck)) {
      return permissionCheck
    }

    const files = await listPublicAssetsWithStorage("products")
    return NextResponse.json({ data: files, count: files.length })
  } catch (error) {
    return NextResponse.json(
      { error: "No se pudieron listar las imagenes de productos", details: (error as Error).message },
      { status: 500 },
    )
  }
}
