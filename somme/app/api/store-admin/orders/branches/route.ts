import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

export const dynamic = "force-dynamic"

export async function GET(request: NextRequest) {
  const { requirePermission, isPermissionError } = await import("@/lib/api-permissions")

  try {
    const permissionCheck = await requirePermission(request, "sales", "view")
    if (isPermissionError(permissionCheck)) {
      return permissionCheck
    }

    const branches = await prisma.branch.findMany({
      where: { active: true },
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        type: true,
      },
    })

    return NextResponse.json(branches)
  } catch (error) {
    return NextResponse.json(
      { error: "No se pudieron obtener las sucursales" },
      { status: 500 },
    )
  }
}
